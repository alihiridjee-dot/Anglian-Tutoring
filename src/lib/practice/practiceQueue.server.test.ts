import { afterEach, beforeEach, expect, spyOn, test } from "bun:test";
import crypto from "node:crypto";
import {
  drainPracticeQueue,
  handlePracticeWorkerRequest,
  runPracticeJobNow,
  type ClaimedJob,
} from "./practiceQueue.server";
import type { GenerationContext } from "../homework/examGeneration";
import { FIGURE_EXAMPLES } from "../figures/figurePrompt";

const originalFetch = globalThis.fetch;
const envNames = [
  "SUPABASE_URL",
  "SUPABASE_SERVICE_ROLE_KEY",
  "ANTHROPIC_API_KEY",
  "PRACTICE_WORKER_SECRET",
] as const;
const previous = Object.fromEntries(envNames.map((name) => [name, process.env[name]]));
const restore: { mockRestore(): void }[] = [];
beforeEach(() => {
  process.env.SUPABASE_URL = "https://database.example";
  process.env.SUPABASE_SERVICE_ROLE_KEY = "sb_secret_test";
  process.env.ANTHROPIC_API_KEY = "test-key";
  // Failures are logged by design; keep the test output to the results.
  restore.push(spyOn(console, "error").mockImplementation(() => {}));
});
afterEach(() => {
  globalThis.fetch = originalFetch;
  for (const name of envNames) {
    if (previous[name] === undefined) delete process.env[name];
    else process.env[name] = previous[name];
  }
  restore.splice(0).forEach((spy) => spy.mockRestore());
});

const POINT = "point-1";
const SECRET = "s".repeat(40);
const job = (over: Partial<ClaimedJob> = {}): ClaimedJob => ({
  job_id: 11,
  claim_token: "token-11",
  spec_point_id: POINT,
  kind: "quiz",
  attempt: 1,
  ...over,
});
const context = (id: string): GenerationContext => ({
  point: {
    id,
    code: "1.1",
    title: "Cells",
    description: "Functions of cell structures.",
    topic_id: "topic-1",
    topic_title: "Cell biology",
    board: "aqa",
    subject: "biology",
    level: "gcse",
    specification_version: null,
    tier: null,
    assessment_context: null,
  },
  examples: [],
  guidance: [],
});

const words = ["one", "two", "three", "four", "five", "six", "seven", "eight"];
const assessment = {
  assessment_objectives: ["AO1"],
  mathematical_demand: false,
  practical_demand: false,
};
/** Questions as the model writes them, untrimmed. */
const mcqs = (count = 8) =>
  words.slice(0, count).map((w, i) => ({
    question: `  Which answer is right for question ${w}?  `,
    options: [
      ` First answer ${w} `,
      `Second answer ${w}`,
      `Third answer ${w}`,
      `Fourth answer ${w}`,
    ],
    // The writer's verdict on each option, given before its key.
    option_checks: [0, 1, 2, 3].map((k) => ({ correct: k === i % 4, why: "worked out" })),
    correct_index: i % 4,
    explanation: ` The first answer explains ${w}. `,
    ...assessment,
  }));
const tasks = (count = 5) =>
  words.slice(0, count).map((w) => ({
    prompt: `  Explain idea ${w}.  `,
    marks: 2,
    answer_type: "short",
    mark_scheme: ` Credit any clear point about ${w}. `,
    ...assessment,
    self_check: { working: "worked out", sound: true },
  }));
/** Each written question's key by its text, for the stand-in solver to agree with. */
const keys = new Map<string, number>();
const message = (questions: unknown[], stop_reason = "end_turn") => {
  for (const q of questions as { question?: string; correct_index?: number }[])
    if (typeof q?.question === "string" && typeof q.correct_index === "number")
      keys.set(q.question.trim(), q.correct_index);
  return Response.json({
    id: "msg_test",
    type: "message",
    role: "assistant",
    model: "claude-sonnet-5-5",
    stop_reason,
    stop_sequence: null,
    content: [{ type: "text", text: JSON.stringify({ questions }) }],
    usage: { input_tokens: 1000, output_tokens: 100 },
  });
};
/** The questions a blind solve was sent, as the solver sees them. */
const asked = (body: Record<string, unknown>) =>
  JSON.parse(
    /<questions>\n(.*)\n<\/questions>/.exec(
      (body.messages as { content: string }[])[0].content,
    )![1],
  ) as { n: number; question: string; options: Record<string, string> }[];
/** A solver's answer: `pick` chooses each question's letter. */
const solved = (body: Record<string, unknown>, pick: (question: string, n: number) => string) =>
  Response.json({
    id: "msg_check",
    type: "message",
    role: "assistant",
    model: body.model,
    stop_reason: "end_turn",
    stop_sequence: null,
    content: [
      {
        type: "text",
        text: JSON.stringify({
          answers: asked(body).map((q) => ({
            n: q.n,
            working: "worked out",
            answer: pick(q.question.trim(), q.n),
          })),
        }),
      },
    ],
    usage: { input_tokens: 500, output_tokens: 300 },
  });
/** The key the question was written with: a solver that agrees with every one. */
const itsKey = (question: string) => "ABCD"[keys.get(question)!];
const apiError = (status: number, type: string, text: string) =>
  Response.json({ type: "error", error: { type, message: text } }, { status });
const down = () => new Response("down", { status: 500 });

type Handler = (body: Record<string, unknown>) => Response | Promise<Response>;

/** The last stub's request headers by path. */
let headers: Record<string, Headers[]> = {};

/**
 * The database and the model behind fetch, routed by path: `rpc/<name>`,
 * `exam_generation_runs`, `/v1/messages`. A blind solve of a quiz's answers
 * is the same endpoint: it is routed as `answer-check`, and agrees with every
 * key unless a test says otherwise. Returns every request body by path; a
 * request nothing answers fails the test.
 */
function stub(routes: Record<string, Handler>) {
  const calls: Record<string, Record<string, unknown>[]> = {};
  const all: Record<string, Handler> = {
    "rpc/exam_generation_context": (body) => Response.json(context(body._spec_point_id as string)),
    exam_generation_runs: () => new Response(null, { status: 201 }),
    "rpc/fail_practice_job": () => Response.json("pending"),
    "answer-check": (body) => solved(body, itsKey),
    ...routes,
  };
  headers = {};
  globalThis.fetch = (async (input: RequestInfo | URL, init?: RequestInit) => {
    const request = input instanceof Request ? input : new Request(input, init);
    const body = (await request.json()) as Record<string, unknown>;
    const path = JSON.stringify(body.output_config ?? "").includes('"answers"')
      ? "answer-check"
      : new URL(request.url).pathname.replace(/^\/rest\/v1\//, "");
    (calls[path] ??= []).push(body);
    (headers[path] ??= []).push(request.headers);
    const answer = all[path];
    if (!answer) throw new Error(`Unexpected request to ${path}`);
    return answer(body);
  }) as unknown as typeof fetch;
  return calls;
}

const claims =
  (...jobs: ClaimedJob[]): Handler =>
  () =>
    Response.json(jobs);
const saved =
  (status: string, result_id: string | null): Handler =>
  () =>
    Response.json([{ status, result_id }]);

test("a claimed quiz is written, trimmed and saved under its claim, with its run", async () => {
  const calls = stub({
    "rpc/claim_practice_jobs": claims(job()),
    "/v1/messages": () => message(mcqs()),
    "rpc/complete_practice_job": saved("written", "set-1"),
  });
  expect(await drainPracticeQueue()).toEqual([
    { job_id: 11, spec_point_id: POINT, kind: "quiz", result: "written", result_id: "set-1" },
  ]);
  expect(calls["rpc/claim_practice_jobs"]).toEqual([
    { _limit: 3, _spec_point_id: null, _kind: null },
  ]);
  expect(JSON.stringify(calls["/v1/messages"][0].messages)).toContain("Write exactly 8 MCQs");
  // The call's own limit (200 s, inside the worker's 300 s), not the SDK's ten minutes.
  expect(headers["/v1/messages"][0].get("x-stainless-timeout")).toBe("200");
  const [run, check] = calls.exam_generation_runs;
  expect(run).toMatchObject({ outcome: "passed", source: "queue", job_id: 11, format: "mcq" });
  // One blind solve by the cheaper model confirmed every key, so there was no tie-break.
  expect(calls["answer-check"].map((c) => c.model)).toEqual(["claude-haiku-5-5"]);
  expect(check).toMatchObject({
    outcome: "passed",
    source: "queue",
    job_id: 11,
    format: "mcq_check",
    model: "claude-haiku-5-5",
  });
  expect(calls["rpc/complete_practice_job"]).toEqual([
    {
      _job_id: 11,
      _claim_token: "token-11",
      _run_id: run.id,
      _questions: mcqs().map((q) => ({
        question: q.question.trim(),
        options: q.options.map((o) => o.trim()),
        correct_index: q.correct_index,
        explanation: q.explanation.trim(),
        checked_run_id: check.id,
      })),
    },
  ]);
  expect(calls["rpc/fail_practice_job"]).toBeUndefined();
});

test("a claimed task is written with its five questions' marks and schemes", async () => {
  const calls = stub({
    "rpc/claim_practice_jobs": claims(job({ kind: "task" })),
    "/v1/messages": () => message(tasks()),
    "rpc/complete_practice_job": saved("written", "sheet-1"),
  });
  const [outcome] = await drainPracticeQueue();
  expect(outcome).toMatchObject({ kind: "task", result: "written", result_id: "sheet-1" });
  expect(JSON.stringify(calls["/v1/messages"][0].messages)).toContain("Write exactly 5 written");
  expect(calls["rpc/complete_practice_job"][0]._questions).toEqual(
    tasks().map((q) => ({
      prompt: q.prompt.trim(),
      marks: 2,
      answer_type: "short",
      mark_scheme: q.mark_scheme.trim(),
    })),
  );
});

test("content that appeared meanwhile is the database's call: already_existed", async () => {
  stub({
    "rpc/claim_practice_jobs": claims(job()),
    "/v1/messages": () => message(mcqs()),
    "rpc/complete_practice_job": saved("already_existed", "set-0"),
  });
  expect(await drainPracticeQueue()).toEqual([
    {
      job_id: 11,
      spec_point_id: POINT,
      kind: "quiz",
      result: "already_existed",
      result_id: "set-0",
    },
  ]);
});

test("a claim lost before saving is reported, not failed", async () => {
  const calls = stub({
    "rpc/claim_practice_jobs": claims(job()),
    "/v1/messages": () => message(mcqs()),
    "rpc/complete_practice_job": saved("lost_claim", null),
  });
  expect(await drainPracticeQueue()).toEqual([
    { job_id: 11, spec_point_id: POINT, kind: "quiz", result: "lost_claim" },
  ]);
  expect(calls["rpc/fail_practice_job"]).toBeUndefined();
});

test("questions that fail the checks: a failed run with the output, and a retry", async () => {
  const calls = stub({
    "rpc/claim_practice_jobs": claims(job()),
    "/v1/messages": () => message(mcqs(7)),
  });
  expect(await drainPracticeQueue()).toEqual([
    {
      job_id: 11,
      spec_point_id: POINT,
      kind: "quiz",
      result: "failed",
      failure: "retry",
      error: "AI returned the wrong number of questions",
      status_after: "pending",
    },
  ]);
  expect(calls.exam_generation_runs[0]).toMatchObject({
    outcome: "failed",
    error: "AI returned the wrong number of questions",
    raw_output: JSON.stringify({ questions: mcqs(7) }),
    job_id: 11,
  });
  expect(calls["rpc/fail_practice_job"]).toEqual([
    {
      _job_id: 11,
      _claim_token: "token-11",
      _error: "AI returned the wrong number of questions",
      _failure: "retry",
      _pause_minutes: 0,
      // Already recorded as failed; the database only closes a run still passed.
      _run_id: calls.exam_generation_runs[0].id,
    },
  ]);
  expect(calls["rpc/complete_practice_job"]).toBeUndefined();
});

test("out of credit pauses the queue for 30 minutes, with the API's words on record", async () => {
  const credit = "Your credit balance is too low to access the Anthropic API.";
  const calls = stub({
    "rpc/claim_practice_jobs": claims(job()),
    "/v1/messages": () => apiError(400, "invalid_request_error", credit),
    "rpc/fail_practice_job": () => Response.json("pending"),
  });
  const [outcome] = await drainPracticeQueue();
  expect(outcome).toMatchObject({
    result: "failed",
    failure: "outage",
    error: "Question generation failed; please try again",
  });
  expect(calls.exam_generation_runs[0]).toMatchObject({
    outcome: "failed",
    usage: null,
    // Refused, so not billed: the daily cap leaves it out.
    api_status: 400,
    job_id: 11,
  });
  const [failed] = calls["rpc/fail_practice_job"];
  expect(failed).toMatchObject({ _failure: "outage", _pause_minutes: 30 });
  expect(failed._error).toStartWith("Question generation failed; please try again: 400");
  expect(failed._error).toContain(credit);
});

test("a rate limit pauses the queue for 2 minutes, after one call", async () => {
  const calls = stub({
    "rpc/claim_practice_jobs": claims(job()),
    "/v1/messages": () => apiError(429, "rate_limit_error", "Number of requests has exceeded"),
  });
  const [outcome] = await drainPracticeQueue();
  expect(outcome).toMatchObject({
    result: "failed",
    failure: "outage",
    error: "AI rate limit — try again in a moment",
  });
  expect(calls["/v1/messages"]).toHaveLength(1);
  expect(calls["rpc/fail_practice_job"][0]).toMatchObject({
    _failure: "outage",
    _pause_minutes: 2,
  });
});

test("a declined request gives the job up, with the category in its last error", async () => {
  const calls = stub({
    "rpc/claim_practice_jobs": claims(job()),
    "/v1/messages": () =>
      Response.json({
        id: "msg_test",
        type: "message",
        role: "assistant",
        model: "claude-sonnet-5-5",
        stop_reason: "refusal",
        stop_sequence: null,
        stop_details: { type: "refusal", category: "bio", explanation: null },
        content: [],
        usage: { input_tokens: 1000, output_tokens: 5 },
      }),
    "rpc/fail_practice_job": () => Response.json("failed"),
  });
  expect(await drainPracticeQueue()).toEqual([
    {
      job_id: 11,
      spec_point_id: POINT,
      kind: "quiz",
      result: "failed",
      failure: "give_up",
      error: "AI declined to write this question set",
      status_after: "failed",
    },
  ]);
  expect(calls["rpc/fail_practice_job"][0]).toMatchObject({
    _failure: "give_up",
    _pause_minutes: 0,
    _error: "AI declined to write this question set: Refused (bio): ",
  });
  expect(calls["rpc/complete_practice_job"]).toBeUndefined();
});

test("a context that cannot be read is a retry, before anything is paid for", async () => {
  const calls = stub({
    "rpc/claim_practice_jobs": claims(job()),
    "rpc/exam_generation_context": down,
  });
  const [outcome] = await drainPracticeQueue();
  expect(outcome).toMatchObject({ result: "failed", failure: "retry", status_after: "pending" });
  expect(calls["/v1/messages"]).toBeUndefined();
  expect(calls.exam_generation_runs).toBeUndefined();
  expect(calls["rpc/fail_practice_job"][0]).toMatchObject({ _failure: "retry", _pause_minutes: 0 });
});

test("a save that fails is a retry", async () => {
  const calls = stub({
    "rpc/claim_practice_jobs": claims(job()),
    "/v1/messages": () => message(mcqs()),
    "rpc/complete_practice_job": () =>
      Response.json({ code: "P0001", message: "Question 3 needs four options" }, { status: 400 }),
  });
  const [outcome] = await drainPracticeQueue();
  expect(outcome).toMatchObject({ result: "failed", failure: "retry" });
  expect(calls["rpc/fail_practice_job"][0]._error).toBe(
    "Exam generation database request failed (400): Question 3 needs four options",
  );
  // The call passed its checks; the failed save is what the database closes the run with.
  expect(calls.exam_generation_runs[0]).toMatchObject({ outcome: "passed" });
  expect(calls["rpc/fail_practice_job"][0]._run_id).toBe(calls.exam_generation_runs[0].id);
});

test("a save whose answer was lost, then found by the database, is not a failure", async () => {
  // The save went through but its response never arrived; reporting the
  // failure finds the claim already released, so the job was written.
  stub({
    "rpc/claim_practice_jobs": claims(job()),
    "/v1/messages": () => message(mcqs()),
    "rpc/complete_practice_job": down,
    "rpc/fail_practice_job": () => Response.json("lost_claim"),
  });
  expect(await drainPracticeQueue()).toEqual([
    { job_id: 11, spec_point_id: POINT, kind: "quiz", result: "lost_claim" },
  ]);
});

test("a failure that cannot be recorded stays inside its job; the others finish", async () => {
  const calls = stub({
    "rpc/claim_practice_jobs": claims(
      job(),
      job({ job_id: 12, claim_token: "token-12", spec_point_id: "point-2" }),
    ),
    "rpc/exam_generation_context": (body) =>
      body._spec_point_id === POINT ? down() : Response.json(context("point-2")),
    "/v1/messages": () => message(mcqs()),
    "rpc/complete_practice_job": saved("written", "set-2"),
    "rpc/fail_practice_job": down,
  });
  expect(await drainPracticeQueue()).toEqual([
    {
      job_id: 11,
      spec_point_id: POINT,
      kind: "quiz",
      result: "failed",
      failure: "retry",
      error:
        "Exam generation database request failed (500); check framework migration and server credentials",
      status_after: "unknown",
    },
    { job_id: 12, spec_point_id: "point-2", kind: "quiz", result: "written", result_id: "set-2" },
  ]);
  expect(calls["rpc/fail_practice_job"]).toHaveLength(1);
  expect(console.error).toHaveBeenCalledWith(
    "[practice-queue] could not record that job 11 failed",
    expect.any(Error),
  );
});

test("the claim asks for 1 to 10 jobs, and only the point it is given", async () => {
  const calls = stub({ "rpc/claim_practice_jobs": claims() });
  expect(await drainPracticeQueue({ maxJobs: 50 })).toEqual([]);
  await drainPracticeQueue({ maxJobs: 0 });
  await drainPracticeQueue({ maxJobs: 2, only: { specPointId: POINT, kind: "task" } });
  expect(calls["rpc/claim_practice_jobs"]).toEqual([
    { _limit: 10, _spec_point_id: null, _kind: null },
    { _limit: 1, _spec_point_id: null, _kind: null },
    { _limit: 2, _spec_point_id: POINT, _kind: "task" },
  ]);
  expect(Object.keys(calls)).toEqual(["rpc/claim_practice_jobs"]);
});

const requested =
  (status: string, result_id: string | null = null): Handler =>
  () =>
    Response.json([{ job_id: 11, status, result_id }]);
const queue =
  (paused_until: string | null): Handler =>
  () =>
    Response.json({ paused_until, pause_reason: null });

test("run now: content the database already has is returned without a claim", async () => {
  const calls = stub({ "rpc/request_practice_job": requested("completed", "set-0") });
  expect(await runPracticeJobNow(POINT, "quiz")).toEqual({
    status: "completed",
    resultId: "set-0",
    created: false,
  });
  expect(calls["rpc/request_practice_job"]).toEqual([
    { _spec_point_id: POINT, _kind: "quiz", _rearm: true },
  ]);
  expect(calls["rpc/claim_practice_jobs"]).toBeUndefined();
});

test("run now: the job is claimed for this point alone, and written", async () => {
  const calls = stub({
    "rpc/request_practice_job": requested("pending"),
    "rpc/claim_practice_jobs": claims(job()),
    "/v1/messages": () => message(mcqs()),
    "rpc/complete_practice_job": saved("written", "set-1"),
  });
  expect(await runPracticeJobNow(POINT, "quiz")).toEqual({
    status: "completed",
    resultId: "set-1",
    created: true,
  });
  expect(calls["rpc/claim_practice_jobs"]).toEqual([
    { _limit: 1, _spec_point_id: POINT, _kind: "quiz" },
  ]);
});

test("run now: content saved meanwhile counts as found, not created", async () => {
  stub({
    "rpc/request_practice_job": requested("pending"),
    "rpc/claim_practice_jobs": claims(job()),
    "/v1/messages": () => message(mcqs()),
    "rpc/complete_practice_job": saved("already_existed", "set-0"),
  });
  expect(await runPracticeJobNow(POINT, "quiz")).toEqual({
    status: "completed",
    resultId: "set-0",
    created: false,
  });
});

test("run now: a failed job is the tutor's error", async () => {
  stub({
    "rpc/request_practice_job": requested("pending"),
    "rpc/claim_practice_jobs": claims(job()),
    "/v1/messages": () => apiError(429, "rate_limit_error", "Slow down"),
  });
  await expect(runPracticeJobNow(POINT, "quiz")).rejects.toThrow(
    "AI rate limit — try again in a moment",
  );
});

test("run now: not handed over — paused, busy or queued", async () => {
  const later = new Date(Date.now() + 60_000).toISOString();
  const earlier = new Date(Date.now() - 60_000).toISOString();
  const nothing = claims();
  stub({
    "rpc/request_practice_job": requested("pending"),
    "rpc/claim_practice_jobs": nothing,
    "rpc/practice_queue_status": queue(later),
  });
  expect(await runPracticeJobNow(POINT, "quiz")).toEqual({ status: "paused" });
  stub({
    "rpc/request_practice_job": requested("generating"),
    "rpc/claim_practice_jobs": nothing,
    "rpc/practice_queue_status": queue(null),
  });
  expect(await runPracticeJobNow(POINT, "quiz")).toEqual({ status: "busy" });
  stub({
    "rpc/request_practice_job": requested("pending"),
    "rpc/claim_practice_jobs": nothing,
    "rpc/practice_queue_status": queue(earlier),
  });
  expect(await runPracticeJobNow(POINT, "quiz")).toEqual({ status: "queued" });
  stub({
    "rpc/request_practice_job": requested("pending"),
    "rpc/claim_practice_jobs": claims(job()),
    "/v1/messages": () => message(mcqs()),
    "rpc/complete_practice_job": saved("lost_claim", null),
    "rpc/practice_queue_status": queue(null),
  });
  expect(await runPracticeJobNow(POINT, "quiz")).toEqual({ status: "busy" });
});

const post = (authorization?: string) =>
  new Request("https://site.example/api/practice-worker", {
    method: "POST",
    headers: authorization === undefined ? {} : { Authorization: authorization },
    body: "{}",
  });
/** Any request at all fails: the route must answer before it claims anything. */
function nothingAllowed() {
  globalThis.fetch = (async (input: RequestInfo | URL) => {
    throw new Error(`Unexpected request to ${String(input)}`);
  }) as unknown as typeof fetch;
}

test("the worker route answers only POST", async () => {
  process.env.PRACTICE_WORKER_SECRET = SECRET;
  nothingAllowed();
  for (const method of ["GET", "PUT", "DELETE", "OPTIONS"]) {
    const response = await handlePracticeWorkerRequest(
      new Request("https://site.example/api/practice-worker", { method }),
    );
    expect(response.status).toBe(405);
    expect(response.headers.get("allow")).toBe("POST");
    expect(await response.json()).toEqual({ error: "Method not allowed" });
  }
});

test("the worker route is closed without a proper secret", async () => {
  nothingAllowed();
  delete process.env.PRACTICE_WORKER_SECRET;
  expect((await handlePracticeWorkerRequest(post(`Bearer ${SECRET}`))).status).toBe(503);
  process.env.PRACTICE_WORKER_SECRET = "s".repeat(31);
  const short = await handlePracticeWorkerRequest(post(`Bearer ${"s".repeat(31)}`));
  expect(short.status).toBe(503);
  expect(await short.json()).toEqual({ error: "The practice worker is not configured" });
});

test("the worker route refuses a missing or wrong bearer secret", async () => {
  process.env.PRACTICE_WORKER_SECRET = SECRET;
  nothingAllowed();
  for (const header of [
    undefined,
    "",
    SECRET,
    `bearer ${SECRET}`,
    `Bearer ${"t".repeat(40)}`,
    `Bearer ${SECRET.slice(1)}`,
    `Bearer ${SECRET}s`,
  ]) {
    const response = await handlePracticeWorkerRequest(post(header));
    expect(response.status).toBe(401);
    expect(await response.json()).toEqual({ error: "Unauthorized" });
  }
});

test("the worker route compares in constant time, whatever the header's length", async () => {
  process.env.PRACTICE_WORKER_SECRET = SECRET;
  nothingAllowed();
  const compare = spyOn(crypto, "timingSafeEqual");
  restore.push(compare);
  expect((await handlePracticeWorkerRequest(post("Bearer x"))).status).toBe(401);
  expect(compare).toHaveBeenCalledTimes(1);
  const [given, expected] = compare.mock.calls[0] as unknown as [Buffer, Buffer];
  expect(given.length).toBe(32);
  expect(expected.length).toBe(32);
});

test("the worker route drains up to three jobs and answers JSON", async () => {
  process.env.PRACTICE_WORKER_SECRET = SECRET;
  const calls = stub({
    "rpc/claim_practice_jobs": claims(job()),
    "/v1/messages": () => message(mcqs()),
    "rpc/complete_practice_job": saved("written", "set-1"),
  });
  const response = await handlePracticeWorkerRequest(post(`Bearer ${SECRET}`));
  expect(response.status).toBe(200);
  expect(response.headers.get("content-type")).toContain("application/json");
  expect(await response.json()).toEqual({
    claimed: 1,
    outcomes: [
      { job_id: 11, spec_point_id: POINT, kind: "quiz", result: "written", result_id: "set-1" },
    ],
  });
  expect(calls["rpc/claim_practice_jobs"]).toEqual([
    { _limit: 3, _spec_point_id: null, _kind: null },
  ]);
});

test("the worker route answers JSON when even the claim fails", async () => {
  process.env.PRACTICE_WORKER_SECRET = SECRET;
  stub({ "rpc/claim_practice_jobs": down });
  const response = await handlePracticeWorkerRequest(post(`Bearer ${SECRET}`));
  expect(response.status).toBe(500);
  expect(response.headers.get("content-type")).toContain("application/json");
  expect((await response.json()).error).toContain("database request failed (500)");
});

// ── Figures ─────────────────────────────────────────────────────────────────

const velocity = {
  kind: "line-graph",
  x: { title: "time in s", min: 0, max: 20, step: 4 },
  y: { title: "velocity in m/s", min: 0, max: 12, step: 2 },
  series: [
    {
      name: "car",
      points: [
        [0, 0],
        [4, 8],
        [12, 8],
        [20, 0],
      ],
    },
  ],
};
const [, seriesExample] = FIGURE_EXAMPLES;
/** DeepSeek's answer, as its chat completions endpoint sends it. */
const drawing = (reply: unknown) =>
  Response.json({
    choices: [{ message: { content: JSON.stringify(reply) }, finish_reason: "stop" }],
    usage: { prompt_tokens: 7000, completion_tokens: 2000 },
  });

test("a graph is drawn by code and saved with its question; its brief stays on the server", async () => {
  const questions = mcqs();
  questions[2] = {
    ...questions[2],
    figure: JSON.stringify(velocity),
  } as (typeof questions)[number];
  const calls = stub({
    "rpc/claim_practice_jobs": claims(job()),
    "/v1/messages": () => message(questions),
    "rpc/complete_practice_job": saved("written", "set-1"),
  });
  const [outcome] = await drainPracticeQueue();
  expect(outcome).toMatchObject({ result: "written" });
  expect(JSON.stringify(calls["/v1/messages"][0])).toContain("FIGURES");
  const saved_ = calls["rpc/complete_practice_job"][0]._questions as Record<string, unknown>[];
  expect(saved_).toHaveLength(8);
  const { figure, figure_brief } = saved_[2] as {
    figure: { svg: string; alt: string };
    figure_brief: unknown;
  };
  expect(figure.svg).toStartWith('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 360 280"');
  expect(figure.alt).toContain("(4, 8)");
  expect(figure_brief).toEqual({ brief: velocity, drawn_by: "code" });
  expect(saved_[0]).not.toHaveProperty("figure");
  // Code drew it: nothing went to DeepSeek.
  expect(calls["/chat/completions"]).toBeUndefined();
});

test("a circuit is drawn by DeepSeek, and checked before it is saved", async () => {
  process.env.DEEPSEEK_API_KEY = "deepseek-test";
  restore.push(spyOn(console, "log").mockImplementation(() => {}));
  const questions = tasks();
  questions[1] = {
    ...questions[1],
    figure: JSON.stringify(seriesExample.request.brief),
  } as (typeof questions)[number];
  const calls = stub({
    "rpc/claim_practice_jobs": claims(job({ kind: "task" })),
    "/v1/messages": () => message(questions),
    "/chat/completions": () => drawing(seriesExample.reply),
    "rpc/complete_practice_job": saved("written", "sheet-1"),
  });
  try {
    await drainPracticeQueue();
  } finally {
    delete process.env.DEEPSEEK_API_KEY;
  }
  expect(calls["/chat/completions"]).toHaveLength(1);
  const saved_ = calls["rpc/complete_practice_job"][0]._questions as Record<string, unknown>[];
  expect(saved_).toHaveLength(5);
  expect(saved_[1]).toMatchObject({
    figure: { alt: seriesExample.reply.alt },
    figure_brief: { drawn_by: "deepseek" },
  });
});

/** Four graphs of one car, each a different shape: answer pictures A to D. */
const shapes = [8, 4, 12, 0].map((end) => ({
  ...velocity,
  series: [
    {
      name: "car",
      points: [
        [0, 0],
        [10, 6],
        [20, end],
      ],
    },
  ],
}));

test("a quiz question's answer pictures are each drawn and saved; their briefs stay on the server", async () => {
  const questions = mcqs();
  questions[1] = {
    ...questions[1],
    options: ["A", "B", "C", "D"],
    option_figures: JSON.stringify(shapes),
  } as (typeof questions)[number];
  const calls = stub({
    "rpc/claim_practice_jobs": claims(job()),
    "/v1/messages": () => message(questions),
    "rpc/complete_practice_job": saved("written", "set-1"),
  });
  const [outcome] = await drainPracticeQueue();
  expect(outcome).toMatchObject({ result: "written" });
  expect(JSON.stringify(calls["/v1/messages"][0])).toContain("ANSWER PICTURES");
  const saved_ = calls["rpc/complete_practice_job"][0]._questions as Record<string, unknown>[];
  expect(saved_).toHaveLength(8);
  const { option_figures, option_figure_briefs } = saved_[1] as {
    option_figures: { svg: string; alt: string }[];
    option_figure_briefs: unknown[];
  };
  expect(option_figures).toHaveLength(4);
  expect(option_figures[2].alt).toContain("(20, 12)");
  expect(option_figure_briefs[3]).toEqual({ brief: shapes[3], drawn_by: "code" });
  expect(saved_[0]).not.toHaveProperty("option_figures");
});

test("a question with an answer picture that won't read, or answers not lettered, is left out", async () => {
  const questions = mcqs();
  questions[1] = {
    ...questions[1],
    options: ["A", "B", "C", "D"],
    option_figures: JSON.stringify([...shapes.slice(0, 3), { ...shapes[3], kind: "photo" }]),
  } as (typeof questions)[number];
  questions[2] = {
    ...questions[2],
    option_figures: JSON.stringify(shapes),
  } as (typeof questions)[number];
  const calls = stub({
    "rpc/claim_practice_jobs": claims(job()),
    "/v1/messages": () => message(questions),
    "rpc/complete_practice_job": saved("written", "set-1"),
  });
  await drainPracticeQueue();
  const saved_ = calls["rpc/complete_practice_job"][0]._questions as Record<string, unknown>[];
  expect(saved_).toHaveLength(6);
  expect(saved_.some((q) => "option_figures" in q)).toBe(false);
});

test("a question whose figure can't be drawn is left out, not saved without it", async () => {
  process.env.DEEPSEEK_API_KEY = "deepseek-test";
  restore.push(spyOn(console, "warn").mockImplementation(() => {}));
  restore.push(spyOn(console, "log").mockImplementation(() => {}));
  const questions = tasks();
  questions[3] = {
    ...questions[3],
    figure: JSON.stringify(seriesExample.request.brief),
  } as (typeof questions)[number];
  // Both tries draw the lamp's wire straight through it: shorted, so refused.
  const broken = {
    ...seriesExample.reply,
    svg: seriesExample.reply.svg.replace(
      '<line class="qf-line" x1="300" y1="60" x2="300" y2="95"/>',
      '<line class="qf-line" x1="300" y1="60" x2="300" y2="170"/>',
    ),
  };
  const calls = stub({
    "rpc/claim_practice_jobs": claims(job({ kind: "task" })),
    "/v1/messages": () => message(questions),
    "/chat/completions": () => drawing(broken),
    "rpc/complete_practice_job": saved("written", "sheet-1"),
  });
  try {
    await drainPracticeQueue();
  } finally {
    delete process.env.DEEPSEEK_API_KEY;
  }
  expect(calls["/chat/completions"]).toHaveLength(2);
  const saved_ = calls["rpc/complete_practice_job"][0]._questions as { prompt: string }[];
  expect(saved_.map((q) => q.prompt)).toEqual(
    tasks()
      .filter((_, i) => i !== 3)
      .map((q) => q.prompt.trim()),
  );
});

/** A task whose questions at `broken` have a figure that won't read, so each is left out. */
const unreadable = (...broken: number[]) =>
  tasks().map((q, i) => (broken.includes(i) ? { ...q, figure: "{ not json" } : q));

test("a task left with fewer than four questions is a retry that closes its run, and nothing is saved", async () => {
  restore.push(spyOn(console, "warn").mockImplementation(() => {}));
  const calls = stub({
    "rpc/claim_practice_jobs": claims(job({ kind: "task" })),
    "/v1/messages": () => message(unreadable(1, 3)),
  });
  const [outcome] = await drainPracticeQueue();
  expect(outcome).toMatchObject({
    kind: "task",
    result: "failed",
    failure: "retry",
    error: "Only 3 of 5 questions passed their checks",
  });
  expect(calls["rpc/complete_practice_job"]).toBeUndefined();
  expect(calls["rpc/fail_practice_job"][0]).toMatchObject({
    _failure: "retry",
    _run_id: calls.exam_generation_runs[0].id,
  });
});

test("a task with one question left out still saves the other four", async () => {
  restore.push(spyOn(console, "warn").mockImplementation(() => {}));
  const calls = stub({
    "rpc/claim_practice_jobs": claims(job({ kind: "task" })),
    "/v1/messages": () => message(unreadable(2)),
    "rpc/complete_practice_job": saved("written", "sheet-1"),
  });
  const [outcome] = await drainPracticeQueue();
  expect(outcome).toMatchObject({ kind: "task", result: "written", result_id: "sheet-1" });
  const saved_ = calls["rpc/complete_practice_job"][0]._questions as { prompt: string }[];
  expect(saved_.map((q) => q.prompt)).toEqual(
    tasks()
      .filter((_, i) => i !== 2)
      .map((q) => q.prompt.trim()),
  );
  expect(calls["rpc/fail_practice_job"]).toBeUndefined();
});

test("a written question its writer found unsound, or slipped on, is left out", async () => {
  const warn = spyOn(console, "warn").mockImplementation(() => {});
  restore.push(warn);
  const set = (bad: Record<number, object>) => tasks().map((q, i) => ({ ...q, ...bad[i] }));
  const unsound = { self_check: { working: "No table fits these results.", sound: false } };
  const calls = stub({
    "rpc/claim_practice_jobs": claims(job({ kind: "task" })),
    "/v1/messages": () => message(set({ 1: unsound })),
    "rpc/complete_practice_job": saved("written", "sheet-1"),
  });
  const [outcome] = await drainPracticeQueue();
  expect(outcome).toMatchObject({ kind: "task", result: "written", result_id: "sheet-1" });
  const kept = calls["rpc/complete_practice_job"][0]._questions as Record<string, unknown>[];
  expect(kept.map((q) => q.prompt)).toEqual(
    tasks()
      .filter((_, i) => i !== 1)
      .map((q) => q.prompt.trim()),
  );
  // The writer's working is for the log and the run row, never the saved question.
  expect(kept.some((q) => "self_check" in q || "answerProblem" in q)).toBe(false);
  expect(warn.mock.calls.flat().join("\n")).toContain(
    "question 2 failed its writer's own check (No table fits these results.), so it is left out",
  );
});

test("a task with two questions that fail their checks is a retry, and nothing is saved", async () => {
  restore.push(spyOn(console, "warn").mockImplementation(() => {}));
  restore.push(spyOn(console, "error").mockImplementation(() => {}));
  const calls = stub({
    "rpc/claim_practice_jobs": claims(job({ kind: "task" })),
    "/v1/messages": () =>
      message(
        tasks().map((q, i) =>
          i === 0
            ? { ...q, self_check: { working: "Data clash.", sound: false } }
            : i === 3
              ? { ...q, mark_scheme: "- This question contains a typographical fault." }
              : q,
        ),
      ),
    "rpc/fail_practice_job": () => Response.json("queued"),
  });
  const [outcome] = await drainPracticeQueue();
  expect(outcome).toMatchObject({
    result: "failed",
    failure: "retry",
    error: "Only 3 of 5 questions passed their checks",
  });
  expect(calls["rpc/complete_practice_job"]).toBeUndefined();
});

// ── The answer check ──────────────────────────────────────────────────────

/** The question at `i` of a written set, keyed to `key` whatever its writer's verdicts say. */
const rekeyed = (i: number, key: number) =>
  mcqs().map((q, k) => (k === i ? { ...q, correct_index: key } : q));

test("the solver is shown each question as a student meets it, and never its key", async () => {
  const calls = stub({
    "rpc/claim_practice_jobs": claims(job()),
    "/v1/messages": () => message(mcqs()),
    "rpc/complete_practice_job": saved("written", "set-1"),
  });
  await drainPracticeQueue();
  const [check] = calls["answer-check"];
  expect(asked(check)[0]).toEqual({
    n: 1,
    question: mcqs()[0].question,
    options: Object.fromEntries(mcqs()[0].options.map((o, k) => ["ABCD"[k], o])),
  });
  const sent = JSON.stringify(check);
  for (const hidden of ["correct_index", "option_checks", "explanation", "explains one"])
    expect(sent).not.toContain(hidden);
  // The curriculum point, so the answer is judged at the level it is taught.
  expect(sent).toContain("Functions of cell structures.");
});

test("a question keyed against its writer's own verdicts is left out without a call for it", async () => {
  const calls = stub({
    "rpc/claim_practice_jobs": claims(job()),
    // Question three's verdicts say C; its key says A.
    "/v1/messages": () => message(rekeyed(2, 0)),
    "rpc/complete_practice_job": saved("written", "set-1"),
  });
  restore.push(spyOn(console, "warn").mockImplementation(() => {}));
  const [outcome] = await drainPracticeQueue();
  expect(outcome.result).toBe("written");
  expect(asked(calls["answer-check"][0]).map((q) => q.question.trim())).not.toContain(
    mcqs()[2].question.trim(),
  );
  const savedQuestions = calls["rpc/complete_practice_job"][0]._questions as { question: string }[];
  expect(savedQuestions).toHaveLength(7);
  expect(savedQuestions.map((q) => q.question)).not.toContain(mcqs()[2].question.trim());
});

test("a key the first solver disputes goes to the second alone: kept if it agrees, dropped if not", async () => {
  const calls = stub({
    "rpc/claim_practice_jobs": claims(job()),
    "/v1/messages": () => message(mcqs()),
    "answer-check": (body) =>
      body.model === "claude-haiku-5-5"
        ? // The cheaper solver gets questions two and five wrong (or they are).
          solved(body, (q, n) => (n === 2 ? "none" : n === 5 ? "D" : itsKey(q)))
        : // The tie-break: two was sound after all; five has two right answers.
          solved(body, (q, n) => (n === 1 ? itsKey(q) : "several")),
    "rpc/complete_practice_job": saved("written", "set-1"),
  });
  restore.push(spyOn(console, "warn").mockImplementation(() => {}));
  await drainPracticeQueue();
  const [first, second] = calls["answer-check"];
  expect([first.model, second.model]).toEqual(["claude-haiku-5-5", "claude-sonnet-5-5"]);
  expect(asked(first)).toHaveLength(8);
  expect(asked(second).map((q) => q.question.trim())).toEqual(
    [1, 4].map((i) => mcqs()[i].question.trim()),
  );
  const checks = calls.exam_generation_runs.filter((r) => r.format === "mcq_check");
  const savedQuestions = calls["rpc/complete_practice_job"][0]._questions as {
    question: string;
    checked_run_id: string;
  }[];
  expect(savedQuestions.map((q) => q.question)).toEqual(
    mcqs()
      .filter((_, i) => i !== 4)
      .map((q) => q.question.trim()),
  );
  // Each question names the run that gave its key: the tie-break's for question two.
  expect(savedQuestions.map((q) => q.checked_run_id)).toEqual(
    [0, 1, 2, 3, 5, 6, 7].map((i) => (i === 1 ? checks[1].id : checks[0].id) as string),
  );
  expect((checks[0].generated_questions as { checked: unknown[] }).checked[1]).toEqual({
    question: mcqs()[1].question,
    key: "B",
    answer: "none",
    agreed: false,
  });
});

test("the two questions that went live with a wrong key are both dropped", async () => {
  const sulfur = {
    ...mcqs()[0],
    question: "In which change is sulfur oxidised?",
    options: ["SO₃ → H₂SO₄", "H₂SO₄ → SO₂", "S → H₂S", "SO₂ → S"],
    // As a writer sure of itself would have it: the verdicts back the wrong key.
    option_checks: [0, 1, 2, 3].map((k) => ({ correct: k === 2, why: "sulfur gains hydrogen" })),
    correct_index: 2,
  };
  const osmosis = {
    ...mcqs()[1],
    question: "A potato cylinder went from 2.50 g to 2.15 g. What was the percentage change?",
    options: [
      "a decrease of 14.0%",
      "a decrease of 16.3%",
      "an increase of 14.0%",
      "a decrease of 0.35%",
    ],
    option_checks: [0, 1, 2, 3].map((k) => ({ correct: k === 1, why: "0.35 ÷ 2.15" })),
    correct_index: 1,
  };
  const truth: Record<string, string> = { [sulfur.question]: "none", [osmosis.question]: "A" };
  const calls = stub({
    "rpc/claim_practice_jobs": claims(job()),
    "/v1/messages": () => message([sulfur, osmosis, ...mcqs().slice(2)]),
    // Both solvers work the answers out, and neither lands on the key.
    "answer-check": (body) => solved(body, (q) => truth[q] ?? itsKey(q)),
    "rpc/complete_practice_job": saved("written", "set-1"),
  });
  restore.push(spyOn(console, "warn").mockImplementation(() => {}));
  await drainPracticeQueue();
  expect(calls["answer-check"]).toHaveLength(2);
  expect(
    (calls["rpc/complete_practice_job"][0]._questions as { question: string }[]).map(
      (q) => q.question,
    ),
  ).toEqual(
    mcqs()
      .slice(2)
      .map((q) => q.question.trim()),
  );
});

test("too few questions left is a retry that closes the writer's run, and nothing is saved", async () => {
  const calls = stub({
    "rpc/claim_practice_jobs": claims(job()),
    "/v1/messages": () => message(mcqs()),
    // Neither solver agrees with more than four keys.
    "answer-check": (body) => solved(body, (q) => (keys.get(q)! < 2 ? itsKey(q) : "none")),
  });
  restore.push(spyOn(console, "warn").mockImplementation(() => {}));
  const [outcome] = await drainPracticeQueue();
  expect(outcome).toMatchObject({
    result: "failed",
    failure: "retry",
    error: "Only 4 of 8 questions passed their checks",
  });
  expect(calls["rpc/complete_practice_job"]).toBeUndefined();
  expect(calls["rpc/fail_practice_job"][0]._run_id).toBe(calls.exam_generation_runs[0].id);
});

test("without the first solver the second solves the whole set", async () => {
  const calls = stub({
    "rpc/claim_practice_jobs": claims(job()),
    "/v1/messages": () => message(mcqs()),
    "answer-check": (body) =>
      body.model === "claude-haiku-5-5"
        ? apiError(529, "overloaded_error", "Overloaded")
        : solved(body, itsKey),
    "rpc/complete_practice_job": saved("written", "set-1"),
  });
  restore.push(spyOn(console, "warn").mockImplementation(() => {}));
  const [outcome] = await drainPracticeQueue();
  expect(outcome.result).toBe("written");
  expect(asked(calls["answer-check"][1])).toHaveLength(8);
  const checks = calls.exam_generation_runs.filter((r) => r.format === "mcq_check");
  expect(checks.map((r) => [r.model, r.outcome, r.api_status ?? null])).toEqual([
    ["claude-haiku-5-5", "failed", 529],
    ["claude-sonnet-5-5", "passed", null],
  ]);
  expect(calls["rpc/complete_practice_job"][0]._questions).toHaveLength(8);
});

test("with no solver there is no check, so nothing is saved: an outage pauses the queue", async () => {
  const calls = stub({
    "rpc/claim_practice_jobs": claims(job()),
    "/v1/messages": () => message(mcqs()),
    "answer-check": () => apiError(529, "overloaded_error", "Overloaded"),
  });
  restore.push(spyOn(console, "warn").mockImplementation(() => {}));
  const [outcome] = await drainPracticeQueue();
  expect(outcome).toMatchObject({ result: "failed", failure: "outage" });
  expect(calls["rpc/complete_practice_job"]).toBeUndefined();
  expect(calls["rpc/fail_practice_job"][0]).toMatchObject({
    _failure: "outage",
    _run_id: calls.exam_generation_runs[0].id,
  });
});

test("an answer the solver cuts short, or a check that can't be recorded, confirms nothing", async () => {
  const broken: Record<string, Handler>[] = [
    {
      "answer-check": (body: Record<string, unknown>) =>
        Response.json({
          id: "msg_check",
          type: "message",
          role: "assistant",
          model: body.model,
          stop_reason: "max_tokens",
          stop_sequence: null,
          content: [{ type: "text", text: '{"answers":[' }],
          usage: { input_tokens: 500, output_tokens: 16000 },
        }),
    },
    {
      // The writer's run is recorded; the checks' rows are refused.
      exam_generation_runs: (body: Record<string, unknown>) =>
        body.format === "mcq_check" ? down() : new Response(null, { status: 201 }),
    },
  ];
  for (const routes of broken) {
    const calls = stub({
      "rpc/claim_practice_jobs": claims(job()),
      "/v1/messages": () => message(mcqs()),
      ...routes,
    });
    restore.push(spyOn(console, "warn").mockImplementation(() => {}));
    const [outcome] = await drainPracticeQueue();
    expect(outcome).toMatchObject({ result: "failed", failure: "retry" });
    expect(calls["rpc/complete_practice_job"]).toBeUndefined();
  }
});

test("a task has no answer check", async () => {
  const calls = stub({
    "rpc/claim_practice_jobs": claims(job({ kind: "task" })),
    "/v1/messages": () => message(tasks()),
    "rpc/complete_practice_job": saved("written", "sheet-1"),
  });
  await drainPracticeQueue();
  expect(calls["answer-check"]).toBeUndefined();
});
