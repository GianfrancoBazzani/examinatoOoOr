import "server-only";
import { and, asc, count, eq, sql } from "drizzle-orm";
import { isUuid, type AnswerInput, type StateBody } from "@/lib/attempt-api";
import { db, type Tx } from "@/lib/db/client";
import { attempt, exam, examVersion } from "@/lib/db/schema";
import type { ExamDocument, QuestionIndex } from "@/lib/exam/schema";
import { hasPassed, scoreAttempt } from "@/lib/exam/score";
import { toPublicQuestion, type PublicQuestion } from "@/lib/exam/types";

// The attempts of a student (spec 14): the start, the runner data, the save,
// and the finish. One clock: the database gives each time of the time rules
// with now() (spec 10.3). The server accepts a save and a submit until 10
// seconds after the deadline (spec 14.7). All times of the results are ISO
// text. The answer key never leaves this file: the runner gets each question
// with toPublicQuestion.

type DbClient = typeof db | Tx;

/** now() of the database as a Date: the decoder of a timestamptz column (Drizzle gives text for `sql`). */
function nowField() {
  return sql`now()`.mapWith(attempt.startedAt);
}

/** True for an attempt that is "Time ended" (spec 14.1): more than 10 seconds after its deadline. */
function timeEnded() {
  return sql<boolean>`(${attempt.deadlineAt} is not null and now() > ${attempt.deadlineAt} + interval '10 seconds')`;
}

async function nowIn(client: DbClient): Promise<string> {
  const result = await client.execute<{ now: string }>(sql`select now() as now`);
  // The driver gives the text of Postgres, for example "2026-11-27 10:00:00.123456+00".
  return new Date(result.rows[0].now).toISOString();
}

/** The time of the database, as ISO text. */
export function dbNow(): Promise<string> {
  return nowIn(db);
}

type FinishResult =
  | { kind: "finished_now" | "already_finished"; slug: string; serverTime: string }
  | { kind: "invalid" | "not_found"; serverTime: string };

/** True if the answer fits the question index: the rules of a save (spec 14.5, conditions 4 and 5). */
function answerFits(index: QuestionIndex, answer: AnswerInput): boolean {
  // Object.hasOwn: `question_index` comes from jsonb as a normal object, and
  // "constructor" is a legal question id.
  if (typeof answer.questionId !== "string" || !Object.hasOwn(index, answer.questionId)) return false;
  const entry = index[answer.questionId];
  if (!Array.isArray(answer.optionIds)) return false;
  if (!answer.optionIds.every((id) => typeof id === "string" && entry.options.includes(id))) return false;
  return entry.type === "multiple_choice" || answer.optionIds.length <= 1;
}

/**
 * The finish of an attempt (spec 14.8), in the transaction of the caller. It
 * never opens a transaction: a transaction must not wait for a second
 * connection of the small pool (spec 10.3). `userId` null: any owner (the
 * maintenance job). `answers` null: no answers of a request.
 */
async function finishInTx(
  tx: Tx,
  attemptId: string,
  userId: string | null,
  answers: AnswerInput[] | null,
): Promise<FinishResult> {
  // 1. The attempt with a lock. A save at the same moment waits, then finds a finished attempt.
  const [row] = await tx
    .select({
      status: attempt.status,
      examVersionId: attempt.examVersionId,
      answers: attempt.answers,
      flags: attempt.flags,
      slug: exam.slug,
      now: nowField(),
      onTime: sql<boolean>`(${attempt.deadlineAt} is null or now() <= ${attempt.deadlineAt})`,
      inTolerance: sql<boolean>`(${attempt.deadlineAt} is null or now() <= ${attempt.deadlineAt} + interval '10 seconds')`,
    })
    .from(attempt)
    .innerJoin(exam, eq(exam.id, attempt.examId))
    .where(
      userId === null
        ? eq(attempt.id, attemptId)
        : and(eq(attempt.id, attemptId), eq(attempt.userId, userId)),
    )
    .for("update", { of: attempt });
  if (!row) return { kind: "not_found", serverTime: await nowIn(tx) };
  const serverTime = row.now.toISOString();
  if (row.status !== "in_progress") return { kind: "already_finished", slug: row.slug, serverTime };

  // 2. The row of the table of spec 14.8. The time of the request is now() of this transaction.
  const status = row.onTime ? "submitted" : "timed_out";
  const endTime = row.onTime ? sql`now()` : sql`${attempt.deadlineAt}`;

  // 3. The version of the attempt.
  const [version] = await tx
    .select({
      questionIndex: examVersion.questionIndex,
      document: examVersion.document,
      passMarkPercent: examVersion.passMarkPercent,
    })
    .from(examVersion)
    .where(eq(examVersion.id, row.examVersionId));

  // 4. The answers of the request, only until the deadline plus 10 seconds.
  const stored: Record<string, string[]> = { ...row.answers };
  let flags = [...row.flags];
  if (answers !== null && row.inTolerance) {
    if (!answers.every((answer) => answerFits(version.questionIndex, answer))) {
      return { kind: "invalid", serverTime };
    }
    for (const answer of answers) {
      stored[answer.questionId] = answer.optionIds;
      flags = flags.filter((id) => id !== answer.questionId);
      if (answer.flagged === true) flags.push(answer.questionId);
    }
  }

  // 5. The score (spec 15.1) and the duration in whole seconds.
  const score = scoreAttempt(version.document, stored);

  // 6. The state, the end time, the duration, and the result columns.
  await tx
    .update(attempt)
    .set({
      status,
      answers: stored,
      flags,
      finishedAt: endTime,
      durationSeconds: sql`floor(extract(epoch from (${endTime} - ${attempt.startedAt})))::integer`,
      scorePoints: score.scorePoints,
      maxPoints: score.maxPoints,
      correctCount: score.correctCount,
      answeredCount: score.answeredCount,
      passed: hasPassed(score.scorePoints, score.maxPoints, version.passMarkPercent),
    })
    .where(and(eq(attempt.id, attemptId), eq(attempt.status, "in_progress")));
  return { kind: "finished_now", slug: row.slug, serverTime };
}

// ---------------------------------------------------------------------------
// Start

type StartResult =
  | { ok: true; attemptId: string }
  | { ok: false; reason: "not_found" | "closed" | "no_attempts_left" };

const START_CONSTRAINTS = new Set(["attempt_one_in_progress", "attempt_user_exam_number_unique"]);

/**
 * True if the error is a unique violation of Postgres on the attempt in
 * progress or on the number of the attempt: a second request made the
 * attempt at the same moment. Drizzle puts the error of the driver in `cause`.
 */
function isStartConflict(error: unknown): boolean {
  for (let current = error, depth = 0; current && typeof current === "object" && depth < 3; depth++) {
    const { code, constraint } = current as { code?: unknown; constraint?: unknown };
    if (code === "23505") return typeof constraint === "string" && START_CONSTRAINTS.has(constraint);
    current = (current as { cause?: unknown }).cause;
  }
  return false;
}

/** The attempt in progress of the student for the exam, or null. */
async function inProgressOf(tx: Tx, userId: string, examId: string) {
  const [row] = await tx
    .select({ id: attempt.id, timeEnded: timeEnded() })
    .from(attempt)
    .where(
      and(eq(attempt.userId, userId), eq(attempt.examId, examId), eq(attempt.status, "in_progress")),
    );
  return row ?? null;
}

async function startInTx(tx: Tx, userId: string, slug: string): Promise<StartResult> {
  // 1. The exam and its current version. The share lock keeps the status and
  // the current version until the end of the transaction.
  const [found] = await tx
    .select({
      examId: exam.id,
      status: exam.status,
      versionId: examVersion.id,
      maxAttempts: examVersion.maxAttempts,
      timeLimitSeconds: examVersion.timeLimitSeconds,
    })
    .from(exam)
    .innerJoin(
      examVersion,
      and(eq(examVersion.examId, exam.id), eq(examVersion.version, exam.currentVersion)),
    )
    .where(eq(exam.slug, slug))
    .for("share", { of: exam });
  if (!found || found.status === "draft") return { ok: false, reason: "not_found" };

  // 2. An attempt in progress opens again. An attempt that is "Time ended" finishes first.
  const current = await inProgressOf(tx, userId, found.examId);
  if (current) {
    if (!current.timeEnded) return { ok: true, attemptId: current.id };
    await finishInTx(tx, current.id, userId, null);
  }

  // 3. Only a published exam starts an attempt.
  if (found.status !== "published") return { ok: false, reason: "closed" };

  // 4. The limit of the current version. An attempt in each state counts.
  const [{ used }] = await tx
    .select({ used: count() })
    .from(attempt)
    .where(and(eq(attempt.userId, userId), eq(attempt.examId, found.examId)));
  if (found.maxAttempts !== null && used >= found.maxAttempts) {
    // A second request can make the attempt between step 2 and this step.
    const made = await inProgressOf(tx, userId, found.examId);
    return made ? { ok: true, attemptId: made.id } : { ok: false, reason: "no_attempts_left" };
  }

  // 5. The new attempt, with the clock of the database.
  const [created] = await tx
    .insert(attempt)
    .values({
      userId,
      examId: found.examId,
      examVersionId: found.versionId,
      attemptNumber: used + 1,
      startedAt: sql`now()`,
      deadlineAt:
        found.timeLimitSeconds === null
          ? null
          : sql`now() + ${found.timeLimitSeconds}::integer * interval '1 second'`,
    })
    .returning({ id: attempt.id });
  return { ok: true, attemptId: created.id };
}

/**
 * Starts an attempt (spec 14.2), or gives the attempt in progress. Two
 * requests at the same moment get one attempt: the unique index refuses the
 * second insert, and the second request reads the attempt of the first.
 */
export async function startAttempt(userId: string, slug: string): Promise<StartResult> {
  for (let round = 1; ; round++) {
    try {
      return await db.transaction((tx) => startInTx(tx, userId, slug));
    } catch (error) {
      if (!isStartConflict(error)) throw error;
      const [made] = await db
        .select({ id: attempt.id })
        .from(attempt)
        .innerJoin(exam, eq(exam.id, attempt.examId))
        .where(
          and(eq(exam.slug, slug), eq(attempt.userId, userId), eq(attempt.status, "in_progress")),
        );
      if (made) return { ok: true, attemptId: made.id };
      // No attempt in progress: the other attempt finished already. Run the start one more time.
      if (round >= 2) throw error;
    }
  }
}

// ---------------------------------------------------------------------------
// Runner

export type RunnerData = {
  attemptId: string;
  slug: string;
  title: string;
  language: string;
  timeLimitSeconds: number | null;
  deadlineAt: string | null;
  questions: PublicQuestion[];
  answers: Record<string, string[]>;
  flags: string[];
  /** "Time ended" (spec 14.1), with now() of the database: the runner starts in the last state of its dialog. */
  timeEnded: boolean;
};

/**
 * The data of the runner page (spec 14.3): the questions with no answer key.
 * An attempt that is "Time ended" also gives `runner`: the runner shows its
 * dialog. A page read never finishes an attempt.
 */
export async function getRunnerData(
  userId: string,
  slug: string,
  attemptId: string,
): Promise<{ kind: "runner"; data: RunnerData } | { kind: "finished" } | { kind: "not_found" }> {
  if (!isUuid(attemptId)) return { kind: "not_found" };
  const [row] = await db
    .select({
      status: attempt.status,
      title: examVersion.title,
      language: examVersion.language,
      timeLimitSeconds: examVersion.timeLimitSeconds,
      deadlineAt: attempt.deadlineAt,
      answers: attempt.answers,
      flags: attempt.flags,
      timeEnded: timeEnded(),
      // The full document one time, and only for an attempt in progress (spec 7.6).
      document: sql<ExamDocument | null>`case when ${attempt.status} = 'in_progress' then ${examVersion.document} end`,
    })
    .from(attempt)
    .innerJoin(exam, eq(exam.id, attempt.examId))
    .innerJoin(examVersion, eq(examVersion.id, attempt.examVersionId))
    .where(and(eq(attempt.id, attemptId), eq(attempt.userId, userId), eq(exam.slug, slug)));
  if (!row) return { kind: "not_found" };
  if (row.status !== "in_progress" || row.document === null) return { kind: "finished" };
  return {
    kind: "runner",
    data: {
      attemptId,
      slug,
      title: row.title,
      language: row.language,
      timeLimitSeconds: row.timeLimitSeconds,
      deadlineAt: row.deadlineAt?.toISOString() ?? null,
      questions: row.document.questions.map(toPublicQuestion),
      answers: row.answers,
      flags: row.flags,
      timeEnded: row.timeEnded,
    },
  };
}

/** The state for the runner (spec 14.4). It reads no version and never writes. */
export async function getAttemptState(
  userId: string,
  attemptId: string,
): Promise<
  | ({ kind: "in_progress" } & StateBody)
  | { kind: "finished"; slug: string; serverTime: string }
  | { kind: "not_found"; serverTime: string }
> {
  if (!isUuid(attemptId)) return { kind: "not_found", serverTime: await dbNow() };
  const [row] = await db
    .select({
      status: attempt.status,
      deadlineAt: attempt.deadlineAt,
      answers: attempt.answers,
      flags: attempt.flags,
      slug: exam.slug,
      now: nowField(),
    })
    .from(attempt)
    .innerJoin(exam, eq(exam.id, attempt.examId))
    .where(and(eq(attempt.id, attemptId), eq(attempt.userId, userId)));
  if (!row) return { kind: "not_found", serverTime: await dbNow() };
  const serverTime = row.now.toISOString();
  if (row.status !== "in_progress") return { kind: "finished", slug: row.slug, serverTime };
  return {
    kind: "in_progress",
    deadlineAt: row.deadlineAt?.toISOString() ?? null,
    answers: row.answers,
    flags: row.flags,
    serverTime,
  };
}

// ---------------------------------------------------------------------------
// Save and finish

/**
 * Saves the answer and the flag of one question (spec 14.5): the one
 * statement of spec 10.4. It does not read the document. If the statement
 * changes no row, a second query finds the reason.
 */
export async function saveAnswer(
  userId: string,
  attemptId: string,
  input: AnswerInput,
): Promise<
  | { kind: "saved" | "invalid" | "not_found"; serverTime: string }
  | { kind: "finished"; slug: string; serverTime: string }
> {
  if (!isUuid(attemptId)) return { kind: "not_found", serverTime: await dbNow() };
  // A value that is not an array of texts is not an answer. (A jsonb text
  // would pass the `<@` check: an array contains a scalar of its own.)
  if (
    typeof input.questionId !== "string" ||
    !Array.isArray(input.optionIds) ||
    !input.optionIds.every((id) => typeof id === "string") ||
    typeof input.flagged !== "boolean"
  ) {
    return { kind: "invalid", serverTime: await dbNow() };
  }

  const questionId = input.questionId;
  const optionIds = JSON.stringify(input.optionIds);
  const saved = await db.execute<{ now: string }>(sql`
    update attempt a
    set answers = a.answers || jsonb_build_object(${questionId}::text, ${optionIds}::jsonb),
        flags = case when ${input.flagged}::boolean then (a.flags - ${questionId}::text) || to_jsonb(${questionId}::text)
                     else a.flags - ${questionId}::text end
    from exam_version v
    where a.id = ${attemptId} and a.user_id = ${userId}
      and a.status = 'in_progress'
      and (a.deadline_at is null or now() <= a.deadline_at + interval '10 seconds')
      and v.id = a.exam_version_id
      and v.question_index ? ${questionId}::text
      and ${optionIds}::jsonb <@ (v.question_index -> ${questionId}::text -> 'options')
      and (v.question_index -> ${questionId}::text ->> 'type' = 'multiple_choice'
           or jsonb_array_length(${optionIds}::jsonb) <= 1)
    returning a.id, now() as now`);
  if (saved.rows.length > 0) {
    // The driver gives the text of Postgres for a timestamptz of a raw query.
    return { kind: "saved", serverTime: new Date(saved.rows[0].now).toISOString() };
  }

  const [row] = await db
    .select({ status: attempt.status, slug: exam.slug, timeEnded: timeEnded(), now: nowField() })
    .from(attempt)
    .innerJoin(exam, eq(exam.id, attempt.examId))
    .where(and(eq(attempt.id, attemptId), eq(attempt.userId, userId)));
  if (!row) return { kind: "not_found", serverTime: await dbNow() };
  const serverTime = row.now.toISOString();
  if (row.status !== "in_progress") return { kind: "finished", slug: row.slug, serverTime };
  if (row.timeEnded) {
    // Too late: the attempt finishes with its saved answers (spec 14.8, row 3).
    const finished = await db.transaction((tx) => finishInTx(tx, attemptId, userId, null));
    if (finished.kind === "finished_now" || finished.kind === "already_finished") {
      return { kind: "finished", slug: finished.slug, serverTime: finished.serverTime };
    }
    return { kind: "not_found", serverTime: finished.serverTime };
  }
  return { kind: "invalid", serverTime };
}

/**
 * Finishes the attempt with the answers of the submit request (spec 14.8).
 * A finished attempt does not change (`already_finished`).
 */
export async function finishAttempt(
  userId: string,
  attemptId: string,
  answers: AnswerInput[],
): Promise<
  | { kind: "finished_now" | "already_finished"; slug: string; serverTime: string }
  | { kind: "invalid" | "not_found"; serverTime: string }
> {
  if (!isUuid(attemptId)) return { kind: "not_found", serverTime: await dbNow() };
  return db.transaction((tx) => finishInTx(tx, attemptId, userId, answers));
}

const MAINTENANCE_BATCH = 200;

/**
 * Finishes the attempts that are "Time ended" (spec 14.9 and 20.5), a maximum
 * of 200, each one in its own transaction. Returns the number that it
 * finished. An attempt that fails is logged and skipped. Safe to run two
 * times: a finished attempt does not change.
 */
export async function finishTimeEndedAttempts(): Promise<number> {
  const rows = await db
    .select({ id: attempt.id })
    .from(attempt)
    .where(and(eq(attempt.status, "in_progress"), timeEnded()))
    .orderBy(asc(attempt.deadlineAt))
    .limit(MAINTENANCE_BATCH);
  let finished = 0;
  for (const { id } of rows) {
    // One attempt that fails does not stop the others: the next run tries it again.
    try {
      const result = await db.transaction((tx) => finishInTx(tx, id, null, null));
      if (result.kind === "finished_now") finished += 1;
    } catch (error) {
      // No row data in the log: only the task and the name of the error.
      console.error(`maintenance: finish attempt failed: ${error instanceof Error ? error.name : typeof error}`);
    }
  }
  return finished;
}
