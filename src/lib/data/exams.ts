import "server-only";
import { and, desc, eq, inArray } from "drizzle-orm";
import { db } from "@/lib/db/client";
import { exam, examVersion } from "@/lib/db/schema";

// The exams of the exam list and the exam page (spec 13.1 and 13.2). The
// functions read only the small columns of the current version, never
// `exam_version.document` (spec 7.6), thus the answer key never leaves the
// database here.

export type ExamStudentStatus = "not_started" | "in_progress" | "time_ended" | "passed" | "failed";

export type ExamListItem = {
  slug: string;
  title: string;
  language: string;
  questionCount: number;
  timeLimitSeconds: number | null;
  passMarkPercent: number;
  status: ExamStudentStatus;
  /** Each value from 0 to 1, or null for only the track. */
  rings: { score: number | null; progress: number | null; time: number | null };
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
};

const currentVersion = and(eq(examVersion.examId, exam.id), eq(examVersion.version, exam.currentVersion));

/**
 * The exams of the list. `open`: the published exams, the exam that was
 * published last first. `closed`: the archived exams of which the student has
 * an attempt. Part 3 adds the attempts; until then `closed` is empty and each
 * exam is "not_started".
 */
export async function listExamsForStudent(
  userId: string, // eslint-disable-line @typescript-eslint/no-unused-vars -- part 3 reads the attempts of the student
): Promise<{ open: ExamListItem[]; closed: ExamListItem[] }> {
  const rows = await db
    .select({
      slug: exam.slug,
      title: examVersion.title,
      language: examVersion.language,
      questionCount: examVersion.questionCount,
      timeLimitSeconds: examVersion.timeLimitSeconds,
      passMarkPercent: examVersion.passMarkPercent,
    })
    .from(exam)
    .innerJoin(examVersion, currentVersion)
    .where(eq(exam.status, "published"))
    .orderBy(desc(exam.publishedAt), exam.slug);

  const open = rows.map(
    (row): ExamListItem => ({
      ...row,
      status: "not_started",
      rings: { score: null, progress: null, time: null },
    }),
  );
  return { open, closed: [] };
}

/** The exam page of one exam, or null for an unknown slug and for a draft. */
export async function getExamPage(
  userId: string, // Part 3 counts the attempts of the student.
  slug: string,
): Promise<ExamPageData | null> {
  const [row] = await db
    .select({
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
  return { ...row, examStatus: row.examStatus as "published" | "archived", attemptsUsed: 0 };
}
