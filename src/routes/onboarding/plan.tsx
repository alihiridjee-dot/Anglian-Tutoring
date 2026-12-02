import { useOnboardingUser } from "@/hooks/useOnboardingUser";
import { EmptyState, ErrorNote, Spinner } from "@/components/Shared";
import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useQueryClient } from "@tanstack/react-query";
import { useCallback, useState } from "react";
import { Loader2, CreditCard, Gift, Lock, Users } from "lucide-react";
import { useSignOut } from "@/hooks/useSignOut";
import { formatPence } from "@/lib/billing/billing";
import { usePlanStep, type SearchParams } from "@/components/onboarding/usePlanStep";
import { TrialCodeField } from "@/components/billing/TrialCodeField";
import { trialLength } from "@/lib/billing/trialCode";
import { useTrialTerms } from "@/hooks/data/useBilling";
import { ParentPaysPanel } from "@/components/onboarding/ParentPaysPanel";
import { WelcomeVideo } from "@/components/WelcomeVideo";
import { markWelcomeVideoWatched } from "@/lib/profile/welcomeTour";
import {
  AskParentCard,
  CadencePicker,
  EditSubjectsButton,
  PaymentConfirming,
  PaymentStillConfirming,
  PlanOnHold,
  PlanSummary,
  PlanTotal,
} from "@/components/onboarding/PlanStepParts";

/**
 * Step 5 — the paywall / resubscribe page.
 *
 * Rather than a flat wall of tiers, this reads the subjects and level the
 * student already chose in onboarding and builds ONE price from them, the way
 * the exam builder does. The subject count is derived from their enrolments, so
 * a student enrolled in one subject can only ever be sold the one-subject plan —
 * the mismatch that used to slip a 1-subject student onto a 2-subject tier
 * simply can't happen. The only choice left here is how often to pay:
 * weekly, monthly, or termly.
 *
 * Two ways through, because the people who use this app and the people who own
 * the bank cards are usually not the same person:
 *
 *   • pay now — Stripe Checkout, in the student's own name.
 *   • my parent is paying — a one-time link as a QR code. The parent opens it
 *     on their own phone, signs up already linked, and pays; this page waits
 *     and lets the student in when the payment lands.
 *   • ask a parent — an emailed invite (also waiting in their account if they
 *     have one), or the student's invite code to pass on. The parent links,
 *     then pays.
 */
export const Route = createFileRoute("/onboarding/plan")({
  head: () => ({ meta: [{ title: "Choose a plan | Anglia Educate" }] }),
  validateSearch: (search: Record<string, unknown>): SearchParams => ({
    checkout:
      search.checkout === "success" || search.checkout === "cancelled"
        ? search.checkout
        : undefined,
  }),
  component: PlanStep,
});

function PlanStep() {
  const navigate = useNavigate();
  const user = useOnboardingUser();
  const queryClient = useQueryClient();
  const search = Route.useSearch();
  const signOut = useSignOut();

  const step = usePlanStep({ navigate, user, queryClient, search });
  const {
    loading,
    loadError,
    retryLoad,
    noSubjects,
    resumable,
    paymentOverdue,
    planStatePending,
    planStateError,
    refetchPlanState,
    redirecting,
    confirmDelayed,
    setConfirmRound,
    welcomeVideo,
    enterDashboard,
    selectedPkg,
    selectedUnit,
    payNow,
    trialCode,
    setTrialCode,
    neverSubscribed,
  } = step;
  // Only a student who has never had a plan can start a trial.
  const withTrial = neverSubscribed && !!trialCode.trim();
  // How long this code's trial is, once the server has said (a code can give its own).
  const trialDays = useTrialTerms(withTrial ? trialCode : "").data?.days;
  // "My parent is paying": the QR code takes the pay button's place. When the
  // parent's payment lands, the same welcome as a payment of the student's own.
  const [parentPays, setParentPays] = useState(false);
  const parentPaid = useCallback(
    () => void navigate({ to: "/onboarding/plan", search: { checkout: "success" }, replace: true }),
    [navigate],
  );

  // Paid, and new here: the welcome video, full screen, then the dashboard tour.
  if (search.checkout === "success" && welcomeVideo) {
    return (
      <WelcomeVideo
        skippable={false}
        onWatched={() => markWelcomeVideoWatched(user.id)}
        onDone={enterDashboard}
      />
    );
  }

  if (search.checkout === "success" && confirmDelayed) {
    return <PaymentStillConfirming onCheckAgain={() => setConfirmRound((n) => n + 1)} />;
  }

  if (search.checkout === "success") {
    return <PaymentConfirming />;
  }

  // Wait for the plan-state answer before choosing a branch. Flashing the shop
  // at a student who only paused is the exact mistake this page guards against.
  if (planStatePending) {
    return (
      <div className="pop-card p-6 text-center sm:p-10">
        <Spinner className="py-2" />
      </div>
    );
  }

  // "Couldn't read your plan" is not "you have no plan". Falling through to the
  // shop here is the double-billing case this page exists to prevent: a student
  // who only paused, offered Checkout because one request failed.
  if (planStateError) {
    return (
      <div className="premium-card rounded-3xl p-6 sm:p-8">
        <ErrorNote error={planStateError} onRetry={() => void refetchPlanState()} />
      </div>
    );
  }

  // Dormant plan: this page must not offer to sell anything — not Checkout, and
  // not "ask a parent to pay" either, since a parent buying on top creates the
  // same duplicate subscription. Resume is the whole answer, and it's free.
  // A failed payment is the same: the plan is still there, and the fix is a new
  // card in the billing portal. Checkout would only be refused with a 409.
  if (resumable || paymentOverdue) {
    return (
      <PlanOnHold
        onResume={() => navigate({ to: "/billing" })}
        onSignOut={signOut}
        paymentOverdue={paymentOverdue}
      />
    );
  }

  return (
    <div className="space-y-4">
      <div className="premium-card rounded-3xl p-6 sm:p-8 rise-in">
        <div className="mb-3 flex items-start justify-between gap-4">
          <h1 className="font-display text-2xl font-bold tracking-tight">Your plan</h1>
          {!loading && !loadError && !noSubjects && (
            <EditSubjectsButton onClick={() => navigate({ to: "/onboarding/subjects" })} />
          )}
        </div>

        {loading ? (
          <Spinner className="py-10" />
        ) : loadError ? (
          <ErrorNote error={loadError} onRetry={retryLoad} />
        ) : noSubjects ? (
          <EmptyState
            title="Pick your subjects first"
            body="Your plan is priced on the subjects you study with us, and you haven't chosen any yet."
            action={{ to: "/onboarding/subjects", label: "Choose subjects" }}
            compact
          />
        ) : (
          <>
            <PlanSummary {...step} />

            {/* The link carries the cadence picked when it was made; the parent
                can change it on their side. */}
            {!parentPays && <CadencePicker {...step} />}

            <PlanTotal selectedPkg={selectedPkg} selectedUnit={selectedUnit} />

            {!selectedPkg && (
              <p className="mt-3 text-xs text-rose-600">
                We couldn't find a matching plan for your subjects. Please get in touch and we'll
                sort it out.
              </p>
            )}

            {parentPays ? (
              <ParentPaysPanel
                cadence={step.cadence}
                onPaid={parentPaid}
                onClose={() => setParentPays(false)}
              />
            ) : (
              <>
                <button
                  type="button"
                  onClick={payNow}
                  disabled={!selectedPkg || redirecting}
                  className="btn-premium mt-7 w-full h-13 rounded-2xl text-base inline-flex items-center justify-center gap-2"
                >
                  {redirecting ? (
                    <>
                      <Loader2 className="size-5 animate-spin" /> Taking you to Stripe…
                    </>
                  ) : withTrial ? (
                    <>
                      <Gift className="size-5" /> Start{" "}
                      {trialDays ? `${trialLength(trialDays, true)} free trial` : "free trial"}
                    </>
                  ) : (
                    <>
                      <CreditCard className="size-5" /> Continue to payment
                    </>
                  )}
                </button>

                <button
                  type="button"
                  onClick={() => setParentPays(true)}
                  disabled={!selectedPkg || redirecting}
                  className="btn-soft mt-3 w-full h-13 rounded-2xl text-base inline-flex items-center justify-center gap-2"
                >
                  <Users className="size-5" /> My parent is paying
                </button>

                <div
                  className={`mt-5 flex flex-wrap items-center gap-3 ${
                    neverSubscribed ? "justify-between" : "justify-center"
                  }`}
                >
                  {neverSubscribed && (
                    <TrialCodeField
                      // Opened, the field and its terms take the whole row.
                      className="has-[input]:basis-full"
                      value={trialCode}
                      onChange={setTrialCode}
                      thenPrice={
                        selectedPkg
                          ? `${formatPence(selectedPkg.price_pence)} ${selectedUnit}`
                          : undefined
                      }
                    />
                  )}
                  <p className="inline-flex items-center gap-1.5 text-sm font-medium">
                    <Lock className="size-4 text-[color:var(--tint)]" aria-hidden /> Card details go
                    to Stripe, never to us
                  </p>
                </div>
              </>
            )}
          </>
        )}
      </div>

      <AskParentCard {...step} />

      <div className="flex items-center justify-between px-1">
        <button
          type="button"
          onClick={() => navigate({ to: "/onboarding/school" })}
          className="inline-flex min-h-11 items-center text-xs text-muted-foreground hover:text-foreground sm:pointer-fine:min-h-0"
        >
          ← Back to your profile
        </button>
        <button
          type="button"
          onClick={signOut}
          className="inline-flex min-h-11 items-center text-xs text-muted-foreground hover:text-foreground sm:pointer-fine:min-h-0"
        >
          Sign out
        </button>
      </div>
    </div>
  );
}
