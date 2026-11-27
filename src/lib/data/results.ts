import "server-only";
import { and, eq, ne, sql } from "drizzle-orm";
import { isUuid } from "@/lib/attempt-api";
import { db } from "@/lib/db/client";
import { attempt, exam, examVersion } from "@/lib/db/schema";
import type { ExamDocument } from "@/lib/exam/schema";
import { questionResult, type QuestionResult } from "@/lib/exam/score";
import type { Question } from "@/lib/exam/types";

// The results and the review of a finished attempt (spec 15.2 and 15.3). The
// title, the pass mark, the questions, and the answer key come from the
// version of the attempt (spec 9.2). getReviewQuestion is the only function
// that gives a part of the answer key, and only for a finished attempt of the
// student.

export type ResultsData = {
  attemptId: string;
  slug: string;
  title: string;
  language: string;
  examStatus: "published" | "archived";
  state: "submitted" | "timed_out";
  attemptNumber: number;
  finishedAt: string;
  scorePoints: number;
  maxPoints: number;
  correctCount: number;
  answeredCount: number;
  questionCount: number;
  passed: boolean;
  passMarkPercent: number;
  durationSeconds: number;
  timeLimitSeconds: number | null;
  rows: { number: number; excerpt: string; result: QuestionResult; flagged: boolean }[];
  canRetry: boolean;
};

export type ReviewData = {
  slug: string;
  attemptId: string;
  title: string;
  language: string;
  number: number;
  questionCount: number;
  question: Question;
  selected: string[];
  flagged: boolean;
  result: QuestionResult;
};

const EXCERPT_LENGTH = 80;

/** The first line of the prompt, with a maximum of 80 characters. */
function excerptOf(prompt: string): string {
  const firstLine = prompt.trim().split(/\r?\n/, 1)[0].trim();
  const characters = Array.from(firstLine); // code points: a cut never splits a character
  if (characters.length <= EXCERPT_LENGTH) return firstLine;
  return `${characters.slice(0, EXCERPT_LENGTH - 1).join("").trimEnd()}…`;
}

/** The stored answer of one question: an array of texts, or none. */
function selectedOf(answers: Record<string, unknown>, questionId: string): string[] {
  // Object.hasOwn: "constructor" is a legal question id.
  const value = Object.hasOwn(answers, questionId) ? answers[questionId] : undefined;
  return Array.isArray(value) ? value.filter((id): id is string => typeof id === "string") : [];
}

/** The results page of a finished attempt of the student. */
export async function getResults(
  userId: string,
  slug: string,
  attemptId: string,
): Promise<{ kind: "results"; data: ResultsData } | { kind: "in_progress" } | { kind: "not_found" }> {
  if (!isUuid(attemptId)) return { kind: "not_found" };
  const [row] = await db
    .select({
      status: attempt.status,
      attemptNumber: attempt.attemptNumber,
      finishedAt: attempt.finishedAt,
      durationSeconds: attempt.durationSeconds,
      scorePoints: attempt.scorePoints,
      maxPoints: attempt.maxPoints,
      correctCount: attempt.correctCount,
      answeredCount: attempt.answeredCount,
      passed: attempt.passed,
      answers: attempt.answers,
      flags: attempt.flags,
      examStatus: exam.status,
      title: examVersion.title,
      language: examVersion.language,
      passMarkPercent: examVersion.passMarkPercent,
      timeLimitSeconds: examVersion.timeLimitSeconds,
      questionCount: examVersion.questionCount,
      // The full document one time, and only for a finished attempt (spec 7.6).
      document: sql<ExamDocument | null>`case when ${attempt.status} <> 'in_progress' then ${examVersion.document} end`,
      // For "Try again": the limit of the current version, and the attempts of the student.
      currentMaxAttempts: sql<number | null>`(select cv.max_attempts from exam_version cv
        where cv.exam_id = ${exam.id} and cv.version = ${exam.currentVersion})`,
      attemptCount: sql<number>`(select count(*) from attempt c
        where c.user_id = ${attempt.userId} and c.exam_id = ${attempt.examId})::integer`,
    })
    .from(attempt)
    .innerJoin(exam, eq(exam.id, attempt.examId))
    .innerJoin(examVersion, eq(examVersion.id, attempt.examVersionId))
    .where(and(eq(attempt.id, attemptId), eq(attempt.userId, userId), eq(exam.slug, slug)));
  if (!row) return { kind: "not_found" };
  if (row.status === "in_progress" || row.document === null) return { kind: "in_progress" };

  // The check constraint `attempt_finished_complete_check` makes these columns not null
  // for a finished attempt.
  const flagged = new Set(row.flags);
  return {
    kind: "results",
    data: {
      attemptId,
      slug,
      title: row.title,
      language: row.language,
      examStatus: row.examStatus === "archived" ? "archived" : "published",
      state: row.status,
      attemptNumber: row.attemptNumber,
      finishedAt: row.finishedAt!.toISOString(),
      scorePoints: row.scorePoints!,
      maxPoints: row.maxPoints!,
      correctCount: row.correctCount!,
      answeredCount: row.answeredCount!,
      questionCount: row.questionCount,
      passed: row.passed!,
      passMarkPercent: row.passMarkPercent,
      durationSeconds: row.durationSeconds!,
      timeLimitSeconds: row.timeLimitSeconds,
      rows: row.document.questions.map((question, index) => ({
        number: index + 1,
        excerpt: excerptOf(question.prompt),
        result: questionResult(question, selectedOf(row.answers, question.id)),
        flagged: flagged.has(question.id),
      })),
      canRetry:
        row.examStatus === "published" &&
        (row.currentMaxAttempts === null || row.attemptCount < row.currentMaxAttempts),
    },
  };
}

// The largest value of a Postgres integer: a larger number cannot be a position.
const MAX_INTEGER = 2_147_483_647;

/**
 * The review of one question of a finished attempt of the student, with the
 * answer key. `number` is the position in the document, from 1. It reads only
 * that question from the database (spec 7.6). Null for each case of "Not
 * found".
 */
export async function getReviewQuestion(
  userId: string,
  slug: string,
  attemptId: string,
  number: number,
): Promise<ReviewData | null> {
  if (!isUuid(attemptId) || !Number.isInteger(number) || number < 1 || number > MAX_INTEGER) {
    return null;
  }
  const [row] = await db
    .select({
      title: examVersion.title,
      language: examVersion.language,
      questionCount: examVersion.questionCount,
      question: sql<Question | null>`${examVersion.document} -> 'questions' -> ${number - 1}::integer`,
      answers: attempt.answers,
      flags: attempt.flags,
    })
    .from(attempt)
    .innerJoin(exam, eq(exam.id, attempt.examId))
    .innerJoin(examVersion, eq(examVersion.id, attempt.examVersionId))
    .where(
      and(
        eq(attempt.id, attemptId),
        eq(attempt.userId, userId),
        ne(attempt.status, "in_progress"),
        eq(exam.slug, slug),
      ),
    );
  if (!row || row.question === null || number > row.questionCount) return null;

  const { question } = row;
  const selected = selectedOf(row.answers, question.id);
  return {
    slug,
    attemptId,
    title: row.title,
    language: row.language,
    number,
    questionCount: row.questionCount,
    question,
    selected,
    flagged: row.flags.includes(question.id),
    result: questionResult(question, selected),
  };
}
