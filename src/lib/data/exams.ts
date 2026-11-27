import "server-only";
import { and, desc, eq, exists, inArray, or, sql } from "drizzle-orm";
import { db } from "@/lib/db/client";
import { attempt, exam, examVersion } from "@/lib/db/schema";
import { bestResult } from "@/lib/exam/order";
import { percentFloor } from "@/lib/exam/score";

// The exams of the exam list and the exam page (spec 13.1 and 13.2), with the
// attempts of the student. The functions only read. They read the small
// columns of the versions, never `exam_version.document` (spec 7.6), thus the
// answer key never leaves the database here. One clock: the database gives
// each time with now() (spec 10.3).

export type ExamStudentStatus = "not_started" | "in_progress" | "time_ended" | "passed" | "failed";

/**
 * The rings of an exam in the list (spec 13.1 and 15.1). They describe the
 * version of the attempt (its question count, time limit, and pass mark), or
 * the current version for an exam that is not started.
 */
export type ExamRings = {
  questionCount: number;
  /** Null: the version has no time limit, thus no Time ring. */
  timeLimitSeconds: number | null;
  passMarkPercent: number;
  /** Each value from 0 to 1, or null for only the track. */
  score: number | null;
  progress: number | null;
  time: number | null;
  /** The text values of the text alternative (STYLE 12.8), null where the ring has no value. */
  scorePercent: number | null;
  answeredCount: number | null;
  usedMinutes: number | null;
};

export type ExamListItem = {
  slug: string;
  /** The title and the meta data come from the current version. */
  title: string;
  language: string;
  questionCount: number;
  timeLimitSeconds: number | null;
  passMarkPercent: number;
  status: ExamStudentStatus;
  rings: ExamRings;
};

export type ExamPageAttempt = {
  id: string;
  number: number;
  state: "in_progress" | "time_ended" | "submitted" | "timed_out";
  startedAt: string;
  finishedAt: string | null;
  scorePoints: number | null;
  maxPoints: number | null;
  passed: boolean | null;
};

export type ExamPageData = {
  slug: string;
  title: string;
  description: string | null;
  language: string;
  examStatus: "published" | "archived";
  questionCount: number;
  timeLimitSeconds: number | null;
  passMarkPercent: number;
  maxAttempts: number | null;
  attemptsUsed: number;
  /** The newest attempt first. */
  attempts: ExamPageAttempt[];
  /** The main action (spec 13.2). */
  action: "continue" | "show_results" | "start" | "used_all" | "closed";
  /** The attempt of "continue" or of "show_results". */
  activeAttemptId: string | null;
  nextAttemptNumber: number;
};

const currentVersion = and(eq(examVersion.examId, exam.id), eq(examVersion.version, exam.currentVersion));

/** "Time ended" (spec 14.1): still in progress more than 10 seconds after the deadline. */
const timeEnded = sql<boolean>`(${attempt.status} = 'in_progress' and ${attempt.deadlineAt} is not null and now() > ${attempt.deadlineAt} + interval '10 seconds')`;

/** The questions with an answer: a cleared answer is stored as an empty array. */
const answeredNow = sql<number>`(select count(*)::integer from jsonb_each(${attempt.answers}) as given(question_id, option_ids) where jsonb_typeof(given.option_ids) = 'array' and jsonb_array_length(given.option_ids) > 0)`;

/** The whole seconds from the start until now(). */
const elapsedSeconds = sql<number>`floor(extract(epoch from (now() - ${attempt.startedAt})))::integer`;

type ListAttempt = {
  examId: string;
  status: "in_progress" | "submitted" | "timed_out";
  timeEnded: boolean;
  questionCount: number;
  timeLimitSeconds: number | null;
  passMarkPercent: number;
  answeredNow: number;
  elapsedSeconds: number;
  finishedAt: Date | null;
  durationSeconds: number | null;
  scorePoints: number | null;
  maxPoints: number | null;
  answeredCount: number | null;
  passed: boolean | null;
};

type VersionFacts = { questionCount: number; timeLimitSeconds: number | null; passMarkPercent: number };

function minutes(seconds: number): number {
  return Math.round(seconds / 60);
}

/** A part from 0 to 1, with a maximum of 1. */
function part(value: number, whole: number): number {
  return whole > 0 ? Math.min(1, Math.max(0, value / whole)) : 0;
}

function emptyRings(version: VersionFacts): ExamRings {
  return {
    ...version,
    score: null,
    progress: null,
    time: null,
    scorePercent: null,
    answeredCount: null,
    usedMinutes: null,
  };
}

/** The time ring and its minutes for the seconds that the student used. Null with no time limit. */
function timeOf(version: VersionFacts, usedSeconds: number): { time: number | null; usedMinutes: number | null } {
  if (version.timeLimitSeconds === null) return { time: null, usedMinutes: null };
  const used = Math.min(usedSeconds, version.timeLimitSeconds);
  return { time: part(used, version.timeLimitSeconds), usedMinutes: minutes(used) };
}

/** The status and the rings of one exam (the tables of spec 13.1 and 15.1). */
function statusOf(current: VersionFacts, attempts: ListAttempt[]): { status: ExamStudentStatus; rings: ExamRings } {
  const open = attempts.find((row) => row.status === "in_progress");
  if (open) {
    const version: VersionFacts = {
      questionCount: open.questionCount,
      timeLimitSeconds: open.timeLimitSeconds,
      passMarkPercent: open.passMarkPercent,
    };
    // A time ended attempt has a full Time ring: it has a time limit (a deadline).
    const usedSeconds = open.timeEnded ? (open.timeLimitSeconds ?? 0) : open.elapsedSeconds;
    return {
      status: open.timeEnded ? "time_ended" : "in_progress",
      rings: {
        ...emptyRings(version),
        progress: part(open.answeredNow, open.questionCount),
        answeredCount: open.answeredNow,
        ...timeOf(version, usedSeconds),
      },
    };
  }

  const finished = attempts.flatMap((row) =>
    row.finishedAt !== null &&
    row.durationSeconds !== null &&
    row.scorePoints !== null &&
    row.maxPoints !== null &&
    row.answeredCount !== null &&
    row.passed !== null
      ? [
          {
            ...row,
            finishedAt: row.finishedAt.toISOString(),
            durationSeconds: row.durationSeconds,
            scorePoints: row.scorePoints,
            maxPoints: row.maxPoints,
            answeredCount: row.answeredCount,
            passed: row.passed,
          },
        ]
      : [],
  );
  const best = bestResult(finished);
  if (!best) return { status: "not_started", rings: emptyRings(current) };

  const version: VersionFacts = {
    questionCount: best.questionCount,
    timeLimitSeconds: best.timeLimitSeconds,
    passMarkPercent: best.passMarkPercent,
  };
  return {
    status: best.passed ? "passed" : "failed",
    rings: {
      ...version,
      score: part(best.scorePoints, best.maxPoints),
      scorePercent: percentFloor(best.scorePoints, best.maxPoints),
      progress: part(best.answeredCount, best.questionCount),
      answeredCount: best.answeredCount,
      ...timeOf(version, best.durationSeconds),
    },
  };
}

/**
 * The exams of the list. `open`: the published exams, the exam that was
 * published last first. `closed`: the archived exams of which the student has
 * an attempt.
 */
export async function listExamsForStudent(
  userId: string,
): Promise<{ open: ExamListItem[]; closed: ExamListItem[] }> {
  const [exams, attempts] = await Promise.all([
    db
      .select({
        id: exam.id,
        examStatus: exam.status,
        slug: exam.slug,
        title: examVersion.title,
        language: examVersion.language,
        questionCount: examVersion.questionCount,
        timeLimitSeconds: examVersion.timeLimitSeconds,
        passMarkPercent: examVersion.passMarkPercent,
      })
      .from(exam)
      .innerJoin(examVersion, currentVersion)
      .where(
        or(
          eq(exam.status, "published"),
          and(
            eq(exam.status, "archived"),
            exists(
              db
                .select({ one: sql`1` })
                .from(attempt)
                .where(and(eq(attempt.examId, exam.id), eq(attempt.userId, userId))),
            ),
          ),
        ),
      )
      .orderBy(desc(exam.publishedAt), exam.slug),
    db
      .select({
        examId: attempt.examId,
        status: attempt.status,
        timeEnded,
        questionCount: examVersion.questionCount,
        timeLimitSeconds: examVersion.timeLimitSeconds,
        passMarkPercent: examVersion.passMarkPercent,
        answeredNow,
        elapsedSeconds,
        finishedAt: attempt.finishedAt,
        durationSeconds: attempt.durationSeconds,
        scorePoints: attempt.scorePoints,
        maxPoints: attempt.maxPoints,
        answeredCount: attempt.answeredCount,
        passed: attempt.passed,
      })
      .from(attempt)
      .innerJoin(examVersion, eq(examVersion.id, attempt.examVersionId))
      .where(eq(attempt.userId, userId)),
  ]);

  const byExam = new Map<string, ListAttempt[]>();
  for (const row of attempts) {
    const list = byExam.get(row.examId) ?? [];
    list.push(row);
    byExam.set(row.examId, list);
  }

  const open: ExamListItem[] = [];
  const closed: ExamListItem[] = [];
  for (const { id, examStatus, ...row } of exams) {
    const item: ExamListItem = { ...row, ...statusOf(row, byExam.get(id) ?? []) };
    (examStatus === "published" ? open : closed).push(item);
  }
  return { open, closed };
}

/** The main action of spec 13.2, in the order of the rows of its table. */
function actionOf(
  examStatus: "published" | "archived",
  maxAttempts: number | null,
  attempts: ExamPageAttempt[],
): { action: ExamPageData["action"]; activeAttemptId: string | null } {
  const inProgress = attempts.find((row) => row.state === "in_progress");
  if (inProgress) return { action: "continue", activeAttemptId: inProgress.id };
  const ended = attempts.find((row) => row.state === "time_ended");
  if (ended) return { action: "show_results", activeAttemptId: ended.id };
  const attemptsLeft = maxAttempts === null || attempts.length < maxAttempts;
  if (examStatus === "published" && attemptsLeft) return { action: "start", activeAttemptId: null };
  if (!attemptsLeft) return { action: "used_all", activeAttemptId: null };
  return { action: "closed", activeAttemptId: null };
}

/** The values of the start dialog (spec 13.2), or null: an exam with no time limit and no limit of attempts starts with no dialog. */
export type StartConfirm = { timeLimitSeconds: number | null; attemptNumber: number; maxAttempts: number | null } | null;

/** The `confirm` value of the start button of an exam page ("Start exam" and "Try again"). */
export function confirmOf(page: ExamPageData): StartConfirm {
  if (page.timeLimitSeconds === null && page.maxAttempts === null) return null;
  return {
    timeLimitSeconds: page.timeLimitSeconds,
    attemptNumber: page.nextAttemptNumber,
    maxAttempts: page.maxAttempts,
  };
}

/** The exam page of one exam, or null for an unknown slug and for a draft. */
export async function getExamPage(userId: string, slug: string): Promise<ExamPageData | null> {
  const [row] = await db
    .select({
      id: exam.id,
      slug: exam.slug,
      examStatus: exam.status,
      title: examVersion.title,
      description: examVersion.description,
      language: examVersion.language,
      questionCount: examVersion.questionCount,
      timeLimitSeconds: examVersion.timeLimitSeconds,
      passMarkPercent: examVersion.passMarkPercent,
      maxAttempts: examVersion.maxAttempts,
    })
    .from(exam)
    .innerJoin(examVersion, currentVersion)
    .where(and(eq(exam.slug, slug), inArray(exam.status, ["published", "archived"])))
    .limit(1);
  if (!row) return null;
  const { id: examId, examStatus, ...facts } = row;

  const rows = await db
    .select({
      id: attempt.id,
      number: attempt.attemptNumber,
      status: attempt.status,
      timeEnded,
      startedAt: attempt.startedAt,
      finishedAt: attempt.finishedAt,
      scorePoints: attempt.scorePoints,
      maxPoints: attempt.maxPoints,
      passed: attempt.passed,
    })
    .from(attempt)
    .where(and(eq(attempt.examId, examId), eq(attempt.userId, userId)))
    .orderBy(desc(attempt.attemptNumber));

  const attempts = rows.map(
    ({ status, timeEnded: ended, startedAt, finishedAt, ...rest }): ExamPageAttempt => ({
      ...rest,
      state: ended ? "time_ended" : status,
      startedAt: startedAt.toISOString(),
      finishedAt: finishedAt?.toISOString() ?? null,
    }),
  );
  const status = examStatus as "published" | "archived";
  return {
    ...facts,
    examStatus: status,
    attemptsUsed: attempts.length,
    attempts,
    ...actionOf(status, facts.maxAttempts, attempts),
    nextAttemptNumber: attempts.length + 1,
  };
}
