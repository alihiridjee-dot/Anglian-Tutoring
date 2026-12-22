import "@tanstack/react-start/server-only";
import crypto from "node:crypto";
import { drawFigure, type SavedFigure } from "../figures/drawFigure.server";
import type { KnownBrief } from "../figures/figure";
import { MIN_QUIZ_QUESTIONS, checkAnswers } from "../mcq/answerCheck.server";
import { HEAVIEST_LIVE_LOAD, QUESTION_CAPS } from "./questionLoad";
import {
  CALL_LIMITS,
  GenerationError,
  fetchGenerationContext,
  generateExamQuestions,
  libraryRequest,
  type FailureKind,
  type GenerateOptions,
} from "../homework/examGeneration.server";

// The practice queue is the one writer of the library's quizzes and tasks: each
// spec point has one shared quiz and one shared task, read by every student
// whose week reaches it. Saving a week queues the points that lack them (a
// database trigger), and pg_cron calls the worker route every minute while jobs
// are ready.
//
// The database decides everything that could happen twice. It hands a job to
// one claimant at a time, checks the library again before handing it out and
// again when saving, and caps the calls in flight and per day. This side claims,
// writes, and reports back how it went.

export type PracticeKind = "quiz" | "task";

/**
 * Questions in each point's shared quiz and task: the most any student can be
 * set. That is Normal's 8 and 5 while Enhanced is held back, as it was before
 * the levels, and a Reduced student is set the first 6 and 3 of them. Letting
 * Enhanced through makes it 10 and 7 (`HELD_QUESTION_LOADS`), which costs
 * about 20% more a call.
 */
export const QUESTIONS: Record<PracticeKind, number> = QUESTION_CAPS[HEAVIEST_LIVE_LOAD];

/** The shorter cuts of a kind's set, which its writer orders it for. */
export const setLengths = (kind: PracticeKind) => ({
  reduced: QUESTION_CAPS.reduced[kind],
  normal: QUESTION_CAPS.normal[kind],
});

/** The fewest questions a point's shared task is saved with. */
const MIN_TASK_QUESTIONS = 4;

/** A job this worker holds, from `claim_practice_jobs`. */
export interface ClaimedJob {
  job_id: number;
  claim_token: string;
  spec_point_id: string;
  kind: PracticeKind;
  attempt: number;
}

export type JobOutcome =
  | {
      job_id: number;
      spec_point_id: string;
      kind: PracticeKind;
      result: "written" | "already_existed";
      result_id: string;
    }
  | { job_id: number; spec_point_id: string; kind: PracticeKind; result: "lost_claim" }
  | {
      job_id: number;
      spec_point_id: string;
      kind: PracticeKind;
      result: "failed";
      failure: FailureKind;
      error: string;
      status_after: string;
    };

/**
 * Figures are drawn by this long after a job starts: the model call takes up
 * to 200 s, and the worker has 300 s.
 */
const FIGURES_BY_MS = 280_000;

/**
 * Each question's figure, drawn side by side: null for a question without
 * one, "dropped" for one whose figure couldn't be drawn and checked in time.
 * A dropped question isn't saved: its text says what the figure shows.
 */
async function drawFigures(
  job: ClaimedJob,
  subject: string,
  questions: {
    question: string;
    options?: string[];
    figure?: KnownBrief | null;
    figureProblem?: string;
  }[],
  deadline: number,
): Promise<(SavedFigure | null | "dropped")[]> {
  return Promise.all(
    questions.map(async (q, i) => {
      if (q.figureProblem) {
        console.warn(
          `[practice-queue] job ${job.job_id} question ${i + 1}: its figure ${q.figureProblem}, so it is left out`,
        );
        return "dropped" as const;
      }
      if (!q.figure) return null;
      const drawn = await drawFigure(
        { subject, question: q.question, options: q.options, brief: q.figure },
        deadline,
      );
      if ("ok" in drawn) return drawn.ok;
      console.warn(
        `[practice-queue] job ${job.job_id} question ${i + 1}: its ${q.figure.kind} wasn't drawn, so it is left out: ${drawn.failed}`,
      );
      return "dropped" as const;
    }),
  );
}

/** A drawn figure as the save takes it: the student's copy, and the server's. */
const figureFields = (f: SavedFigure | null) =>
  f ? { figure: f.figure, figure_brief: f.brief } : {};

/**
 * Each question's four answer pictures, drawn side by side: null for answers
 * in words, "dropped" when any of the four couldn't be drawn and checked, as
 * a question can't be asked with an answer missing.
 */
async function drawOptionFigures(
  job: ClaimedJob,
  subject: string,
  questions: { question: string; options: string[]; optionFigures?: KnownBrief[] | null }[],
  deadline: number,
): Promise<(SavedFigure[] | null | "dropped")[]> {
  return Promise.all(
    questions.map(async (q, i) => {
      if (!q.optionFigures) return null;
      const drawn = await Promise.all(
        q.optionFigures.map((brief) =>
          drawFigure({ subject, question: q.question, options: q.options, brief }, deadline),
        ),
      );
      const failed = drawn.findIndex((d) => !("ok" in d));
      if (failed < 0) return drawn.map((d) => (d as { ok: SavedFigure }).ok);
      console.warn(
        `[practice-queue] job ${job.job_id} question ${i + 1}: its answer picture ${"ABCD"[failed]} wasn't drawn, so it is left out: ${(drawn[failed] as { failed: string }).failed}`,
      );
      return "dropped" as const;
    }),
  );
}

/**
 * The model's questions for a job, each with its drawn figure, trimmed to
 * what the save stores.
 */
async function writeQuestions(
  job: ClaimedJob,
): Promise<{ payload: Record<string, unknown>[]; runId: string | null }> {
  const started = Date.now();
  const context = await fetchGenerationContext(job.spec_point_id);
  // Three run side by side within the worker's 300 s, and the database's lease
  // (360 s) outlasts them, so a job is never handed to a second worker while
  // the first could still save it.
  const options: GenerateOptions = {
    ...CALL_LIMITS,
    source: "queue",
    jobId: job.job_id,
    figures: true,
    lengths: setLengths(job.kind),
  };
  const deadline = started + FIGURES_BY_MS;
  if (job.kind === "quiz") {
    const { questions, runId } = await generateExamQuestions(
      context,
      QUESTIONS.quiz,
      "mcq",
      options,
    );
    // A check that fails closes the writer's run as failed, not its own.
    const unchecked = (error: unknown) => {
      if (!(error instanceof GenerationError)) throw error;
      const failed = new GenerationError(error.message, error.failure, error.pauseMinutes, runId);
      failed.cause = error.cause;
      throw failed;
    };
    // Each key is solved again, blind, while the figures are drawn.
    const [figures, answers, checks] = await Promise.all([
      drawFigures(job, context.point.subject, questions, deadline),
      drawOptionFigures(job, context.point.subject, questions, deadline),
      checkAnswers(context.point, questions, {
        source: "queue",
        jobId: job.job_id,
        deadline,
      }).catch(unchecked),
    ]);
    const payload = questions.flatMap((q, i) => {
      const [f, a, checkedBy] = [figures[i], answers[i], checks[i]];
      if (f === "dropped" || a === "dropped" || !checkedBy) return [];
      return [
        {
          question: q.question.trim(),
          options: q.options.map((o) => o.trim()),
          correct_index: q.correct_index,
          explanation: q.explanation.trim(),
          // The database refuses a generated question without it.
          checked_run_id: checkedBy,
          ...figureFields(f),
          ...(a
            ? {
                option_figures: a.map((d) => d.figure),
                option_figure_briefs: a.map((d) => d.brief),
              }
            : {}),
        },
      ];
    });
    // Too few left to be a quiz: the job tries again rather than save a stub.
    if (payload.length < MIN_QUIZ_QUESTIONS)
      throw new GenerationError(
        `Only ${payload.length} of ${QUESTIONS.quiz} questions passed their checks`,
        "retry",
        0,
        runId,
      );
    return { payload, runId };
  }
  const { questions, runId } = await generateExamQuestions(
    context,
    QUESTIONS.task,
    "written",
    options,
  );
  const figures = await drawFigures(
    job,
    context.point.subject,
    // A question that failed its writer's check isn't saved, so its figure isn't drawn.
    questions.map((q) => ({
      question: q.prompt,
      figure: q.answerProblem ? null : q.figure,
      figureProblem: q.answerProblem ? undefined : q.figureProblem,
    })),
    deadline,
  );
  const payload = questions.flatMap((q, i) => {
    if (q.answerProblem) {
      console.warn(
        `[practice-queue] job ${job.job_id} question ${i + 1} ${q.answerProblem}, so it is left out`,
      );
      return [];
    }
    const f = figures[i];
    if (f === "dropped") return [];
    return [
      {
        prompt: q.prompt.trim(),
        marks: q.marks,
        answer_type: q.answer_type,
        mark_scheme: q.mark_scheme.trim(),
        ...figureFields(f),
      },
    ];
  });
  // Too few left to be a task: the job tries again rather than save a stub.
  if (payload.length < MIN_TASK_QUESTIONS)
    throw new GenerationError(
      `Only ${payload.length} of ${QUESTIONS.task} questions passed their checks`,
      "retry",
      0,
      runId,
    );
  return { payload, runId };
}

/**
 * Write one claimed job and report back. Never throws: every claimed job ends
 * completed, failed, or, if even reporting the failure fails, back in the
 * queue when its lease runs out.
 */
async function runClaimedJob(job: ClaimedJob): Promise<JobOutcome> {
  const about = { job_id: job.job_id, spec_point_id: job.spec_point_id, kind: job.kind };
  // The call's run, so a save that fails can close it as failed.
  let runId: string | null = null;
  try {
    const written = await writeQuestions(job);
    const payload = written.payload;
    runId = written.runId;
    // Saves only while this claim still holds, and keeps whatever got there first.
    const [saved] = (await libraryRequest("rpc/complete_practice_job", {
      _job_id: job.job_id,
      _claim_token: job.claim_token,
      _questions: payload,
      _run_id: runId,
    })) as { status: string; result_id: string | null }[];
    if (saved?.status === "lost_claim") return { ...about, result: "lost_claim" };
    if ((saved?.status === "written" || saved?.status === "already_existed") && saved.result_id)
      return { ...about, result: saved.status, result_id: saved.result_id };
    throw new Error(`The practice queue gave no result for job ${job.job_id}`);
  } catch (error) {
    // A failed call records its own run; only a failed save leaves one open.
    return failJob(job, error, runId ?? (error instanceof GenerationError ? error.runId : null));
  }
}

/**
 * Tell the database a job failed, and how. A GenerationError carries its own
 * verdict: an outage pauses the queue rather than counting against the job.
 * Anything else, the context read or the save, is worth another try later.
 */
async function failJob(job: ClaimedJob, error: unknown, runId: string | null): Promise<JobOutcome> {
  const failure: FailureKind = error instanceof GenerationError ? error.failure : "retry";
  const pauseMinutes = error instanceof GenerationError ? error.pauseMinutes : 0;
  const message = error instanceof Error ? error.message : String(error);
  // The API's own words where it gave any ("credit balance is too low"): what
  // the queue's status needs to show, where the message is meant for a tutor.
  const cause = error instanceof Error && error.cause instanceof Error ? error.cause.message : null;
  console.error(`[practice-queue] job ${job.job_id} (${job.kind}) failed: ${message}`);
  let statusAfter = "unknown";
  try {
    const status = await libraryRequest("rpc/fail_practice_job", {
      _job_id: job.job_id,
      _claim_token: job.claim_token,
      _error: cause ? `${message}: ${cause}` : message,
      _failure: failure,
      _pause_minutes: pauseMinutes,
      // Marks the run failed only if it still reads passed (a save that raised).
      _run_id: runId,
    });
    // The claim had already gone: another worker holds the job, or this one's
    // save went through before its answer was lost. Either way, not a failure.
    if (status === "lost_claim")
      return {
        job_id: job.job_id,
        spec_point_id: job.spec_point_id,
        kind: job.kind,
        result: "lost_claim",
      };
    if (typeof status === "string") statusAfter = status;
  } catch (reportError) {
    // The claim stays until its lease runs out; then the job is ready again.
    console.error(`[practice-queue] could not record that job ${job.job_id} failed`, reportError);
  }
  return {
    job_id: job.job_id,
    spec_point_id: job.spec_point_id,
    kind: job.kind,
    result: "failed",
    failure,
    error: message,
    status_after: statusAfter,
  };
}

/**
 * Claim up to `maxJobs` ready jobs (3 unless asked, 10 at most) and write them
 * side by side. The database may hand out fewer or none: the queue is paused,
 * at its in-flight or daily limit, or has nothing ready. `only` narrows the
 * claim to one point's job.
 */
export async function drainPracticeQueue(opts?: {
  maxJobs?: number;
  only?: { specPointId: string; kind: PracticeKind };
}): Promise<JobOutcome[]> {
  const limit = Math.min(10, Math.max(1, Math.floor(opts?.maxJobs ?? 3)));
  const jobs = (await libraryRequest("rpc/claim_practice_jobs", {
    _limit: limit,
    _spec_point_id: opts?.only?.specPointId ?? null,
    _kind: opts?.only?.kind ?? null,
  })) as ClaimedJob[];
  // runClaimedJob never throws; allSettled keeps one job's surprise from
  // costing the others their results anyway.
  const settled = await Promise.allSettled(jobs.map(runClaimedJob));
  return settled.map((result, i): JobOutcome => {
    if (result.status === "fulfilled") return result.value;
    console.error(`[practice-queue] job ${jobs[i].job_id} stopped unreported`, result.reason);
    return {
      job_id: jobs[i].job_id,
      spec_point_id: jobs[i].spec_point_id,
      kind: jobs[i].kind,
      result: "failed",
      failure: "retry",
      error: "The worker stopped before reporting this job",
      status_after: "unknown",
    };
  });
}

/**
 * A tutor's "generate" for one point: that point's job, run in this request
 * when the queue will hand it over. The same claim as the worker's, so it
 * never pays for content that exists or a job already being written.
 */
export async function runPracticeJobNow(
  specPointId: string,
  kind: PracticeKind,
): Promise<
  | { status: "completed"; resultId: string; created: boolean }
  | { status: "queued" | "busy" | "paused" }
> {
  const [job] = (await libraryRequest("rpc/request_practice_job", {
    _spec_point_id: specPointId,
    _kind: kind,
    _rearm: true,
  })) as { job_id: number; status: string; result_id: string | null }[];
  if (job?.status === "completed" && job.result_id)
    return { status: "completed", resultId: job.result_id, created: false };

  const [outcome] = await drainPracticeQueue({ maxJobs: 1, only: { specPointId, kind } });
  if (outcome?.result === "written")
    return { status: "completed", resultId: outcome.result_id, created: true };
  if (outcome?.result === "already_existed")
    return { status: "completed", resultId: outcome.result_id, created: false };
  if (outcome?.result === "failed") throw new Error(outcome.error);

  // Not run here. The worker will write it when it can.
  const queue = (await libraryRequest("rpc/practice_queue_status", {})) as {
    paused_until: string | null;
  } | null;
  if (queue?.paused_until && Date.parse(queue.paused_until) > Date.now())
    return { status: "paused" };
  // A lost claim means another worker took the job over.
  if (outcome?.result === "lost_claim" || job?.status === "generating") return { status: "busy" };
  return { status: "queued" };
}

/** The shortest worker secret accepted; anything shorter counts as unset. */
export const MIN_SECRET_LENGTH = 32;

/**
 * Compares digests of the two, so the time taken says nothing about how much
 * of the header matched, nor how long the secret is.
 */
export function sameSecret(given: string, expected: string): boolean {
  const digest = (value: string) => crypto.createHash("sha256").update(value).digest();
  return crypto.timingSafeEqual(digest(given), digest(expected));
}

/**
 * `POST /api/practice-worker`, which pg_cron calls every minute while jobs are
 * ready, with `Authorization: Bearer <PRACTICE_WORKER_SECRET>`. Always answers
 * JSON, failures included: anything thrown here would become the site's HTML
 * error page.
 */
export async function handlePracticeWorkerRequest(request: Request): Promise<Response> {
  if (request.method !== "POST")
    return Response.json(
      { error: "Method not allowed" },
      { status: 405, headers: { Allow: "POST" } },
    );
  // Trimmed like the header it is compared with (and like Vault's copy).
  const secret = process.env.PRACTICE_WORKER_SECRET?.trim();
  // Fails closed: without a proper secret, nobody can start paid generations.
  if (!secret || secret.length < MIN_SECRET_LENGTH)
    return Response.json({ error: "The practice worker is not configured" }, { status: 503 });
  if (!sameSecret(request.headers.get("authorization") ?? "", `Bearer ${secret}`))
    return Response.json({ error: "Unauthorized" }, { status: 401 });
  try {
    const outcomes = await drainPracticeQueue({ maxJobs: 3 });
    return Response.json({ claimed: outcomes.length, outcomes });
  } catch (error) {
    console.error("[practice-worker] could not claim jobs", error);
    const message = error instanceof Error ? error.message : "The practice worker failed";
    return Response.json({ error: message }, { status: 500 });
  }
}
