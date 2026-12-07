import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { toast } from "sonner";
import { StepCard } from "@/components/onboarding/StepCard";
import { ErrorNote, Spinner } from "@/components/Shared";
import { useOnboardingUser } from "@/hooks/useOnboardingUser";
import { useStepPrefill } from "@/hooks/useStepPrefill";
import { supabase } from "@/integrations/supabase/client";
import { validatePhone } from "@/lib/auth/validation";
import { dbError } from "@/lib/platform/errors";
import { PHONE_MAX } from "@/lib/platform/textLimits";

/**
 * Step 5 — a number to ring the student or a parent on (`profiles.phone`).
 *
 * Half required: there is no Skip, so a student either gives a number or
 * presses "I'd rather not". Leaving it blank and pressing Continue is not a
 * way through. It sits before the school step because that step is what marks
 * setup finished, and the guard would let a finished student walk past it.
 *
 * "I'd rather not" saves nothing, like Skip on the other steps: it neither
 * records the refusal nor clears a number given on an earlier visit.
 */
export const Route = createFileRoute("/onboarding/phone")({
  head: () => ({ meta: [{ title: "Phone | Anglia Educate" }] }),
  component: PhoneStep,
});

function PhoneStep() {
  const navigate = useNavigate();
  const user = useOnboardingUser();
  const [phone, setPhone] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const prefill = useStepPrefill(
    async () => {
      const { data, error } = await supabase
        .from("profiles")
        .select("phone")
        .eq("id", user.id)
        .maybeSingle();
      if (error) throw error;
      return data?.phone ?? null;
    },
    (saved) => {
      if (saved) setPhone(saved);
    },
  );

  const next = () => navigate({ to: "/onboarding/school" });

  const handleContinue = async () => {
    const problem = validatePhone(phone);
    setError(problem);
    if (problem) return;

    setSaving(true);
    try {
      const { error } = await supabase
        .from("profiles")
        .update({ phone: phone.trim() })
        .eq("id", user.id);
      if (error) throw dbError(error);
      next();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Couldn't save your number. Try again.");
    } finally {
      setSaving(false);
    }
  };

  const heading = {
    title: "What's the best number to reach you or a parent on?",
    subtitle: "We'll give you a ring to say hello, answer any questions and help you get started.",
    onBack: () => navigate({ to: "/onboarding/questions" }),
    onSkip: next,
    skipLabel: "I'd rather not",
    onContinue: handleContinue,
    saving,
  };

  // Until the saved number is in, the box would show empty and a returning
  // student would be asked again for a number we already have.
  if (!prefill.ready) {
    return (
      <StepCard {...heading} continueDisabled>
        {prefill.error ? (
          <ErrorNote error={prefill.error} onRetry={prefill.retry} />
        ) : (
          <Spinner className="py-10" />
        )}
      </StepCard>
    );
  }

  return (
    // An empty box leaves Continue off, so "I'd rather not" is the only way
    // past it without a number.
    <StepCard {...heading} continueDisabled={!phone.trim()}>
      <div>
        <label className="block">
          <span className="ask-label">Phone number</span>
          <input
            type="tel"
            autoComplete="tel"
            value={phone}
            onChange={(e) => {
              setPhone(e.target.value);
              if (error) setError(null);
            }}
            onKeyDown={(e) => {
              if (e.key === "Enter" && phone.trim()) void handleContinue();
            }}
            maxLength={PHONE_MAX}
            placeholder="e.g. 07700 900123"
            aria-invalid={!!error}
            className="pop-input mt-2 h-12 w-full px-4 text-base"
          />
        </label>
        {error && <p className="text-destructive mt-2 text-sm font-semibold">{error}</p>}
      </div>
    </StepCard>
  );
}
