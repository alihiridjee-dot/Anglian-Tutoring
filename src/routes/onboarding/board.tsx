import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useOnboardingUser } from "@/hooks/useOnboardingUser";
import { useStepPrefill } from "@/hooks/useStepPrefill";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { dbError } from "@/lib/platform/errors";
import { LEVELS, BOARDS, type LevelV, type BoardV } from "@/lib/curriculum/taxonomy";
import { StepCard, ChoiceTile } from "@/components/onboarding/StepCard";
import { ErrorNote, Spinner } from "@/components/Shared";
import { useCurriculumCoverage } from "@/hooks/data/useCurriculumCoverage";
import { examYearOptions, knownMainBoard } from "@/lib/auth/onboarding";

/**
 * Step 1 — level, exam year and exam board.
 *
 * The exam year is asked here, on a step that can't be skipped, because every
 * subject's plan is cut to it: guessed, it was the nearest June, and a Year 10
 * got a two-year course squeezed into one. The nearest summer is chosen to
 * start with, so a student in their final year only has to carry on.
 *
 * The board chosen here is the student's default; it rides to the subjects step
 * in the URL rather than a column, because the board is ultimately stored *per
 * subject* (a student may sit Biology with AQA and Physics with OCR) and there
 * are no enrolment rows to write it to until subjects are picked. Keeping it in
 * the URL also means a refresh mid-flow doesn't lose the answer.
 */
export const Route = createFileRoute("/onboarding/board")({
  head: () => ({ meta: [{ title: "Your exam board | Anglia Educate" }] }),
  component: BoardStep,
});

function BoardStep() {
  const navigate = useNavigate();
  const user = useOnboardingUser();
  const [level, setLevel] = useState<LevelV>("gcse");
  const [board, setBoard] = useState<BoardV>("edexcel");
  const [examYear, setExamYear] = useState(() => examYearOptions(null)[0].year);
  const [saving, setSaving] = useState(false);
  const {
    coverage,
    isPending: coverageLoading,
    error: coverageError,
    refetch: refetchCoverage,
  } = useCurriculumCoverage();

  const teachableLevels = coverage.levels();
  const teachableBoards = coverage.boardsFor(level);
  // A-Level offers one summer fewer than GCSE, so a Year 9 answer that then
  // switches to A-Level would be saved without a tile showing it. The nearest
  // summer stands in, as it does before any answer.
  const yearOptions = examYearOptions(level);
  const chosenYear = yearOptions.some((o) => o.year === examYear) ? examYear : yearOptions[0].year;

  // Coverage arrives after the first paint, and the student may have saved a
  // combination that has since lost its curriculum. Once we know what is
  // teachable, move any stranded selection onto something that is — silently,
  // because they have not chosen anything yet at this point.
  useEffect(() => {
    if (coverageLoading || coverage.isEmpty) return;
    if (!teachableLevels.includes(level) && teachableLevels.length) {
      setLevel(teachableLevels[0]);
      return;
    }
    if (!teachableBoards.includes(board) && teachableBoards.length) setBoard(teachableBoards[0]);
  }, [coverageLoading, coverage, level, board, teachableLevels, teachableBoards]);

  // Prefill from whatever the student already told us, so coming back to this
  // step shows their answer rather than silently resetting it to the default.
  const prefill = useStepPrefill(
    async () => {
      const [profile, enrolments] = await Promise.all([
        supabase.from("profiles").select("level, exam_year").eq("id", user.id).maybeSingle(),
        supabase.from("student_enrolments").select("board").eq("student_id", user.id).limit(1),
      ]);
      if (profile.error) throw profile.error;
      if (enrolments.error) throw enrolments.error;
      return { profile: profile.data, enrolments: enrolments.data };
    },
    ({ profile, enrolments }) => {
      // The pricing page sends a level key; only the ones that are real levels
      // here can seed the answer (it also emits "gcse_separate" and "ks3").
      const intendedLevel = user.user_metadata?.intended_level as string | undefined;
      if (profile?.level) setLevel(profile.level as LevelV);
      else if (intendedLevel && LEVELS.some((l) => l.value === intendedLevel))
        setLevel(intendedLevel as LevelV);
      // A saved year that is still one on offer; an older one has had its
      // exams, and the nearest summer stands.
      const savedYear = profile?.exam_year;
      if (savedYear && examYearOptions(null).some((o) => o.year === savedYear))
        setExamYear(savedYear);
      // Seed the board from what they picked on the pricing page, but let
      // anything they've already saved win — and they can still change it here.
      const known = knownMainBoard(enrolments, user.user_metadata?.intended_board);
      if (known) setBoard(known);
    },
  );

  const handleContinue = async () => {
    setSaving(true);
    try {
      const { error } = await supabase
        .from("profiles")
        .update({ level, exam_year: chosenYear })
        .eq("id", user.id);
      if (error) throw dbError(error);

      navigate({ to: "/onboarding/subjects", search: { board, level } as never });
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Couldn't save that — try again.");
    } finally {
      setSaving(false);
    }
  };

  const heading = {
    title: "Which exam are you sitting?",
    subtitle: "This scopes everything you'll see — your spec, your videos, your quizzes.",
  };

  // Until the saved answers are in, the tiles would show defaults that
  // Continue could save over them.
  if (!prefill.ready) {
    return (
      <StepCard {...heading} onContinue={handleContinue} continueDisabled>
        {prefill.error ? (
          <ErrorNote error={prefill.error} onRetry={prefill.retry} />
        ) : (
          <Spinner className="py-10" />
        )}
      </StepCard>
    );
  }

  return (
    <StepCard
      {...heading}
      onContinue={handleContinue}
      // A failed coverage read leaves Continue open: not knowing what we teach
      // must never strand a student on step 1.
      continueDisabled={coverageLoading || !coverage.offersBoard(level, board)}
      saving={saving}
    >
      {coverageError && <ErrorNote error={coverageError} onRetry={() => void refetchCoverage()} />}
      <div>
        <label className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
          Level
        </label>
        <div className="mt-2 grid grid-cols-1 gap-2 sm:grid-cols-2">
          {LEVELS.map((l) => {
            const available = coverage.offersLevel(l.value);
            return (
              <ChoiceTile
                key={l.value}
                title={l.label}
                description={available ? undefined : "Not available yet"}
                disabled={!available}
                selected={level === l.value}
                onClick={() => setLevel(l.value)}
              />
            );
          })}
        </div>
      </div>

      <div>
        <label className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
          Exam year
        </label>
        <div className="mt-2 grid grid-cols-1 gap-2 sm:grid-cols-2">
          {yearOptions.map((o) => (
            <ChoiceTile
              key={o.year}
              title={o.label}
              selected={chosenYear === o.year}
              onClick={() => setExamYear(o.year)}
            />
          ))}
        </div>
      </div>

      <div>
        <label className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
          Exam board
        </label>
        <p className="mt-1 text-xs text-muted-foreground">
          Not sure? It's on the front of your exam papers. You can change this later.
        </p>
        {/* Only boards with curriculum at this level are offered, so a board
            appears once its spec is loaded and never at a level it doesn't run
            (OxfordAQA stays hidden until it has a course: BOARDS_WITHOUT_COURSE).
            If coverage fails, every other board shows rather than none — the
            same "don't gate on an error" rule as the levels above. */}
        {coverageLoading ? (
          <Spinner className="py-6" />
        ) : (
          <div className="mt-2 grid grid-cols-2 gap-2 sm:grid-cols-3">
            {BOARDS.filter((b) => coverage.offersBoard(level, b.value)).map((b) => (
              <ChoiceTile
                key={b.value}
                title={b.label}
                selected={board === b.value}
                onClick={() => setBoard(b.value)}
              />
            ))}
          </div>
        )}
      </div>
    </StepCard>
  );
}
