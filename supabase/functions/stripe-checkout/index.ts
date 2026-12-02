// Supabase Edge Function: stripe-checkout
//
// All authenticated Stripe operations: Checkout Sessions, the Billing Portal,
// pause/resume/cancel, adding and removing subjects, switching cadence, and
// invoice history. Together with stripe-webhook this is the only place
// STRIPE_SECRET_KEY exists — it is never shipped to the browser.
//
// Checkout is for a family's FIRST subscription only. Every later change to a
// live plan is an update to the existing Stripe subscription (add_subjects,
// remove_subjects, change_cadence) — never a second Checkout Session. A second
// session would leave the first subscription billing forever, because the
// webhook keys public.subscriptions on student_id and would just overwrite the
// row.
//
// Things this function will not let the client decide:
//
//   • the price — it is looked up from public.packages by tier, so a caller
//     cannot post their own price id and buy the £139.99 plan for £0.
//   • who is paying — the payer is taken from the verified JWT, never the body.
//   • whose subscription is managed — pause/resume/cancel and add/remove
//     subjects run assertCanManage first: the payer, or a linked parent of the
//     student. Invoices are scoped to the caller's billing household, and
//     within it to the caller's own plans and their children's.
//
// A caller may nominate a *beneficiary* (a parent paying for their child), but
// only if an active parent_student_links row already proves the relationship.
//
// Note: pausing/cancelling changes state in Stripe only; the webhook is what
// writes public.subscriptions and therefore what actually grants or revokes
// access. That keeps a single writer for the access table.
//
// Required function secrets (set with `supabase secrets set ...`):
//   STRIPE_SECRET_KEY, APP_URL
// Auto-injected by the platform:
//   SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, SUPABASE_ANON_KEY
//
import Stripe from "https://esm.sh/stripe@17.5.0?target=deno";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
import { corsHeaders, HttpError, readBody } from "../_shared/http.ts";
import { admin, stripeClient } from "../_shared/clients.ts";
import type {
  AddSubjectsPayload,
  BillingPayload,
  BillingReturnTo,
  ChangeCadencePayload,
  CheckoutPayload,
  ManagePayload,
  PortalPayload,
  RemoveSubjectsPayload,
  TrialTermsPayload,
} from "../_shared/contracts.ts";
import { requireUser, assertCanManage, assertCanUpgrade } from "./auth.ts";
import {
  householdCustomerIds,
  resolveCustomer,
  assertNoLiveSubscription,
  expireOpenCheckouts,
} from "./customers.ts";
import { checkTrialCode, claimTrialCode, trialTerms } from "./trialCodes.ts";
import {
  TAKE_OVER_CHECKOUT_SECONDS,
  assertTakeOverStarted,
  takeOverNote,
  takeOverTarget,
} from "./takeOver.ts";

/** Where Stripe sends the browser back to. Whitelisted — never client URLs. */
const RETURN_PATHS: Record<BillingReturnTo, string> = {
  onboarding: "/onboarding/plan",
  billing: "/billing",
  parent: "/parent-dashboard",
};

const VALID_SUBJECTS = ["biology", "chemistry", "physics"];
const MAX_SUBJECTS = 3;

/** What families read when something fails that isn't theirs to fix. */
const GENERIC_ERROR =
  "Something went wrong on our side. Please try again, or contact us if it keeps happening.";

/**
 * Per-account budgets for the actions that call Stripe on demand. Twenty
 * Checkout or portal openings an hour: each makes live Stripe calls (and the
 * first a Stripe customer), so one account looping it could crowd out real
 * families' checkouts. Invoices get their own sixty, because Billing reloads
 * them by itself every few minutes and that mustn't use up the checkout budget.
 */
const BILLING_BUDGETS = {
  stripe_checkout: {
    limit: 20,
    busy: "The payment page has been opened a lot in the last hour. Please try again later, or contact us.",
  },
  stripe_invoices: {
    limit: 60,
    busy: "It has been loaded a lot in the last hour. Please try again later.",
  },
};

/**
 * Claim one call from a budget above. Claimed under the caller's own token, so
 * it counts against them. If the claim itself fails (its quota row not applied
 * yet, a blip), the family still gets through: a lost checkout costs more than
 * a missed count.
 */
async function claimBillingSession(req: Request, endpoint: keyof typeof BILLING_BUDGETS) {
  const budget = BILLING_BUDGETS[endpoint];
  let allowed: unknown;
  try {
    const asCaller = createClient(
      Deno.env.get("SUPABASE_URL")!,
      Deno.env.get("SUPABASE_ANON_KEY")!,
      {
        global: { headers: { Authorization: req.headers.get("Authorization") ?? "" } },
        auth: { persistSession: false },
      },
    );
    const { data, error } = await asCaller.rpc("claim_ai_request", {
      _endpoint: endpoint,
      _limit: budget.limit,
      _window: "01:00:00",
    });
    if (error) throw new Error(error.message);
    allowed = data;
  } catch (err) {
    console.error("stripe-checkout: claim_ai_request failed, letting it through:", err);
    return;
  }
  if (allowed === false) throw new HttpError(429, budget.busy);
}

/**
 * Swap a live plan's price and charge the prorated difference now, or change
 * nothing. Stripe's default (allow_incomplete) applies the swap even when the
 * card is refused, leaving an unpaid invoice that tips the whole plan into
 * past_due, while we had already enrolled the subject and said it was added.
 * error_if_incomplete makes Stripe refuse the update instead (a 402).
 *
 * `callerPays` picks the advice: only the payer has the Card & invoices tile,
 * so a student growing a parent's plan (or a parent changing one the student
 * pays for) is told to ask whoever pays instead.
 */
async function swapPriceAndCharge(
  stripe: Stripe,
  subscriptionId: string,
  params: Stripe.SubscriptionUpdateParams,
  callerPays: boolean,
) {
  try {
    return await stripe.subscriptions.update(subscriptionId, {
      ...params,
      proration_behavior: "always_invoice",
      payment_behavior: "error_if_incomplete",
    });
  } catch (err) {
    const e = err as { type?: string; statusCode?: number };
    if (e?.type === "StripeCardError" || e?.statusCode === 402) {
      throw new HttpError(
        402,
        callerPays
          ? "The card on file didn't go through, so nothing has changed. Update it under Card & invoices in Billing, then try again."
          : "The card on file didn't go through, so nothing has changed. Ask whoever pays for this plan to update the card from their Billing tab.",
      );
    }
    throw err;
  }
}

/**
 * Whether we teach each subject with its board, at the student's level, read
 * from the curriculum itself. A hard-coded edexcel/aqa/ocr list refused
 * Cambridge, which onboarding and first checkout both accept; coverage also
 * keeps a board we hold no curriculum for from being bought.
 */
async function assertOffered(
  db: ReturnType<typeof admin>,
  level: string | null,
  wanted: { subject: string; board: string }[],
) {
  const { data, error } = await db.rpc("curriculum_coverage");
  if (error) throw new Error(`curriculum_coverage: ${error.message}`);
  const rows = (data ?? []) as { level: string; board: string; subject: string }[];
  for (const w of wanted) {
    const taught = rows.some(
      (c) => c.subject === w.subject && c.board === w.board && (!level || c.level === level),
    );
    if (!taught) throw new HttpError(400, "That subject or exam board isn't one we offer.");
  }
}

/**
 * One plan change per student at a time. add_subjects, remove_subjects and
 * change_cadence each read the enrolments, price from them and write them back;
 * two at once (a parent and child adding different subjects) priced and wrote
 * from the same read, ending up paying for 2, enrolled in 3, with access to 2.
 * The lease lapses after two minutes if a run dies holding it.
 */
async function takeLease(db: ReturnType<typeof admin>, studentId: string) {
  const { data: taken, error } = await db.rpc("take_billing_lease", { _student_id: studentId });
  if (error) throw new Error(`take_billing_lease: ${error.message}`);
  if (!taken) {
    throw new HttpError(409, "Another change to this plan is in progress. Try again in a moment.");
  }
}

async function releaseLease(db: ReturnType<typeof admin>, studentId: string) {
  const { error } = await db.rpc("release_billing_lease", { _student_id: studentId });
  if (error) console.error("stripe-checkout: release_billing_lease", error.message);
}

/**
 * Write the enrolment rows and the access grant (enrolled_courses) together,
 * recomputed from the rows under a per-student lock, so they can't drift.
 */
async function applyEnrolmentChange(
  db: ReturnType<typeof admin>,
  studentId: string,
  add: { subject: string; board: string }[],
  remove: string[],
) {
  const { error } = await db.rpc("apply_enrolment_change", {
    _student_id: studentId,
    _add: add,
    _remove: remove,
  });
  if (error) throw new Error(`apply_enrolment_change: ${error.message}`);
}

/** Billing cadence of a tier, or null if it isn't one of ours. */
function tierCadence(tier: string | null | undefined): string | null {
  const head = String(tier ?? "").split("_")[0];
  return ["weekly", "monthly", "termly"].includes(head) ? head : null;
}

/** The exam level we price a student at, or null if they have none set. */
async function studentLevel(
  db: ReturnType<typeof admin>,
  studentId: string,
): Promise<string | null> {
  const { data } = await db.from("profiles").select("level").eq("id", studentId).maybeSingle();
  return data?.level ?? null;
}

/**
 * The package a given student buys at a given tier.
 *
 * A tier can hold two rows: a level-specific price and the general one. The
 * student's level wins, and everyone else falls back to the general row — the
 * same rule the client applies in resolvePackagesForLevel, kept here because
 * the price charged must never be decided by the browser.
 *
 * Selecting the set and narrowing in code (rather than .maybeSingle()) is
 * deliberate: two rows share a tier by design, so a single-row query would
 * error the moment any level-specific price exists.
 */
async function resolvePackage(
  db: ReturnType<typeof admin>,
  tier: string,
  level: string | null,
): Promise<{ tier: string; name: string; stripe_price_id: string | null } | null> {
  const { data } = await db
    .from("packages")
    .select("tier, name, stripe_price_id, level")
    .eq("tier", tier)
    .eq("active", true);
  const rows = data ?? [];
  return rows.find((r) => r.level === level) ?? rows.find((r) => r.level === null) ?? null;
}

/**
 * The live site, where Stripe sends the payer back. Refused rather than
 * guessed: a localhost address sends every payer to "can't connect to the
 * server" (APP_URL itself was localhost until 6 Oct 2026). Failing here stops
 * before Stripe is opened, so nobody pays.
 */
function appUrl() {
  const url = Deno.env.get("APP_URL")?.trim();
  if (!url) throw new HttpError(500, "Payments aren't set up on the server yet.");
  return url.replace(/\/+$/, "");
}

function returnPath(key: unknown, fallback: string) {
  // Own keys only: "constructor" found Object's and put its source in the URL.
  return typeof key === "string" && Object.hasOwn(RETURN_PATHS, key)
    ? RETURN_PATHS[key as BillingReturnTo]
    : fallback;
}

async function handleCheckout(req: Request, payload: CheckoutPayload) {
  const user = await requireUser(req);
  const db = admin();
  const stripe = stripeClient();
  // First, so a missing APP_URL changes nothing: no checkout expired, no customer made.
  const back = `${appUrl()}${returnPath(payload.return_to, RETURN_PATHS.onboarding)}`;

  await claimBillingSession(req, "stripe_checkout");

  const beneficiary = payload.student_id ?? user.id;

  // A payer other than the student must already be their linked parent. A
  // parent_student_links row IS the grant, so its existence is the whole check.
  if (beneficiary !== user.id) {
    const { data: link } = await db
      .from("parent_student_links")
      .select("student_id")
      .eq("parent_id", user.id)
      .eq("student_id", beneficiary)
      .maybeSingle();
    if (!link) throw new HttpError(403, "You aren't linked to that student.");
  }
  // Moving a plan onto your own card is for a parent, never the student.
  if (payload.take_over === true && beneficiary === user.id) {
    throw new HttpError(403, "Only a linked parent can move this plan to their card.");
  }

  // Expire any other open Checkout for this student first, then check for a
  // live plan. In that order, a session paid just before it could be expired
  // has already created its subscription, and the check below sees it. A
  // take-over is allowed past exactly one live plan: the one it replaces.
  await expireOpenCheckouts(stripe, beneficiary);
  const replacing =
    payload.take_over === true ? await takeOverTarget(stripe, db, beneficiary) : null;
  await assertNoLiveSubscription(stripe, db, beneficiary, replacing?.subscriptionId);

  // The subject COUNT is what's priced, so it must come from what the student is
  // actually enrolled in — never from the tier the client sent. Otherwise a
  // student could declare three subjects in onboarding and then check out on the
  // one-subject tier, unlocking all three subjects' curriculum for the price of
  // one (the content RLS scopes reads to enrolled_courses, not to the plan). The
  // cadence is the caller's to choose; the count is the server's to enforce, the
  // same way add_subjects / remove_subjects / change_cadence already derive it.
  const cadence = tierCadence(payload.tier);
  if (!cadence) throw new HttpError(404, `No active plan called "${payload.tier}".`);
  const { data: enrolRows, error: enrolError } = await db
    .from("student_enrolments")
    .select("subject")
    .eq("student_id", beneficiary);
  if (enrolError) throw new Error(`student_enrolments: ${enrolError.message}`);
  // A student who skipped choosing subjects was clamped up to one and sold a
  // one-subject plan for an account with nothing in it.
  if ((enrolRows ?? []).length === 0) {
    throw new HttpError(409, "Pick at least one subject first.");
  }
  const enrolledCount = Math.min((enrolRows ?? []).length, MAX_SUBJECTS);
  const enforcedTier = `${cadence}_${enrolledCount}`;

  const pkg = await resolvePackage(db, enforcedTier, await studentLevel(db, beneficiary));
  if (!pkg) throw new HttpError(404, `No active plan called "${enforcedTier}".`);
  if (!pkg.stripe_price_id) {
    throw new Error(`The "${pkg.name}" plan has no Stripe price. Run scripts/stripe-seed.ts.`);
  }

  // A take-over is no trial: the student already had the plan.
  const trial =
    payload.trial_code && !replacing
      ? await checkTrialCode(stripe, db, payload.trial_code, user.id, beneficiary)
      : null;

  // The code says how long and whether a card is taken (trialCodes.ts).
  const noCard = !!trial && !trial.needsCard;

  const customerId = await resolveCustomer(stripe, user.id, user.email);

  const session = await stripe.checkout.sessions.create({
    mode: "subscription",
    customer: customerId,
    line_items: [{ price: pkg.stripe_price_id, quantity: 1 }],
    success_url: `${back}?checkout=success&session_id={CHECKOUT_SESSION_ID}`,
    cancel_url: `${back}?checkout=cancelled`,
    // The webhook reads these back to decide who to grant access to. They are
    // set here, server-side, from values already verified above.
    subscription_data: {
      metadata: {
        student_id: beneficiary,
        payer_id: user.id,
        tier: pkg.tier,
        // The webhook moves the student onto this plan and ends the old one.
        ...(replacing ? { replaces: replacing.subscriptionId } : {}),
      },
      ...(trial ? { trial_period_days: trial.days } : {}),
      // Billing starts the day the plan it replaces runs out (takeOver.ts).
      ...(replacing ? { trial_end: replacing.startsAt } : {}),
      // A trial started without a card just ends when the trial does. Stripe's default
      // would bill a card that isn't there and leave the plan past due.
      ...(noCard
        ? { trial_settings: { end_behavior: { missing_payment_method: "cancel" as const } } }
        : {}),
    },
    metadata: {
      student_id: beneficiary,
      payer_id: user.id,
      tier: pkg.tier,
      ...(trial ? { trial_code: trial.code } : {}),
      ...(replacing ? { replaces: replacing.subscriptionId } : {}),
    },
    // A coupon is for a new family, not a plan changing hands.
    allow_promotion_codes: !replacing,
    // Stripe shows a take-over as "days free"; say what they really are. The
    // short expiry keeps the start date right when the session is paid.
    ...(replacing
      ? {
          custom_text: { submit: { message: takeOverNote(replacing.startsAt) } },
          expires_at: Math.floor(Date.now() / 1000) + TAKE_OVER_CHECKOUT_SECONDS,
        }
      : {}),
    // A trial normally takes the card up front, so it rolls into the plan when
    // the trial ends unless cancelled; a no-card code (or any code until
    // NO_CARD_TRIALS_UNTIL) takes none. The short expiry frees an abandoned
    // trial code.
    ...(trial
      ? {
          payment_method_collection: noCard ? ("if_required" as const) : ("always" as const),
          expires_at: Math.floor(Date.now() / 1000) + 31 * 60,
        }
      : {}),
  });

  if (trial) await claimTrialCode(stripe, db, trial, session.id, user.id, beneficiary);

  return { url: session.url };
}

/**
 * What a trial code gives, for the plan page to state before Checkout. One
 * read, no Stripe call, and it answers no more than Checkout would.
 */
async function handleTrialTerms(req: Request, payload: TrialTermsPayload) {
  await requireUser(req);
  const terms = await trialTerms(admin(), payload.trial_code);
  return { days: terms.days, needs_card: terms.needsCard };
}

async function handlePortal(req: Request, payload: PortalPayload) {
  const user = await requireUser(req);
  const stripe = stripeClient();
  const db = admin();

  const { data: customer } = await db
    .from("stripe_customers")
    .select("stripe_customer_id")
    .eq("user_id", user.id)
    .maybeSingle();
  if (!customer?.stripe_customer_id) {
    throw new HttpError(404, "You don't have a billing account yet.");
  }
  await claimBillingSession(req, "stripe_checkout");

  const session = await stripe.billingPortal.sessions.create({
    customer: customer.stripe_customer_id,
    return_url: `${appUrl()}${returnPath(payload.return_to, RETURN_PATHS.billing)}`,
  });
  return { url: session.url };
}

/**
 * Pause / resume / cancel-at-period-end for a student's subscription.
 *
 * Authority is assertCanManage: the payer, or a linked parent of the student.
 * The subscription is acted on by its Stripe id, so a parent can manage a plan
 * the student originally paid for, and the student who is paying keeps control
 * of their own card either way.
 */
/**
 * Bill the rest of the current period when a pause swallowed a renewal.
 *
 * Under pause_collection "void", a renewal that falls inside the pause still
 * moves the billing period forward, and its invoice is voided. Clearing the
 * pause alone then restores access for that whole period without charging for
 * it: pause the day before renewal, resume the day after, and a month is free.
 * Re-anchoring the cycle doesn't help — on flexible billing mode, which this
 * account uses, a reset to "now" raises no invoice unless it is prorated, and a
 * proration would credit the voided period as if it had been paid.
 *
 * So charge the days left in the current period, pro rata, from today. Paused
 * days stay free; the family pays for exactly the time they get back. Proven
 * against Stripe test clocks (resume two days after renewal: £9.35 of £10).
 *
 * Keyed on the voided invoice, so a double-clicked Resume charges once. A
 * failure here is logged rather than thrown: the family has already been
 * resumed, and refusing now would leave them resumed with an error on screen.
 */
async function chargeSkippedRenewal(stripe: Stripe, before: Stripe.Subscription) {
  const latest = before.latest_invoice as Stripe.Invoice | string | null;
  if (!before.pause_collection || typeof latest !== "object" || latest?.status !== "void") return;

  // Period bounds live on the subscription or its items depending on the
  // Stripe API version, so read both.
  type Periodic = { current_period_start?: number; current_period_end?: number };
  const now = Math.floor(Date.now() / 1000);
  let amount = 0;
  let currency = "gbp";
  for (const item of before.items.data) {
    const start =
      (item as Periodic).current_period_start ?? (before as Periodic).current_period_start;
    const end = (item as Periodic).current_period_end ?? (before as Periodic).current_period_end;
    if (!start || !end || end <= now) continue;
    const full = (item.price.unit_amount ?? 0) * (item.quantity ?? 1);
    amount += Math.round((full * (end - now)) / (end - start));
    currency = item.price.currency;
  }
  if (amount <= 0) return;

  const customer = typeof before.customer === "string" ? before.customer : before.customer.id;
  try {
    await stripe.invoiceItems.create(
      {
        customer,
        subscription: before.id,
        amount,
        currency,
        description: "Rest of the current period, after resuming",
      },
      { idempotencyKey: `resume-catch-up-item-${latest.id}` },
    );
    const invoice = await stripe.invoices.create(
      { customer, subscription: before.id, auto_advance: true },
      { idempotencyKey: `resume-catch-up-invoice-${latest.id}` },
    );
    await stripe.invoices.finalizeInvoice(invoice.id);
    // A declined card leaves the invoice open for Stripe's retries and the
    // subscription past_due, which Billing already sends to the card update.
    await stripe.invoices.pay(invoice.id).catch(() => {});
  } catch (err) {
    console.error("[stripe-checkout] resume catch-up charge failed", before.id, err);
  }
}

async function handleManage(req: Request, payload: ManagePayload) {
  const user = await requireUser(req);
  const db = admin();
  const stripe = stripeClient();

  if (!payload.student_id) throw new HttpError(400, "student_id is required.");

  const { data: row } = await db
    .from("subscriptions")
    .select("user_id, stripe_subscription_id, status")
    .eq("student_id", payload.student_id)
    .maybeSingle();
  if (!row?.stripe_subscription_id) throw new HttpError(404, "No subscription found.");
  await assertCanManage(user.id, payload.student_id, row.user_id);
  // A parent's take-over opened before this change was priced and dated
  // from the plan as it was. Close it: they reopen it on the plan as it is.
  await expireOpenCheckouts(stripe, payload.student_id);

  const id = row.stripe_subscription_id;
  let sub: Stripe.Subscription;
  switch (payload.action) {
    case "cancel":
      // Not an immediate cancellation: the family keeps what they paid for
      // until the period ends, then the webhook flips access off.
      sub = await stripe.subscriptions.update(id, { cancel_at_period_end: true });
      break;
    case "pause":
      // "void" stops invoicing entirely while paused; the webhook writes the
      // paused state through so access is suspended rather than left ajar.
      sub = await stripe.subscriptions.update(id, {
        pause_collection: { behavior: "void" },
      });
      break;
    case "resume": {
      const current = await stripe.subscriptions.retrieve(id, { expand: ["latest_invoice"] });
      sub = await stripe.subscriptions.update(id, {
        pause_collection: "",
        cancel_at_period_end: false,
      });
      await chargeSkippedRenewal(stripe, current);
      break;
    }
  }

  // Mirror the new state immediately rather than waiting for the webhook, so
  // the UI the caller lands back on reflects what they just did. The webhook
  // will write the same values again shortly after — that's fine.
  // current_period_end lives on the subscription OR its items depending on the
  // Stripe API version, so read both.
  const periodEndTs =
    sub.current_period_end ??
    (sub.items?.data?.[0] as { current_period_end?: number } | undefined)?.current_period_end;
  await db
    .from("subscriptions")
    .update({
      status: sub.pause_collection ? "paused" : sub.status,
      cancel_at_period_end: sub.cancel_at_period_end ?? false,
      current_period_end: periodEndTs ? new Date(periodEndTs * 1000).toISOString() : null,
      updated_at: new Date().toISOString(),
    })
    .eq("stripe_subscription_id", id);

  return { ok: true, status: sub.pause_collection ? "paused" : sub.status };
}

/**
 * Add subject(s) to a live subscription — the frictionless upgrade. Moves the
 * plan up its cadence's subject-count ladder, swaps the Stripe price with an
 * immediate prorated invoice, and enrols the student in the new subjects
 * (keeping enrolled_courses — the RLS grant — in lockstep with what's paid for).
 *
 * Authorised by assertCanUpgrade — looser than the lifecycle actions: the
 * student may grow their own plan even when a parent holds the cancel controls.
 */
async function handleAddSubjects(req: Request, payload: AddSubjectsPayload) {
  const user = await requireUser(req);
  const db = admin();
  const stripe = stripeClient();

  if (!payload.student_id) throw new HttpError(400, "student_id is required.");
  const requested = Array.isArray(payload.subjects) ? payload.subjects : [];
  if (requested.length === 0) throw new HttpError(400, "Pick at least one subject to add.");
  for (const r of requested) {
    if (!VALID_SUBJECTS.includes(r?.subject)) {
      throw new HttpError(400, "That subject or exam board isn't one we offer.");
    }
  }

  const { data: row } = await db
    .from("subscriptions")
    .select("user_id, stripe_subscription_id, status, plan, cancel_at_period_end")
    .eq("student_id", payload.student_id)
    .maybeSingle();
  await assertCanUpgrade(user.id, payload.student_id, row?.user_id);
  // A parent's take-over opened before this change was priced and dated
  // from the plan as it was. Close it: they reopen it on the plan as it is.
  await expireOpenCheckouts(stripe, payload.student_id);
  if (!row?.stripe_subscription_id) throw new HttpError(404, "No active plan to add to.");
  const live = row.status === "active" || row.status === "trialing";
  if (!live || row.cancel_at_period_end) {
    throw new HttpError(409, "Resume the plan before adding subjects to it.");
  }
  const level = await studentLevel(db, payload.student_id);
  await assertOffered(db, level, requested);

  await takeLease(db, payload.student_id);
  try {
    const cadence = tierCadence(row.plan);
    if (!cadence)
      throw new HttpError(409, "This plan can't be upgraded automatically — contact us.");

    // Only genuinely new subjects count. Dedupe against what they already study so
    // a double-submit can't double-charge or push the count past the max. A
    // subject named twice in one request counts once, with its first board.
    const { data: existingRows, error: existingError } = await db
      .from("student_enrolments")
      .select("subject")
      .eq("student_id", payload.student_id);
    if (existingError) throw new Error(`student_enrolments: ${existingError.message}`);
    const existing = new Set((existingRows ?? []).map((r) => r.subject));
    const toAdd = requested.filter(
      (r, i) =>
        !existing.has(r.subject) && requested.findIndex((o) => o.subject === r.subject) === i,
    );
    if (toAdd.length === 0) throw new HttpError(409, "Those subjects are already on the plan.");

    const newCount = existing.size + toAdd.length;
    if (newCount > MAX_SUBJECTS) {
      throw new HttpError(409, `A plan covers at most ${MAX_SUBJECTS} subjects.`);
    }

    // Ladder up within the student's own price list: the tier vocabulary is
    // shared across levels, so the level has to be reapplied here or an upgrade
    // would silently move them onto general pricing.
    const newTier = `${cadence}_${newCount}`;
    const pkg = await resolvePackage(db, newTier, level);
    if (!pkg?.stripe_price_id) throw new Error(`The ${newTier} plan has no Stripe price.`);

    // Swap the single subscription item to the higher-count price and invoice the
    // prorated difference now. metadata.tier is updated so the webhook (which reads
    // it) writes the same plan we mirror below.
    const stripeSub = await stripe.subscriptions.retrieve(row.stripe_subscription_id);
    assertTakeOverStarted(stripeSub, "add subjects");
    const itemId = stripeSub.items.data[0]?.id;
    if (!itemId) throw new HttpError(500, "Couldn't find the subscription item to upgrade.");

    const updated = await swapPriceAndCharge(
      stripe,
      row.stripe_subscription_id,
      {
        items: [{ id: itemId, price: pkg.stripe_price_id }],
        metadata: { ...stripeSub.metadata, tier: newTier },
      },
      row.user_id === user.id,
    );

    // Enrol the student in the new subjects and grow the RLS grant, together.
    // The swap above has already charged, so a failure here would leave the
    // family paying for a subject they can't open. Try once more; if that fails
    // too, flag it for a person and ask them to press Add again, which is safe:
    // the repeat swaps to the same price, so it charges nothing more.
    try {
      await applyEnrolmentChange(db, payload.student_id, toAdd, []);
    } catch (err) {
      console.error("stripe-checkout: enrolling after a paid swap failed, trying once more:", err);
      try {
        await applyEnrolmentChange(db, payload.student_id, toAdd, []);
      } catch (again) {
        console.error(
          `stripe-checkout: NEEDS A PERSON: ${row.stripe_subscription_id} was charged for ${newTier}, ` +
            `but ${payload.student_id} was not enrolled in ${toAdd.map((r) => r.subject).join(", ")}:`,
          again,
        );
        throw new HttpError(
          500,
          "The payment went through, but the subject didn't switch on. Press Add again to finish: it won't charge a second time.",
        );
      }
    }

    // Mirror plan immediately so the UI reflects the upgrade before the webhook.
    await db
      .from("subscriptions")
      .update({ plan: newTier, updated_at: new Date().toISOString() })
      .eq("stripe_subscription_id", row.stripe_subscription_id);

    return { ok: true, plan: newTier, added: toAdd.map((r) => r.subject), status: updated.status };
  } finally {
    await releaseLease(db, payload.student_id);
  }
}

/**
 * Drop subject(s) from a live subscription — the mirror of handleAddSubjects,
 * and the only way to stop paying for one subject without ending the plan.
 *
 * Moves the plan down its cadence's ladder, swaps the Stripe price, un-enrols
 * the student and shrinks enrolled_courses (the RLS grant) so the material
 * locks the moment the money stops. Unlike an upgrade there is no immediate
 * invoice: a downgrade's proration becomes a CREDIT held against the next bill
 * (`create_prorations`), because Stripe does not refund to the card here and
 * silently issuing a £0 invoice would read as "we took another payment".
 *
 * Refuses to remove the last subject — a plan covering nothing is a cancelled
 * plan, and cancelling has its own gated flow with its own consequences.
 */
async function handleRemoveSubjects(req: Request, payload: RemoveSubjectsPayload) {
  const user = await requireUser(req);
  const db = admin();
  const stripe = stripeClient();

  if (!payload.student_id) throw new HttpError(400, "student_id is required.");
  const requested = [...new Set(Array.isArray(payload.subjects) ? payload.subjects : [])];
  if (requested.length === 0) throw new HttpError(400, "Pick at least one subject to remove.");
  for (const s of requested) {
    if (!VALID_SUBJECTS.includes(s)) throw new HttpError(400, "That isn't a subject we offer.");
  }

  const { data: row } = await db
    .from("subscriptions")
    .select("user_id, stripe_subscription_id, status, plan, cancel_at_period_end")
    .eq("student_id", payload.student_id)
    .maybeSingle();
  if (!row?.stripe_subscription_id) throw new HttpError(404, "No active plan to change.");

  // Stricter than adding: shrinking the plan takes away access, so it belongs to
  // whoever controls the money, not to anyone who can grow it.
  await assertCanManage(user.id, payload.student_id, row.user_id);
  // A parent's take-over opened before this change was priced and dated
  // from the plan as it was. Close it: they reopen it on the plan as it is.
  await expireOpenCheckouts(stripe, payload.student_id);

  const live = row.status === "active" || row.status === "trialing";
  if (!live || row.cancel_at_period_end) {
    throw new HttpError(409, "Resume the plan before changing the subjects on it.");
  }

  await takeLease(db, payload.student_id);
  try {
    const cadence = tierCadence(row.plan);
    if (!cadence)
      throw new HttpError(409, "This plan can't be changed automatically — contact us.");

    const { data: existingRows, error: existingError } = await db
      .from("student_enrolments")
      .select("subject")
      .eq("student_id", payload.student_id);
    if (existingError) throw new Error(`student_enrolments: ${existingError.message}`);
    const existing = (existingRows ?? []).map((r) => r.subject);
    const toRemove = requested.filter((s) => existing.includes(s));
    if (toRemove.length === 0) throw new HttpError(409, "That subject isn't on the plan.");

    const remaining = existing.filter((s) => !toRemove.includes(s));
    if (remaining.length === 0) {
      throw new HttpError(
        409,
        "That would leave the plan with no subjects — cancel the plan instead.",
      );
    }

    const newTier = `${cadence}_${remaining.length}`;
    const pkg = await resolvePackage(db, newTier, await studentLevel(db, payload.student_id));
    if (!pkg?.stripe_price_id) throw new Error(`The ${newTier} plan has no Stripe price.`);

    const stripeSub = await stripe.subscriptions.retrieve(row.stripe_subscription_id);
    const itemId = stripeSub.items.data[0]?.id;
    if (!itemId) throw new HttpError(500, "Couldn't find the subscription item to change.");

    await stripe.subscriptions.update(row.stripe_subscription_id, {
      items: [{ id: itemId, price: pkg.stripe_price_id }],
      // Credit the unused portion against the next invoice rather than invoicing
      // now — see the note above.
      proration_behavior: "create_prorations",
      metadata: { ...stripeSub.metadata, tier: newTier },
    });

    // Un-enrol and shrink the grant together, so the material locks the moment
    // the money stops. The enrolment row carries the board, so it has to go
    // rather than linger: a stale row would make add_subjects reject re-adding
    // the subject later as "already on the plan".
    await applyEnrolmentChange(db, payload.student_id, [], toRemove);

    await db
      .from("subscriptions")
      .update({ plan: newTier, updated_at: new Date().toISOString() })
      .eq("stripe_subscription_id", row.stripe_subscription_id);

    return { ok: true, plan: newTier, removed: toRemove, remaining };
  } finally {
    await releaseLease(db, payload.student_id);
  }
}

/**
 * What Stripe will actually charge for a pending item swap, straight from
 * Stripe rather than guessed at in our own arithmetic.
 *
 * Cadence prices are not comparable by hand — £19.99/week against £55.99/month
 * against £139.99/quarter, part-way through a period, with a credit for unused
 * time. Only Stripe knows the number, so the confirm dialog quotes this instead
 * of inventing one.
 *
 * Returns null rather than throwing: a preview failing must not block the
 * change itself, so the UI degrades to "Stripe will prorate this" instead of
 * showing a wrong figure.
 */
async function previewItemSwap(
  stripe: Stripe,
  subscriptionId: string,
  itemId: string,
  priceId: string,
): Promise<{ amount_due: number; currency: string } | null> {
  // The parameter shape moved from flat `subscription_*` keys to a nested
  // `subscription_details` object partway through the API versions this project
  // has run on. Try the current shape, fall back to the legacy one.
  const nested = {
    subscription: subscriptionId,
    subscription_details: {
      items: [{ id: itemId, price: priceId }],
      proration_behavior: "always_invoice",
    },
  };
  const flat = {
    subscription: subscriptionId,
    subscription_items: [{ id: itemId, price: priceId }],
    subscription_proration_behavior: "always_invoice",
  };

  // `retrieveUpcoming` exists on the wire but has been dropped from, or renamed
  // in, the SDK's own types depending on the pinned version. Naming the shape we
  // rely on is more honest than `any`: it says exactly which call and which two
  // fields this depends on, so a future SDK bump breaks here rather than
  // silently returning undefined into a price shown to a customer.
  const invoices = stripe.invoices as unknown as {
    retrieveUpcoming(
      params: Record<string, unknown>,
    ): Promise<{ amount_due?: number; currency?: string }>;
  };

  for (const params of [nested, flat]) {
    try {
      const inv = await invoices.retrieveUpcoming(params);
      return { amount_due: inv.amount_due ?? 0, currency: inv.currency ?? "gbp" };
    } catch (err) {
      console.warn("stripe-checkout: upcoming-invoice preview failed:", (err as Error).message);
    }
  }
  return null;
}

/**
 * Switch billing cadence on the subscription the family already has.
 *
 * Modifies the existing Stripe subscription in place, with proration, rather
 * than selling them a second one — see ChangeCadencePayload for why the old
 * checkout-based "switch plan" was actively harmful.
 *
 * The new tier keeps the subject count from student_enrolments, so switching
 * can only ever change *when* they pay, never *what they get*. That is what
 * makes it safe to offer as a one-click control: there is nothing to ask.
 *
 * `preview: true` prices the move and returns without mutating anything.
 */
async function handleChangeCadence(req: Request, payload: ChangeCadencePayload) {
  const user = await requireUser(req);
  const db = admin();
  const stripe = stripeClient();

  if (!payload.student_id) throw new HttpError(400, "student_id is required.");
  const cadence = tierCadence(payload.cadence);
  if (!cadence || cadence !== payload.cadence) {
    throw new HttpError(400, "That isn't a billing cadence we offer.");
  }

  const { data: row } = await db
    .from("subscriptions")
    .select("user_id, stripe_subscription_id, status, plan, cancel_at_period_end")
    .eq("student_id", payload.student_id)
    .maybeSingle();
  if (!row?.stripe_subscription_id) throw new HttpError(404, "No active plan to change.");

  await assertCanManage(user.id, payload.student_id, row.user_id);
  if (!payload.preview) {
    // A parent's take-over opened before this change was priced and dated
    // from the plan as it was. Close it: they reopen it on the plan as it is.
    await expireOpenCheckouts(stripe, payload.student_id);
  }

  const live = row.status === "active" || row.status === "trialing";
  if (!live || row.cancel_at_period_end) {
    throw new HttpError(409, "Resume the plan before changing how often you're billed.");
  }

  // A preview changes nothing, so it doesn't wait on (or hold up) a real change.
  if (!payload.preview) await takeLease(db, payload.student_id);
  try {
    // Coverage is whatever they're actually enrolled in — never a client-supplied
    // count, so a switch can't quietly buy or drop a subject.
    const { data: enrolRows, error: enrolError } = await db
      .from("student_enrolments")
      .select("subject")
      .eq("student_id", payload.student_id);
    if (enrolError) throw new Error(`student_enrolments: ${enrolError.message}`);
    const count = Math.min(Math.max((enrolRows ?? []).length, 1), MAX_SUBJECTS);

    const newTier = `${cadence}_${count}`;
    if (newTier === row.plan) throw new HttpError(409, "That's already the current plan.");

    const pkg = await resolvePackage(db, newTier, await studentLevel(db, payload.student_id));
    if (!pkg?.stripe_price_id) throw new Error(`The ${newTier} plan has no Stripe price.`);

    const stripeSub = await stripe.subscriptions.retrieve(row.stripe_subscription_id);
    assertTakeOverStarted(stripeSub, "switch how often you pay");
    const itemId = stripeSub.items.data[0]?.id;
    if (!itemId) throw new HttpError(500, "Couldn't find the subscription item to change.");

    const quote = await previewItemSwap(
      stripe,
      row.stripe_subscription_id,
      itemId,
      pkg.stripe_price_id,
    );

    if (payload.preview) {
      return {
        ok: true,
        preview: true,
        plan: newTier,
        plan_name: pkg.name,
        subjects: count,
        amount_due_now: quote?.amount_due ?? null,
        currency: quote?.currency ?? "gbp",
      };
    }

    // A cadence change resets the billing period, so the proration is invoiced
    // now rather than parked on a future bill: the family is starting a new week
    // / month / term today and the invoice should say so.
    const updated = await swapPriceAndCharge(
      stripe,
      row.stripe_subscription_id,
      {
        items: [{ id: itemId, price: pkg.stripe_price_id }],
        metadata: { ...stripeSub.metadata, tier: newTier },
      },
      row.user_id === user.id,
    );

    const periodEndTs =
      updated.current_period_end ??
      (updated.items?.data?.[0] as { current_period_end?: number } | undefined)?.current_period_end;
    await db
      .from("subscriptions")
      .update({
        plan: newTier,
        current_period_end: periodEndTs ? new Date(periodEndTs * 1000).toISOString() : null,
        updated_at: new Date().toISOString(),
      })
      .eq("stripe_subscription_id", row.stripe_subscription_id);

    return {
      ok: true,
      plan: newTier,
      plan_name: pkg.name,
      subjects: count,
      amount_due_now: quote?.amount_due ?? null,
      currency: quote?.currency ?? "gbp",
    };
  } finally {
    if (!payload.preview) await releaseLease(db, payload.student_id);
  }
}

/**
 * The billing household's payment history, newest first — the parent's and the
 * linked student's invoices merged into one shared list (see
 * householdCustomerIds). Each customer's invoices are fetched, combined, sorted
 * by date and capped, so both personas see the same history for the plans that
 * connect them, and no one else's: a parent's card can also carry a sibling's
 * plan.
 */
async function handleInvoices(req: Request) {
  const user = await requireUser(req);
  const stripe = stripeClient();

  const customerIds = await householdCustomerIds(user.id);
  if (customerIds.length === 0) return { invoices: [] };
  await claimBillingSession(req, "stripe_invoices");

  // An invoice is shown when its plan is for the caller or one of the
  // caller's own children (the plan's metadata.student_id, as the webhook
  // reads it). One with no student recorded only to the account that paid it.
  const db = admin();
  const [children, own] = await Promise.all([
    db.from("parent_student_links").select("student_id").eq("parent_id", user.id),
    db.from("stripe_customers").select("stripe_customer_id").eq("user_id", user.id),
  ]);
  if (children.error) throw new Error(`parent_student_links: ${children.error.message}`);
  if (own.error) throw new Error(`stripe_customers: ${own.error.message}`);
  const students = new Set([user.id, ...(children.data ?? []).map((c) => c.student_id)]);
  const paidBy = new Set((own.data ?? []).map((c) => c.stripe_customer_id));
  const forCaller = (inv: Stripe.Invoice) => {
    const student = inv.subscription_details?.metadata?.student_id;
    if (student) return students.has(student);
    const customer = typeof inv.customer === "string" ? inv.customer : inv.customer?.id;
    return !!customer && paidBy.has(customer);
  };

  // Under Deno the SDK's list() resolves to `any`, so the shape is named here
  // rather than on each callback below.
  const lists: Stripe.ApiList<Stripe.Invoice>[] = await Promise.all(
    customerIds.map((customer) => stripe.invoices.list({ customer, limit: 24 })),
  );

  const invoices = lists
    .flatMap((list) => list.data)
    .filter(forCaller)
    .sort((a, b) => b.created - a.created)
    .slice(0, 24)
    .map((inv) => ({
      id: inv.id,
      number: inv.number,
      created: inv.created,
      status: inv.status,
      currency: inv.currency,
      amount_paid: inv.amount_paid,
      amount_due: inv.amount_due,
      description: inv.lines?.data?.[0]?.description ?? null,
      hosted_invoice_url: inv.hosted_invoice_url ?? null,
      invoice_pdf: inv.invoice_pdf ?? null,
    }));

  return { invoices };
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });

  try {
    // Typed as the app sends it. Each handler checks the fields it uses.
    const payload = (await readBody<BillingPayload>(req)) as BillingPayload;
    let result: unknown;
    switch (payload.action) {
      case "checkout":
        result = await handleCheckout(req, payload);
        break;
      case "portal":
        result = await handlePortal(req, payload);
        break;
      case "cancel":
      case "pause":
      case "resume":
        result = await handleManage(req, payload);
        break;
      case "add_subjects":
        result = await handleAddSubjects(req, payload);
        break;
      case "remove_subjects":
        result = await handleRemoveSubjects(req, payload);
        break;
      case "change_cadence":
        result = await handleChangeCadence(req, payload);
        break;
      case "invoices":
        result = await handleInvoices(req);
        break;
      case "trial_terms":
        result = await handleTrialTerms(req, payload);
        break;
      default:
        throw new HttpError(400, "Unknown action.");
    }

    return new Response(JSON.stringify(result), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (err) {
    // Only our own HttpErrors are written for families to read. Anything else —
    // Stripe's text ("No such customer: 'cus_…'"), a database constraint, an ops
    // hint — is logged here in full and replaced with a plain message.
    const status = err instanceof HttpError ? err.status : 500;
    const message = err instanceof HttpError ? err.message : GENERIC_ERROR;
    console.error("stripe-checkout:", err instanceof HttpError ? err.message : err);
    return new Response(JSON.stringify({ error: message }), {
      status,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
