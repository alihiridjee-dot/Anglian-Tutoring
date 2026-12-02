import { createFileRoute } from "@tanstack/react-router";
import { createContext, useCallback, useContext, useEffect, useRef, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { Calendar, KeyRound, Loader2, Mail, Sparkles, Target, type LucideIcon } from "lucide-react";
import { AppLayout } from "@/components/AppLayout";
import { ErrorNote, Ring, Spinner } from "@/components/Shared";
import { TINT_TEXT } from "@/components/planner/workbench/figures";
import { ChoiceTile } from "@/components/onboarding/StepCard";
import { QuestionLoadPicker } from "@/components/practice/QuestionLoadPicker";
import { BitmojiBuilder } from "@/components/profile/BitmojiBuilder";
import { useEnrolments } from "@/hooks/data/useEnrolments";
import { questionLoadKey, useQuestionLoad } from "@/hooks/data/useQuestionLoad";
import { useRoles } from "@/hooks/useRole";
import { useViewerId } from "@/hooks/useViewer";
import { getSessionUserId } from "@/lib/auth/session";
import { examYearOptions } from "@/lib/auth/onboarding";
import { subjectLabel } from "@/lib/curriculum/courseSummary";
import { type BoardV, type SubjectV } from "@/lib/curriculum/taxonomy";
import { ProgramDAL } from "@/lib/planner/programDal";
import { examMondayIn } from "@/lib/planner/pacing";
import { invalidatePlanner } from "@/lib/planner/queries";
import { currentWeekKey } from "@/lib/planner/week";
import { dbError } from "@/lib/platform/errors";
import {
  HEAVIEST_LIVE_LOAD,
  QUESTION_CAPS,
  TOPICS_PER_WEEK_PER_SUBJECT,
  liveLoad,
  minutesPerDay,
  type QuestionLoad,
} from "@/lib/practice/questionLoad";
import { cn } from "@/lib/utils";
import { supabase } from "@/integrations/supabase/client";
import { useAvatarUrl } from "@/hooks/data/useAvatar";
import { AVATAR_BUCKET, avatarObjectPath, renderSvgToAvatarFile } from "@/lib/profile/avatar";
import {
  bitmojiDataUrl,
  loadSavedBitmoji,
  renderBitmojiSvg,
  saveLocalBitmoji,
  seedBitmoji,
  type BitmojiConfig,
} from "@/lib/profile/bitmoji";
import { resolveInitials } from "@/lib/profile/displayName";
import { firstError, validateEmail, validatePassword, validatePhone } from "@/lib/auth/validation";
import { DISPLAY_NAME_MAX, PHONE_MAX } from "@/lib/platform/textLimits";

export const Route = createFileRoute("/_authenticated/profile")({
  head: () => ({ meta: [{ title: "Profile | Anglia Educate" }] }),
  component: ProfilePage,
});

type PanelKey = "avatar" | "name" | "exams" | "questions" | "email" | "password";

const LOAD_WORD: Record<QuestionLoad, { emoji: string; name: string }> = {
  reduced: { emoji: "🪶", name: "Reduced" },
  normal: { emoji: "🎯", name: "Normal" },
  enhanced: { emoji: "🚀", name: "Enhanced" },
};

/** Called by a form once it has saved, so its inline panel closes cleanly. */
const DoneContext = createContext<() => void>(() => {});

/** The points in this week's plan, across every subject: what the minutes are worked from. */
function useWeekPoints() {
  const studentId = useViewerId();
  const isStudent = useIsStudent();
  const { enrolments } = useEnrolments();
  const week = useQuery({
    queryKey: ["profile-week-points", studentId],
    enabled: isStudent && !!studentId,
    queryFn: async () => {
      const { count, error } = await supabase
        .from("student_weekly_plan_points")
        .select("spec_point_id, student_weekly_plans!inner(student_id)", {
          count: "exact",
          head: true,
        })
        .eq("student_weekly_plans.student_id", studentId!)
        .eq("student_weekly_plans.week_start", currentWeekKey());
      if (error) throw new Error(error.message);
      return count ?? 0;
    },
  });
  return {
    ...week,
    // With no plan this week (a new student, a break), worked as at sign-up.
    topicsPerWeek: week.data || enrolments.length * TOPICS_PER_WEEK_PER_SUBJECT,
  };
}

const popInput = "pop-input mt-2 h-12 w-full px-4 text-base";

/** A field: its name as plain bold words over the box, any problem in red under it. */
function PopField({
  label,
  error,
  children,
}: {
  label: string;
  error?: string | null;
  children: React.ReactNode;
}) {
  return (
    <div>
      <label className="block">
        <span className="ask-label">{label}</span>
        {children}
      </label>
      {error && <p className="text-destructive mt-2 text-sm font-semibold">{error}</p>}
    </div>
  );
}

/**
 * The primary action button for an inline form, shown once there is something
 * to save so an untouched form never displays a greyed-out button.
 */
function SaveButton({
  show,
  busy,
  children,
  onClick,
}: {
  show: boolean;
  busy: boolean;
  children: React.ReactNode;
  onClick?: () => void;
}) {
  if (!show && !busy) return null;
  return (
    <button
      type={onClick ? "button" : "submit"}
      onClick={onClick}
      disabled={busy}
      className="btn-solid pop-in inline-flex min-h-11 items-center justify-center gap-2 rounded-xl px-5 py-2.5 text-sm sm:pointer-fine:min-h-0"
    >
      {busy && <Loader2 className="size-4 animate-spin" aria-hidden />}
      {children}
    </button>
  );
}

/** Students only: nobody else has an exam year or is set questions. */
function useIsStudent() {
  const { isTutor } = useRoles();
  const { role, level, enrolments } = useEnrolments();
  return !isTutor && role === "student" && !!level && enrolments.length > 0;
}

/**
 * The profile row, read once for every section on this page.
 *
 * Both the avatar and the name/phone form live on the same row, so they share a
 * query key and React Query serves the second caller from the cache. Saving
 * from either invalidates this key, which keeps the pass and header avatar in step.
 */
function useProfileDetails() {
  return useQuery({
    queryKey: ["profile-details"],
    queryFn: async () => {
      // The session held here, not a call to the auth API: when that call
      // failed it came back as nobody, the form showed empty, and Save then
      // wrote the empty name over the real one. The guard has already checked
      // the session, and RLS checks the read. Thrown, so a failure is an error
      // with Try again rather than a cached "no details".
      const uid = await getSessionUserId();
      if (!uid) throw new Error("Your session has expired. Sign in again.");
      const { data, error } = await supabase
        .from("profiles")
        .select("display_name, phone, avatar_path")
        .eq("id", uid)
        .maybeSingle();
      if (error) throw new Error(error.message);
      return data;
    },
  });
}

/**
 * The custom Bitmoji avatar, stored at the same single private JPEG path per
 * account (`${userId}/avatar`) so every existing avatar surface renders it via
 * signed URLs with no database schema changes.
 */
function useBitmojiAvatar(currentEmail: string | null) {
  const qc = useQueryClient();
  const userId = useViewerId();
  const { data, isLoading } = useProfileDetails();
  const [busy, setBusy] = useState<"save" | "remove" | null>(null);

  const avatarPath = data?.avatar_path ?? null;
  const avatarUrl = useAvatarUrl(avatarPath);

  const refresh = () => {
    qc.invalidateQueries({ queryKey: ["profile-details"] });
    qc.invalidateQueries({ queryKey: ["user-enrolments-and-profile"] });
    qc.invalidateQueries({ queryKey: ["avatar-signed-url"] });
  };

  const initialDraft = useCallback(
    (): BitmojiConfig => loadSavedBitmoji(userId) ?? seedBitmoji(userId ?? currentEmail ?? "user"),
    [userId, currentEmail],
  );

  const save = async (config: BitmojiConfig): Promise<boolean> => {
    setBusy("save");
    try {
      const prepared = await renderSvgToAvatarFile(renderBitmojiSvg(config));
      if (!prepared.ok) {
        toast.error(prepared.reason);
        return false;
      }

      if (!userId) throw new Error("Your session has expired. Sign in again.");

      const path = avatarObjectPath(userId);
      const { error: uploadError } = await supabase.storage
        .from(AVATAR_BUCKET)
        .upload(path, prepared.file, { upsert: true, contentType: "image/jpeg" });
      if (uploadError) throw new Error(uploadError.message);

      // The path, not a URL. A signed URL expires, so storing one would store
      // something that stops working a few minutes later; the path is stable
      // and the URL is minted per read.
      const { error: saveError } = await supabase
        .from("profiles")
        .update({ avatar_path: path })
        .eq("id", userId);
      if (saveError) throw new Error(saveError.message);

      saveLocalBitmoji(userId, config);
      refresh();
      toast.success("Avatar updated");
      return true;
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not save your avatar");
      return false;
    } finally {
      setBusy(null);
    }
  };

  const remove = async (): Promise<boolean> => {
    setBusy("remove");
    try {
      if (!userId) throw new Error("Your session has expired. Sign in again.");

      // Clear the row first. If the object delete then fails we are merely
      // holding an unreferenced file, whereas the other order would leave the
      // profile pointing at something that no longer exists.
      const { error: saveError } = await supabase
        .from("profiles")
        .update({ avatar_path: null })
        .eq("id", userId);
      if (saveError) throw new Error(saveError.message);
      await supabase.storage.from(AVATAR_BUCKET).remove([avatarObjectPath(userId)]);

      refresh();
      toast.success("Avatar removed");
      return true;
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not remove your avatar");
      return false;
    } finally {
      setBusy(null);
    }
  };

  return {
    avatarUrl,
    avatarPath,
    busy,
    ready: !isLoading,
    initials: resolveInitials(data?.display_name, currentEmail),
    initialDraft,
    save,
    remove,
  };
}

/** Account details held on the profile row, as opposed to the auth user. */
function DetailsForm() {
  const done = useContext(DoneContext);
  const qc = useQueryClient();
  const [displayName, setDisplayName] = useState("");
  const [phone, setPhone] = useState("");
  const [phoneError, setPhoneError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const userId = useViewerId();

  const { data, isLoading, error: readError, refetch } = useProfileDetails();

  // Seed the inputs from the row exactly once.
  //
  // React Query hands back a new `data` object on every refetch, and the client
  // is built with default options — so refetchOnWindowFocus is on. Seeding on
  // every `data` change therefore wipes whatever you had typed the moment the
  // window regains focus, and the stale value gets saved over your edit while
  // the form still reports success. The ref pins seeding to the first row that
  // arrives; after that the inputs belong to the user.
  const seeded = useRef(false);
  useEffect(() => {
    if (!data || seeded.current) return;
    seeded.current = true;
    setDisplayName(data.display_name ?? "");
    setPhone(data.phone ?? "");
  }, [data]);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    const error = validatePhone(phone);
    setPhoneError(error);
    if (error) return;

    setSaving(true);
    try {
      if (!userId) throw new Error("Your session has expired. Sign in again.");

      const { error: updateError } = await supabase
        .from("profiles")
        .update({
          display_name: displayName.trim() || null,
          // Empty clears the number rather than storing "".
          phone: phone.trim() || null,
        })
        .eq("id", userId);
      if (updateError) throw new Error(updateError.message);

      // The header initials and the invite notifications both read these.
      qc.invalidateQueries({ queryKey: ["profile-details"] });
      qc.invalidateQueries({ queryKey: ["user-enrolments-and-profile"] });
      toast.success("Details saved");
      done();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not save your details");
    } finally {
      setSaving(false);
    }
  };

  // Save shows once something differs from what is saved.
  const changed =
    data != null &&
    (displayName.trim() !== (data.display_name ?? "") || phone.trim() !== (data.phone ?? ""));

  return (
    <div className="point-panel">
      {readError && data === undefined && (
        <div className="mb-4 max-w-md">
          <ErrorNote error={readError} onRetry={() => void refetch()} />
        </div>
      )}
      <form onSubmit={submit} className="max-w-md space-y-4">
        <PopField label="Your name">
          <input
            value={displayName}
            onChange={(e) => setDisplayName(e.target.value)}
            autoComplete="name"
            maxLength={DISPLAY_NAME_MAX}
            placeholder={isLoading ? "Loading…" : "e.g. Alex Taylor"}
            className={popInput}
          />
        </PopField>
        <PopField label="Phone number" error={phoneError}>
          <input
            type="tel"
            autoComplete="tel"
            value={phone}
            onChange={(e) => {
              setPhone(e.target.value);
              if (phoneError) setPhoneError(null);
            }}
            onBlur={() => setPhoneError(validatePhone(phone))}
            maxLength={PHONE_MAX}
            placeholder="e.g. +44 7700 900123"
            aria-invalid={!!phoneError}
            className={popInput}
          />
        </PopField>
        {/* Held until the row is read: unread, the form is empty, and saving
            it would wipe the name and number. */}
        <div className="flex flex-wrap items-center gap-2 pt-1">
          <SaveButton show={changed} busy={saving}>
            {saving ? "Saving…" : "Save details"}
          </SaveButton>
          <button
            type="button"
            onClick={done}
            disabled={saving}
            className="btn-ghost min-h-11 rounded-xl px-4 py-2 text-sm sm:pointer-fine:min-h-0"
          >
            Cancel
          </button>
        </div>
      </form>
    </div>
  );
}

/** The year on the profile, and the years the plans are set to. */
function useExamYear() {
  const studentId = useViewerId();
  const isStudent = useIsStudent();
  return useQuery({
    queryKey: ["profile-exam-year", studentId],
    enabled: isStudent && !!studentId,
    queryFn: async () => {
      const [profile, plans] = await Promise.all([
        supabase.from("profiles").select("exam_year").eq("id", studentId!).maybeSingle(),
        supabase.from("student_program_plan").select("exam_date").eq("student_id", studentId!),
      ]);
      if (profile.error) throw new Error(profile.error.message);
      if (plans.error) throw new Error(plans.error.message);
      return {
        examYear: profile.data?.exam_year ?? null,
        planYears: (plans.data ?? []).map((p) => Number(p.exam_date.slice(0, 4))),
      };
    },
  });
}

/** The year on the profile; before anyone was asked, the year the plans share. */
function currentExamYear(
  data: { examYear: number | null; planYears: number[] } | undefined,
  level: Parameters<typeof examYearOptions>[0],
) {
  const options = examYearOptions(level);
  const onOffer = (year: number | null | undefined) =>
    year != null && options.some((o) => o.year === year) ? year : null;
  const planYears = data?.planYears ?? [];
  return (
    onOffer(data?.examYear) ??
    (planYears.length > 0 && planYears.every((y) => y === planYears[0])
      ? onOffer(planYears[0])
      : null)
  );
}

/**
 * The summer a student sits their exams. Asked at sign-up; this is where it
 * changes after. Picking a year moves every subject to that June at once
 * (`ProgramDAL.setExamYear`).
 */
function ExamYearForm() {
  const qc = useQueryClient();
  const done = useContext(DoneContext);
  const { isTutor } = useRoles();
  const { role, level, enrolments } = useEnrolments();
  const studentId = useViewerId();
  const isStudent = !isTutor && role === "student" && !!level && enrolments.length > 0;
  const [picked, setPicked] = useState<number | null>(null);
  const [confirming, setConfirming] = useState(false);
  const [saving, setSaving] = useState(false);

  const { data, error, refetch, isLoading } = useExamYear();

  if (!isStudent || !studentId || !level) return null;

  const options = examYearOptions(level);
  const planYears = data?.planYears ?? [];
  const current = currentExamYear(data, level);
  const selected = picked ?? current;
  // Only a tap changes anything. Before one, the tile shown may be a guess from
  // the plans (nobody was asked before 7 Oct), and Save would only confirm it.
  const changes =
    picked != null && (picked !== data?.examYear || planYears.some((year) => year !== picked));
  // Earlier exams squeeze every subject's weeks, so that is asked first.
  const earlier = selected != null && planYears.some((year) => year > selected);

  const save = async () => {
    if (selected == null) return;
    setSaving(true);
    try {
      const { refused } = await ProgramDAL.setExamYear({
        studentId,
        year: selected,
        level,
        courses: enrolments.map((e) => ({
          subject: e.subject as SubjectV,
          board: e.board as BoardV,
        })),
      });
      await Promise.all([
        invalidatePlanner(qc, studentId),
        qc.invalidateQueries({ queryKey: ["profile-exam-year"] }),
      ]);
      // The year is saved either way; a subject that couldn't move says why.
      toast.success(
        refused.length === 0
          ? `Exams set to summer ${selected}.`
          : `Exam year saved: summer ${selected}.`,
      );
      for (const r of refused) toast.error(`${subjectLabel(r.subject)}: ${r.message}`);
      setPicked(null);
      setConfirming(false);
      done();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Couldn't save your exam year. Try again.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="point-panel">
      {error ? (
        <ErrorNote error={error} onRetry={() => void refetch()} />
      ) : isLoading ? (
        <Spinner className="py-6" />
      ) : (
        <div className="space-y-4">
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
            {options.map((o) => (
              <ChoiceTile
                key={o.year}
                title={o.label}
                selected={selected === o.year}
                onClick={() => {
                  setPicked(o.year);
                  setConfirming(false);
                }}
              />
            ))}
          </div>
          {confirming ? (
            <div className="surface-loud space-y-3 p-4">
              <p className="text-sm leading-relaxed font-medium">
                Move every subject’s exams to <span className="font-bold">summer {selected}</span>?
                Your weeks get fuller to fit the course in.
              </p>
              <div className="flex flex-wrap items-center gap-2">
                <SaveButton show busy={saving} onClick={() => void save()}>
                  Move my exams
                </SaveButton>
                <button
                  type="button"
                  disabled={saving}
                  onClick={() => setConfirming(false)}
                  className="btn-ghost min-h-11 rounded-xl px-4 py-2 text-sm sm:pointer-fine:min-h-0"
                >
                  Cancel
                </button>
              </div>
            </div>
          ) : (
            <div className="flex flex-wrap items-center gap-2">
              <SaveButton
                show={changes}
                busy={saving}
                onClick={() => (earlier ? setConfirming(true) : void save())}
              >
                {saving ? "Saving…" : "Save year"}
              </SaveButton>
              <p className="text-muted-foreground text-xs">
                Moves every enrolled subject to that June.
              </p>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

/**
 * How many of each topic's questions a student is set: Reduced, Normal or
 * Enhanced. Takes effect from the next quiz started and the next task handed in.
 */
function QuestionLoadForm() {
  const qc = useQueryClient();
  const done = useContext(DoneContext);
  const { isTutor } = useRoles();
  const { role, level, enrolments } = useEnrolments();
  const studentId = useViewerId();
  const isStudent = !isTutor && role === "student" && !!level && enrolments.length > 0;
  const [picked, setPicked] = useState<QuestionLoad | null>(null);
  const [saving, setSaving] = useState(false);
  const saved = useQuestionLoad(isStudent ? studentId : null);

  const week = useWeekPoints();

  if (!isStudent || !studentId) return null;

  const selected = picked ?? saved.load;
  const error = saved.error ?? week.error;

  const save = async () => {
    setSaving(true);
    try {
      const { error: saveError } = await supabase
        .from("profiles")
        .update({ question_load: selected })
        .eq("id", studentId);
      if (saveError) throw dbError(saveError);
      // The quiz and task pages cut to the level they read here.
      qc.setQueryData(questionLoadKey(studentId), selected);
      setPicked(null);
      toast.success("Saved. It starts with your next quiz and task.");
      done();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Couldn't save that. Try again.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="point-panel">
      {error ? (
        <ErrorNote
          error={error}
          onRetry={() => {
            saved.retry();
            void week.refetch();
          }}
        />
      ) : !saved.ready || week.isLoading ? (
        <Spinner className="py-6" />
      ) : (
        <div className="space-y-5">
          <QuestionLoadPicker
            value={selected}
            onChange={setPicked}
            topicsPerWeek={week.topicsPerWeek}
          />
          <div className="flex flex-wrap items-center gap-2">
            <SaveButton show={selected !== saved.load} busy={saving} onClick={() => void save()}>
              {saving ? "Saving…" : "Save amount"}
            </SaveButton>
            <p className="text-muted-foreground text-xs">
              Starts with your next quiz and written task.
            </p>
          </div>
        </div>
      )}
    </div>
  );
}

function EmailForm({ currentEmail }: { currentEmail: string | null }) {
  const done = useContext(DoneContext);
  const [email, setEmail] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    const next = email.trim().toLowerCase();
    let problem = validateEmail(next);
    if (!problem && next === currentEmail?.toLowerCase()) {
      problem = "That is already your email address";
    }
    setError(problem);
    if (problem) return;

    setSaving(true);
    try {
      const { error: updateError } = await supabase.auth.updateUser({ email: next });
      if (updateError) throw new Error(updateError.message);
      // Supabase does not move the address until the link is clicked, so the
      // header will keep showing the old one until then — say so, or this reads
      // as a silent no-op.
      // With secure email change on, the current address gets a link too, and
      // both have to be clicked.
      toast.success(
        `Confirmation sent to ${next}. If your current address gets one too, click both. Your email changes once that's done.`,
      );
      setEmail("");
      done();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not update your email");
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={submit} className="point-panel max-w-md space-y-4">
      <PopField label="New email" error={error}>
        <input
          type="email"
          autoComplete="email"
          value={email}
          onChange={(e) => {
            setEmail(e.target.value);
            if (error) setError(null);
          }}
          onBlur={() => email && setError(validateEmail(email))}
          placeholder="you@example.com"
          aria-invalid={!!error}
          className={popInput}
        />
      </PopField>
      <p className="text-muted-foreground text-xs">
        We’ll send a confirmation link before switching your sign-in address.
      </p>
      <div className="flex flex-wrap items-center gap-2">
        <SaveButton show={email.trim() !== ""} busy={saving}>
          {saving ? "Sending…" : "Send confirmation"}
        </SaveButton>
        <button
          type="button"
          onClick={done}
          disabled={saving}
          className="btn-ghost min-h-11 rounded-xl px-4 py-2 text-sm sm:pointer-fine:min-h-0"
        >
          Cancel
        </button>
      </div>
    </form>
  );
}

function PasswordForm({ currentEmail }: { currentEmail: string | null }) {
  const done = useContext(DoneContext);
  const [current, setCurrent] = useState("");
  const [next, setNext] = useState("");
  const [confirm, setConfirm] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();

    let problem = firstError(next, validatePassword);
    if (!problem && next !== confirm) problem = "The new passwords do not match";
    if (!problem && next === current)
      problem = "Your new password must differ from the current one";
    if (!problem && !current) problem = "Enter your current password";
    setError(problem);
    if (problem) return;

    if (!currentEmail) {
      toast.error("Your session has expired. Sign in again.");
      return;
    }

    setSaving(true);
    try {
      // Re-authenticate first: an open session alone shouldn't be enough to
      // change the password on it, or a borrowed laptop becomes an account
      // takeover. A failed sign-in leaves the existing session intact.
      const { error: reauthError } = await supabase.auth.signInWithPassword({
        email: currentEmail,
        password: current,
      });
      if (reauthError) {
        setError("Your current password is incorrect");
        return;
      }

      const { error: updateError } = await supabase.auth.updateUser({ password: next });
      // Surfaces Supabase's own rejections (minimum length, and breached-password
      // checks if leaked-password protection is ever enabled — it is currently
      // off on the live project despite config.toml claiming otherwise).
      if (updateError) throw new Error(updateError.message);

      toast.success("Password updated");
      setCurrent("");
      setNext("");
      setConfirm("");
      done();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not update your password");
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={submit} className="point-panel max-w-md space-y-4">
      <PopField label="Current password">
        <input
          type="password"
          autoComplete="current-password"
          value={current}
          onChange={(e) => setCurrent(e.target.value)}
          className={popInput}
        />
      </PopField>
      <PopField label="New password">
        <input
          type="password"
          autoComplete="new-password"
          value={next}
          onChange={(e) => {
            setNext(e.target.value);
            if (error) setError(null);
          }}
          className={popInput}
        />
      </PopField>
      <PopField label="New password again" error={error}>
        <input
          type="password"
          autoComplete="new-password"
          value={confirm}
          onChange={(e) => {
            setConfirm(e.target.value);
            if (error) setError(null);
          }}
          aria-invalid={!!error}
          className={popInput}
        />
      </PopField>
      <div className="flex flex-wrap items-center gap-2 pt-1">
        <SaveButton show={current !== "" || next !== "" || confirm !== ""} busy={saving}>
          {saving ? "Updating…" : "Update password"}
        </SaveButton>
        <button
          type="button"
          onClick={done}
          disabled={saving}
          className="btn-ghost min-h-11 rounded-xl px-4 py-2 text-sm sm:pointer-fine:min-h-0"
        >
          Cancel
        </button>
      </div>
    </form>
  );
}

/** One quiet ledger row whose editor unfolds inline underneath it. */
function LedgerRow({
  id,
  icon: Icon,
  tint,
  label,
  value,
  sub,
  open,
  onToggle,
  children,
}: {
  id: string;
  icon: LucideIcon;
  tint: string;
  label: string;
  value: React.ReactNode;
  sub?: React.ReactNode;
  open: boolean;
  onToggle: () => void;
  children: React.ReactNode;
}) {
  return (
    <div id={`profile-row-${id}`}>
      <button
        type="button"
        onClick={onToggle}
        aria-expanded={open}
        aria-controls={`profile-panel-${id}`}
        className="profile-ledger-row flex min-h-16 w-full cursor-pointer items-center justify-between gap-4 px-5 py-4 text-left sm:px-6"
      >
        <div className="flex min-w-0 items-center gap-3.5">
          <span className={cn("icon-tile size-10 shrink-0", tint)}>
            <Icon className="size-4.5" aria-hidden />
          </span>
          <div className="min-w-0">
            <p className="text-muted-foreground text-xs font-bold">{label}</p>
            <div className="font-display mt-0.5 text-base leading-snug font-extrabold break-words">
              {value}
            </div>
            {sub ? (
              <p className="text-muted-foreground mt-0.5 text-xs font-semibold">{sub}</p>
            ) : null}
          </div>
        </div>
        <span className="btn-soft tint-primary inline-flex min-h-9 shrink-0 items-center rounded-xl px-3.5 py-1.5 text-xs">
          {open ? "Close" : "Change"}
        </span>
      </button>

      {open && (
        <div
          id={`profile-panel-${id}`}
          className={cn("profile-ledger-body px-5 py-5 sm:px-6", tint)}
        >
          {children}
        </div>
      )}
    </div>
  );
}

function ProfilePage() {
  const viewerId = useViewerId();
  const { email: sessionEmail } = useRoles();
  const { data: user } = useQuery({
    queryKey: ["auth-user-email"],
    queryFn: async () => {
      // Thrown, not answered with nobody: a failed refetch then keeps the
      // address already shown instead of blanking it.
      const { data, error } = await supabase.auth.getUser();
      if (error) throw error;
      return data.user ?? null;
    },
  });
  // The server's answer, which follows a confirmed email change; until it
  // arrives (or if it can't), the address held in this browser.
  const email = user?.email ?? sessionEmail ?? null;

  return (
    <AppLayout title="Profile">
      {/* Keyed by account, as the guard resolved it: if someone else signs in
          on this tab, the forms start again empty rather than keep (and save)
          the last person's details. */}
      <ProfilePass key={viewerId ?? "nobody"} email={email} />
    </AppLayout>
  );
}

/**
 * Student Pass + Quiet Ledger (Option B): one signature identity card at the
 * top (custom Bitmoji builder, name, phone, plus compact clickable study chips
 * for students), and one calm flat settings sheet underneath whose rows expand
 * inline — no rainbow button fatigue and no modal popups.
 */
function ProfilePass({ email }: { email: string | null }) {
  const avatar = useBitmojiAvatar(email);
  const { data, error: detailsError, refetch: refetchDetails } = useProfileDetails();
  const isStudent = useIsStudent();
  const { level } = useEnrolments();
  const studentId = useViewerId();
  const exam = useExamYear();
  const load = useQuestionLoad(isStudent ? studentId : null);
  const week = useWeekPoints();

  const [open, setOpen] = useState<PanelKey | null>(null);
  const [draft, setDraft] = useState<BitmojiConfig | null>(null);
  // Holds the newly-saved Bitmoji inline until the freshly signed Storage URL
  // arrives, so the pass avatar never flashes back to the previous image.
  const [pendingAvatar, setPendingAvatar] = useState<{
    src: string;
    previousUrl: string | null;
  } | null>(null);

  const close = useCallback(() => {
    setOpen(null);
    setDraft(null);
  }, []);

  const toggle = useCallback(
    (panel: PanelKey, scrollToRow = false) => {
      setOpen((prev) => {
        if (prev === panel) {
          if (panel === "avatar") setDraft(null);
          return null;
        }
        if (panel === "avatar") {
          setDraft(avatar.initialDraft());
        } else {
          setDraft(null);
        }
        if (scrollToRow) {
          requestAnimationFrame(() => {
            document
              .getElementById(`profile-row-${panel}`)
              ?.scrollIntoView({ behavior: "smooth", block: "nearest" });
          });
        }
        return panel;
      });
    },
    [avatar],
  );

  const name = data?.display_name?.trim();
  const phone = data?.phone?.trim();
  const year = level ? currentExamYear(exam.data, level) : null;
  const weeksToGo =
    year != null
      ? Math.max(0, Math.ceil((examMondayIn(year).getTime() - Date.now()) / (7 * 864e5)))
      : null;
  const picked = liveLoad(load.load);
  const caps = QUESTION_CAPS[picked];
  const minutes = minutesPerDay(picked, week.topicsPerWeek);
  const share = (minutes / minutesPerDay(HEAVIEST_LIVE_LOAD, week.topicsPerWeek)) * 100;

  const activePendingSrc =
    pendingAvatar && avatar.avatarUrl === pendingAvatar.previousUrl ? pendingAvatar.src : null;
  const liveAvatarSrc =
    open === "avatar" && draft ? bitmojiDataUrl(draft) : (activePendingSrc ?? avatar.avatarUrl);

  const onSaveAvatar = async () => {
    if (!draft) return;
    const savedSrc = bitmojiDataUrl(draft);
    const previousUrl = avatar.avatarUrl;
    const ok = await avatar.save(draft);
    if (ok) {
      setPendingAvatar({ src: savedSrc, previousUrl });
      close();
    }
  };

  const onRemoveAvatar = async () => {
    const ok = await avatar.remove();
    if (ok) {
      setPendingAvatar(null);
      close();
    }
  };

  return (
    <DoneContext.Provider value={close}>
      <div className="max-w-2xl space-y-5">
        {/* 1. Signature Identity Pass */}
        <section className="premium-card tint-primary p-5 sm:p-6">
          <div className="flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex min-w-0 items-center gap-4">
              <button
                type="button"
                onClick={() => toggle("avatar")}
                disabled={!avatar.ready || avatar.busy !== null}
                data-busy={avatar.busy !== null}
                aria-expanded={open === "avatar"}
                aria-label={avatar.avatarPath ? "Edit your avatar" : "Build your avatar"}
                className="profile-avatar tint-primary"
              >
                {liveAvatarSrc ? (
                  <img src={liveAvatarSrc} alt="" width={92} height={92} />
                ) : (
                  <span aria-hidden>{avatar.initials}</span>
                )}
                <span className="profile-avatar-badge" aria-hidden>
                  {avatar.busy ? <Loader2 className="animate-spin" /> : <Sparkles />}
                </span>
              </button>

              <div className="min-w-0">
                <h2 className="text-2xl leading-tight font-extrabold break-words sm:text-3xl">
                  {name || "Add your name"}
                </h2>
                <p className="text-muted-foreground mt-0.5 text-sm font-semibold">
                  {phone || "No phone number yet"}
                </p>
                <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1">
                  <button
                    type="button"
                    onClick={() => toggle("avatar")}
                    className={cn(
                      "inline-flex min-h-11 cursor-pointer items-center text-xs font-bold hover:underline sm:pointer-fine:min-h-0",
                      TINT_TEXT,
                    )}
                  >
                    {open === "avatar"
                      ? "Close builder"
                      : avatar.avatarPath
                        ? "Edit avatar"
                        : "Build avatar"}
                  </button>
                  <button
                    type="button"
                    onClick={() => toggle("name")}
                    className={cn(
                      "inline-flex min-h-11 cursor-pointer items-center text-xs font-bold hover:underline sm:pointer-fine:min-h-0",
                      TINT_TEXT,
                    )}
                  >
                    {open === "name" ? "Close details" : "Edit name & phone"}
                  </button>
                </div>
              </div>
            </div>

            {isStudent && (
              <div className="flex w-full items-stretch gap-2.5 border-t border-border pt-4 sm:w-auto sm:shrink-0 sm:border-0 sm:pt-0">
                <button
                  type="button"
                  onClick={() => toggle("exams", true)}
                  aria-expanded={open === "exams"}
                  className="profile-stat-pill surface-soft tint-amber flex min-h-11 flex-1 cursor-pointer items-center gap-2.5 px-3 py-2.5 text-left sm:flex-initial"
                >
                  <span className="profile-stat-dot numeral">{year != null ? weeksToGo : "?"}</span>
                  <span className="min-w-0">
                    <span className="font-display block text-xs leading-tight font-extrabold whitespace-nowrap">
                      {year != null ? `Summer ${year}` : "Exam year"}
                    </span>
                    <span className="text-muted-foreground block text-[11px] font-semibold whitespace-nowrap">
                      {year != null
                        ? weeksToGo === 1
                          ? "week to go"
                          : "weeks to go"
                        : "Pick summer"}
                    </span>
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() => toggle("questions", true)}
                  aria-expanded={open === "questions"}
                  className="profile-stat-pill surface-soft tint-accent flex min-h-11 flex-1 cursor-pointer items-center gap-2.5 px-3 py-2.5 text-left sm:flex-initial"
                >
                  <Ring
                    key={picked}
                    value={load.ready && !week.isLoading ? share : 0}
                    size={40}
                    stroke={5}
                    className="shrink-0"
                  >
                    <span className={cn("numeral text-xs", TINT_TEXT)}>
                      {load.ready && !week.isLoading ? minutes : "…"}
                    </span>
                  </Ring>
                  <span className="min-w-0">
                    <span className="font-display block text-xs leading-tight font-extrabold">
                      {LOAD_WORD[picked].name}
                    </span>
                    <span className="text-muted-foreground block text-[11px] font-semibold">
                      min / day
                    </span>
                  </span>
                </button>
              </div>
            )}
          </div>

          {detailsError && data === undefined && open !== "name" && (
            <div className="mt-4">
              <ErrorNote error={detailsError} onRetry={() => void refetchDetails()} />
            </div>
          )}

          {open === "avatar" && draft && (
            <div className="mt-5 border-t border-border pt-5">
              <BitmojiBuilder
                value={draft}
                onChange={setDraft}
                onSave={() => void onSaveAvatar()}
                onCancel={close}
                onRemove={() => void onRemoveAvatar()}
                hasSavedAvatar={!!avatar.avatarPath}
                busy={avatar.busy}
              />
            </div>
          )}

          {open === "name" && (
            <div className="mt-5 border-t border-border pt-5">
              <DetailsForm />
            </div>
          )}
        </section>

        {/* 2. Quiet Single Settings Ledger */}
        <section className="pop-card pop-card-flat tint-slate divide-y divide-border overflow-hidden">
          {isStudent && (
            <LedgerRow
              id="exams"
              icon={Calendar}
              tint="tint-amber"
              label="Exam summer"
              value={
                year != null ? (
                  `Summer ${year}`
                ) : exam.isLoading ? (
                  <Spinner className="items-start py-1" />
                ) : (
                  "Pick the summer you sit your exams"
                )
              }
              sub={
                year != null
                  ? weeksToGo === 1
                    ? "1 week to go"
                    : `${weeksToGo} weeks to go`
                  : undefined
              }
              open={open === "exams"}
              onToggle={() => toggle("exams")}
            >
              <ExamYearForm />
            </LedgerRow>
          )}

          {isStudent && (
            <LedgerRow
              id="questions"
              icon={Target}
              tint="tint-accent"
              label="Daily practice"
              value={
                load.ready && !week.isLoading ? (
                  <>
                    {minutes} minutes a day ·{" "}
                    <span className="whitespace-nowrap">
                      {LOAD_WORD[picked].emoji} {LOAD_WORD[picked].name}
                    </span>
                  </>
                ) : (
                  <Spinner className="items-start py-1" />
                )
              }
              sub={
                load.ready && !week.isLoading
                  ? `${caps.quiz} MCQs · ${caps.task} written questions per topic`
                  : undefined
              }
              open={open === "questions"}
              onToggle={() => toggle("questions")}
            >
              <QuestionLoadForm />
            </LedgerRow>
          )}

          <LedgerRow
            id="email"
            icon={Mail}
            tint="tint-primary"
            label="Sign-in email"
            value={<span className="break-all">{email ?? "…"}</span>}
            open={open === "email"}
            onToggle={() => toggle("email")}
          >
            <EmailForm currentEmail={email} />
          </LedgerRow>

          <LedgerRow
            id="password"
            icon={KeyRound}
            tint="tint-slate"
            label="Password"
            value={<span aria-label="Password set">••••••••••••</span>}
            open={open === "password"}
            onToggle={() => toggle("password")}
          >
            <PasswordForm currentEmail={email} />
          </LedgerRow>
        </section>
      </div>
    </DoneContext.Provider>
  );
}
