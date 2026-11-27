import "server-only";
import { isDeepStrictEqual } from "node:util";
import { and, asc, count, desc, eq, inArray, sql } from "drizzle-orm";
import { db, type Tx } from "@/lib/db/client";
import { attempt, exam, examVersion, leaderboardEntry } from "@/lib/db/schema";
import { buildQuestionIndex, examTotals, type ExamDocument } from "@/lib/exam/schema";
import { canChangeStatus, type ExamStatus } from "@/lib/exam/status";

// The data functions of the MCP tools (spec 9, 10.2, 12.4). Only src/lib/mcp
// imports this file. Each function that writes uses one transaction, and all
// its queries use the client of that transaction (spec 10.3).

type DbClient = typeof db | Tx;

const LIST_LIMIT = 200;

export type AdminExamSummary = {
  slug: string;
  title: string;
  status: ExamStatus;
  version: number;
  questionCount: number;
  timeLimitMinutes: number | null;
  attemptCount: number;
  leaderboardEntryCount: number;
  updatedAt: string;
};

// The counts of the list and of the deletion. Each function uses the client
// that it gets: in a transaction, the client of that transaction (spec 10.3).

/** The number of attempts of each exam id. */
async function countAttempts(client: DbClient, examIds: string[]): Promise<Map<string, number>> {
  const counts = new Map(examIds.map((id) => [id, 0]));
  if (examIds.length === 0) return counts;
  const rows = await client
    .select({ examId: attempt.examId, attempts: count() })
    .from(attempt)
    .where(inArray(attempt.examId, examIds))
    .groupBy(attempt.examId);
  for (const row of rows) counts.set(row.examId, row.attempts);
  return counts;
}

/** The number of leaderboard entries of each exam id. */
async function countLeaderboardEntries(
  client: DbClient,
  examIds: string[],
): Promise<Map<string, number>> {
  const counts = new Map(examIds.map((id) => [id, 0]));
  if (examIds.length === 0) return counts;
  const rows = await client
    .select({ examId: leaderboardEntry.examId, entries: count() })
    .from(leaderboardEntry)
    .where(inArray(leaderboardEntry.examId, examIds))
    .groupBy(leaderboardEntry.examId);
  for (const row of rows) counts.set(row.examId, row.entries);
  return counts;
}

/** The values of a new `exam_version` row, from the document. */
function versionValues(examId: string, version: number, document: ExamDocument) {
  const { questionCount, totalPoints } = examTotals(document);
  return {
    examId,
    version,
    title: document.title,
    description: document.description ?? null,
    language: document.language,
    timeLimitSeconds: document.timeLimitMinutes === null ? null : document.timeLimitMinutes * 60,
    passMarkPercent: document.passMarkPercent,
    maxAttempts: document.maxAttempts,
    questionCount,
    totalPoints,
    // A copy with a normal prototype: Drizzle reads the `constructor` of each
    // value of the row, and buildQuestionIndex gives an object with no prototype.
    questionIndex: { ...buildQuestionIndex(document) },
    document,
  };
}

/**
 * True if the error is a unique violation of Postgres on the slug of an exam
 * (constraint `exam_slug_unique`). Drizzle puts the error of the driver in
 * `cause`. A unique violation on another constraint is an unexpected error.
 */
function isSlugViolation(error: unknown): boolean {
  for (let current = error, depth = 0; current && depth < 3; depth++) {
    if (typeof current !== "object") return false;
    const { code, constraint } = current as { code?: unknown; constraint?: unknown };
    if (code === "23505") return constraint === "exam_slug_unique";
    current = (current as { cause?: unknown }).cause;
  }
  return false;
}

/** Locks the exam row of the slug for the transaction. Null if no exam has the slug. */
async function lockExam(tx: Tx, slug: string) {
  const [row] = await tx
    .select({ id: exam.id, status: exam.status, currentVersion: exam.currentVersion })
    .from(exam)
    .where(eq(exam.slug, slug))
    .for("update");
  return row ?? null;
}

/** The exams with their current version, last changed first. A maximum of 200. */
export async function adminListExams(
  status?: ExamStatus,
): Promise<{ exams: AdminExamSummary[]; complete: boolean }> {
  const rows = await db
    .select({
      id: exam.id,
      slug: exam.slug,
      status: exam.status,
      version: exam.currentVersion,
      updatedAt: exam.updatedAt,
      title: examVersion.title,
      questionCount: examVersion.questionCount,
      timeLimitSeconds: examVersion.timeLimitSeconds,
    })
    .from(exam)
    .innerJoin(
      examVersion,
      and(eq(examVersion.examId, exam.id), eq(examVersion.version, exam.currentVersion)),
    )
    .where(status ? eq(exam.status, status) : undefined)
    .orderBy(desc(exam.updatedAt), asc(exam.slug))
    .limit(LIST_LIMIT + 1);

  const complete = rows.length <= LIST_LIMIT;
  const listed = rows.slice(0, LIST_LIMIT);
  const ids = listed.map((row) => row.id);
  const attempts = await countAttempts(db, ids);
  const entries = await countLeaderboardEntries(db, ids);

  return {
    exams: listed.map((row) => ({
      slug: row.slug,
      title: row.title,
      status: row.status,
      version: row.version,
      questionCount: row.questionCount,
      timeLimitMinutes: row.timeLimitSeconds === null ? null : row.timeLimitSeconds / 60,
      attemptCount: attempts.get(row.id) ?? 0,
      leaderboardEntryCount: entries.get(row.id) ?? 0,
      updatedAt: row.updatedAt.toISOString(),
    })),
    complete,
  };
}

/** The status, the current version, and its document with the answer key. Null if no exam has the slug. */
export async function adminGetExam(
  slug: string,
): Promise<{ status: ExamStatus; version: number; document: ExamDocument } | null> {
  const [row] = await db
    .select({ status: exam.status, version: exam.currentVersion, document: examVersion.document })
    .from(exam)
    .innerJoin(
      examVersion,
      and(eq(examVersion.examId, exam.id), eq(examVersion.version, exam.currentVersion)),
    )
    .where(eq(exam.slug, slug));
  return row ?? null;
}

/** Creates the exam and its version 1. The status `published` sets `published_at`. */
export async function adminCreateExam(
  document: ExamDocument,
  status: "published" | "draft",
): Promise<{ ok: true; version: 1; status: ExamStatus } | { ok: false; reason: "slug_exists" }> {
  try {
    await db.transaction(async (tx) => {
      const [created] = await tx
        .insert(exam)
        .values({
          slug: document.slug,
          status,
          currentVersion: 1,
          publishedAt: status === "published" ? sql`now()` : null,
        })
        .returning({ id: exam.id });
      await tx.insert(examVersion).values(versionValues(created.id, 1, document));
    });
  } catch (error) {
    if (isSlugViolation(error)) return { ok: false, reason: "slug_exists" };
    throw error;
  }
  return { ok: true, version: 1, status };
}

/**
 * Makes a new version with the document. If the document is equal to the
 * current document, it makes no new version (`changed: false`).
 */
export async function adminReplaceExam(
  slug: string,
  document: ExamDocument,
): Promise<{ ok: true; version: number; changed: boolean } | { ok: false; reason: "not_found" }> {
  return db.transaction(async (tx) => {
    const locked = await lockExam(tx, slug);
    if (!locked) return { ok: false, reason: "not_found" } as const;

    const [current] = await tx
      .select({ document: examVersion.document })
      .from(examVersion)
      .where(and(eq(examVersion.examId, locked.id), eq(examVersion.version, locked.currentVersion)));
    // `jsonb` does not keep the order of the keys: compare the values, not the JSON text.
    // If the row of the current version is missing, nothing is equal: a new version replaces it.
    if (current && isDeepStrictEqual(current.document, document)) {
      return { ok: true, version: locked.currentVersion, changed: false } as const;
    }

    const version = locked.currentVersion + 1;
    await tx.insert(examVersion).values(versionValues(locked.id, version, document));
    await tx
      .update(exam)
      .set({ currentVersion: version, updatedAt: sql`now()` })
      .where(eq(exam.id, locked.id));
    return { ok: true, version, changed: true } as const;
  });
}

/** Changes the status with the rules of spec 9.1. A change to the same status is not permitted. */
export async function adminSetExamStatus(
  slug: string,
  status: ExamStatus,
): Promise<
  | { ok: true; status: ExamStatus }
  | { ok: false; reason: "not_found" }
  | { ok: false; reason: "not_permitted"; from: ExamStatus }
> {
  return db.transaction(async (tx) => {
    const locked = await lockExam(tx, slug);
    if (!locked) return { ok: false, reason: "not_found" } as const;
    if (!canChangeStatus(locked.status, status)) {
      return { ok: false, reason: "not_permitted", from: locked.status } as const;
    }

    await tx
      .update(exam)
      .set({
        status,
        updatedAt: sql`now()`,
        ...(status === "published" ? { publishedAt: sql`now()` } : {}),
      })
      .where(eq(exam.id, locked.id));
    return { ok: true, status } as const;
  });
}

/**
 * Deletes the exam. The database deletes its versions, attempts, and
 * leaderboard entries. An exam with attempts needs `confirmAttemptCount`
 * equal to the number of attempts.
 */
export async function adminDeleteExam(
  slug: string,
  confirmAttemptCount?: number,
): Promise<
  | { ok: true; versions: number; attempts: number; leaderboardEntries: number }
  | { ok: false; reason: "not_found" }
  | { ok: false; reason: "confirm"; attemptCount: number }
> {
  return db.transaction(async (tx) => {
    const locked = await lockExam(tx, slug);
    if (!locked) return { ok: false, reason: "not_found" } as const;

    const [{ versions }] = await tx
      .select({ versions: count() })
      .from(examVersion)
      .where(eq(examVersion.examId, locked.id));
    const attempts = (await countAttempts(tx, [locked.id])).get(locked.id) ?? 0;
    const leaderboardEntries = (await countLeaderboardEntries(tx, [locked.id])).get(locked.id) ?? 0;
    if (attempts > 0 && confirmAttemptCount !== attempts) {
      return { ok: false, reason: "confirm", attemptCount: attempts } as const;
    }

    await tx.delete(exam).where(eq(exam.id, locked.id));
    return { ok: true, versions, attempts, leaderboardEntries } as const;
  });
}
