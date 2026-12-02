import { usePageRestore } from "@/hooks/usePageRestore";
import { type useNavigate } from "@tanstack/react-router";
import { useCallback, useEffect, useMemo, useState } from "react";
import { type QueryClient } from "@tanstack/react-query";
import { type User } from "@supabase/supabase-js";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { invalidateGuardState } from "@/lib/auth/guardState";
import { usePackages, useOwnPlanState } from "@/hooks/data/useBilling";
import { useEnrolments } from "@/hooks/data/useEnrolments";
import { inviteMessage, useInviteParent, type InviteResult } from "@/hooks/data/useParentLinks";
import { startCheckout } from "@/lib/billing/billing";
import { forgetTrialCode, readTrialCode } from "@/lib/billing/trialCode";
import { readWelcomeTourSeen, readWelcomeVideoWatched } from "@/lib/profile/welcomeTour";
import {
  BEST_VALUE_CADENCE,
  BEST_VALUE_LABEL,
  CADENCES as BILLING_CADENCES,
  type Cadence,
} from "@/lib/billing/entitlements";

export type SearchParams = { checkout?: "success" | "cancelled" };

/**
 * Billing cadences, in display order. Each maps to the `${key}_${n}` tiers. The
 * "Best value" note comes from the one shared choice, so this page can't
 * disagree with the landing page about which cadence it is.
 */
export const CADENCES: { key: Cadence; label: string; unit: string; note?: string }[] =
  BILLING_CADENCES.map((c) => ({
    ...c,
    note: c.key === BEST_VALUE_CADENCE ? BEST_VALUE_LABEL : undefined,
  }));

/**
 * The paywall's working state: the one price built from the student's
 * enrolments, whether they already hold a dormant plan, the wait for Stripe's
 * webhook after Checkout, and the two ways to pay.
 */
export function usePlanStep({
  navigate,
  user,
  queryClient,
  search,
}: {
  navigate: ReturnType<typeof useNavigate>;
  user: User;
  queryClient: QueryClient;
  search: SearchParams;
}) {
  const {
    enrolments,
    level,
    inviteCode,
    loading: loadingEnrolments,
    error: enrolmentsError,
    refetch: refetchEnrolments,
  } = useEnrolments();
  const {
    data: packages = [],
    isLoading: loadingPackages,
    error: packagesError,
    refetch: refetchPackages,
  } = usePackages(level);
  const loading = loadingPackages || loadingEnrolments;
  // A failed read of the subjects or the prices: the price can't be known, so
  // nothing is shown or sold until a retry works. An unread subject list used
  // to price as one subject while Checkout charged the real count.
  const loadError = enrolmentsError ?? packagesError ?? null;
  const retryLoad = () => {
    if (enrolmentsError) refetchEnrolments();
    if (packagesError) void refetchPackages();
  };
  // Read fine, and there are none: a plan would pay for an empty account.
  const noSubjects = !loading && !loadError && enrolments.length === 0;

  // The plan size is the student's actual number of enrolled subjects, clamped
  // to the tiers we sell (1–3). This is the whole point: they don't pick a size,
  // it's read from what they're studying, so price and enrolment can't disagree.
  const subjectCount = Math.min(Math.max(enrolments.length, 1), 3);

  // A student landing here with a paused (or period-end-cancelled) plan must
  // resume it, not buy a second one on top — see useOwnPlanState for why that
  // would quietly double-bill the family. When it's true this page stops being
  // a shop entirely; the edge function refuses the purchase as well.
  const {
    resumable,
    paymentOverdue,
    neverSubscribed,
    isPending: planStatePending,
    error: planStateError,
    refetch: refetchPlanState,
  } = useOwnPlanState();

  // Preselect the cadence the student picked on the pricing page (stashed in
  // auth metadata at signup as e.g. "weekly_2"); otherwise keep monthly.
  const [cadence, setCadence] = useState<Cadence>(() => {
    const intended = user.user_metadata?.intended_tier as string | undefined;
    return CADENCES.find((c) => intended?.startsWith(c.key))?.key ?? "monthly";
  });
  const [redirecting, setRedirecting] = useState(false);
  // Back from Stripe restores this page as it was left — spinner and all.
  usePageRestore(() => setRedirecting(false));
  // The confirmation poll ran out. `confirmRound` restarts it.
  const [confirmDelayed, setConfirmDelayed] = useState(false);
  const [confirmRound, setConfirmRound] = useState(0);
  const [parentEmail, setParentEmail] = useState("");
  const [inviting, setInviting] = useState(false);
  // What the invite did: emailed (or not this time) to a parent with an
  // account or without one, or refused.
  const [inviteOutcome, setInviteOutcome] = useState<InviteResult | null>(null);
  const invite = useInviteParent();
  // A code from the emailed link, read after mount so the server render and
  // the first client render agree.
  const [trialCode, setTrialCode] = useState("");
  useEffect(() => setTrialCode(readTrialCode()), []);

  // The concrete package for a cadence at this student's subject count.
  const packageFor = useMemo(
    () => (c: Cadence) => packages.find((p) => p.tier === `${c}_${subjectCount}`),
    [packages, subjectCount],
  );
  const selectedPkg = packageFor(cadence);
  const selectedUnit = CADENCES.find((c) => c.key === cadence)!.unit;

  // A new student's welcome video, shown here the moment the payment is
  // confirmed, before the dashboard draws. The tour starts after it.
  const [welcomeVideo, setWelcomeVideo] = useState(false);

  const enterDashboard = useCallback(() => {
    // The auth guard caches its answer for a minute. Without evicting it, the
    // student lands on a dashboard still wearing the paywall they just paid to
    // remove. Evicted only now: done earlier, a guard re-run during the video
    // would whisk the student to the dashboard mid-video.
    invalidateGuardState(queryClient);
    toast.success("You're all set — welcome to Anglia Educate.");
    navigate({ to: "/dashboard" });
  }, [navigate, queryClient]);

  /**
   * Coming back from Stripe means the payment succeeded, not that we know about
   * it yet — the webhook is a separate round trip. Poll for it rather than
   * trusting the redirect, which is just a URL the student could have typed.
   */
  useEffect(() => {
    if (search.checkout !== "success") return;
    let cancelled = false;
    let attempts = 0;

    const poll = async () => {
      const { data } = await supabase.rpc("my_access_state").single();
      if (cancelled) return;
      if (data?.has_access) {
        forgetTrialCode();
        // Only a student who has never been through the tour. A returning
        // one, or one whose profile can't be read, goes straight in.
        const isNew =
          !readWelcomeVideoWatched(user.id) &&
          (await readWelcomeTourSeen(user.id).catch(() => "unknown")) === null;
        if (cancelled) return;
        if (isNew) setWelcomeVideo(true);
        else enterDashboard();
        return;
      }
      if (++attempts < 15) setTimeout(poll, 1000);
      // Out of attempts. This used to toast "refresh in a moment" and leave
      // "Confirming your payment… Don't close this tab" on screen for ever,
      // with nothing to press.
      else if (!cancelled) setConfirmDelayed(true);
    };
    setConfirmDelayed(false);
    poll();
    return () => {
      cancelled = true;
    };
  }, [search.checkout, enterDashboard, user.id, confirmRound]);

  useEffect(() => {
    if (search.checkout === "cancelled") toast.info("Checkout cancelled — nothing was charged.");
  }, [search.checkout]);

  const payNow = async () => {
    if (!selectedPkg || noSubjects) return;
    setRedirecting(true);
    try {
      // Trials are for students who have never had a plan; the server refuses
      // the rest, so a stored code is never sent for a returning one.
      await startCheckout({
        tier: selectedPkg.tier,
        returnTo: "onboarding",
        trialCode: neverSubscribed ? trialCode : undefined,
      });
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Couldn't open checkout — try again.");
      setRedirecting(false);
    }
  };

  const inviteParent = async () => {
    if (!parentEmail.trim()) return toast.error("Enter your parent's email first.");
    setInviting(true);
    try {
      const address = parentEmail.trim().toLowerCase();
      const result = await invite.mutateAsync(address);
      setInviteOutcome(result);
      if (result.status === "invited" && result.email === "sent") {
        toast.success(inviteMessage(result, address));
      } else toast.info(inviteMessage(result, address));
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Couldn't send that invite.");
    } finally {
      setInviting(false);
    }
  };

  return {
    enrolments,
    level,
    loading,
    loadError,
    retryLoad,
    noSubjects,
    subjectCount,
    resumable,
    paymentOverdue,
    neverSubscribed,
    planStatePending,
    planStateError,
    refetchPlanState,
    cadence,
    setCadence,
    redirecting,
    confirmDelayed,
    setConfirmRound,
    welcomeVideo,
    enterDashboard,
    parentEmail,
    setParentEmail,
    inviting,
    inviteOutcome,
    setInviteOutcome,
    inviteCode,
    packageFor,
    trialCode,
    setTrialCode,
    selectedPkg,
    selectedUnit,
    payNow,
    inviteParent,
  };
}

export type PlanStepState = ReturnType<typeof usePlanStep>;
