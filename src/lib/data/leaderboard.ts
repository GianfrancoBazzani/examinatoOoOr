import "server-only";
import { and, asc, count, desc, eq, exists, inArray, ne, sql } from "drizzle-orm";
import { cache } from "react";
import { db } from "@/lib/db/client";
import { attempt, exam, examVersion, leaderboardEntry, user } from "@/lib/db/schema";
import { bestResult, compareResults, type RankedResult } from "@/lib/exam/order";

// The leaderboards (spec 17). A student is on the leaderboard of an exam only
// with an entry, and only the switch of the student makes one (spec 17.1).
// Only finished attempts count: an attempt that is in progress or "Time ended"
// has the status `in_progress`. A row gives only the rank, the display name,
// the score, the duration, and the number of the attempt (spec 17.3). The user
// ids of the ranking never leave this file.

export type LeaderboardRow = {
  rank: number;
  /** The index in the full ranking, from 0. */
  position: number;
  name: string;
  scorePoints: number;
  maxPoints: number;
  durationSeconds: number;
  attemptNumber: number;
};

/** The page shows the first 100 rows (spec 17.4). */
const ROW_LIMIT = 100;

type Candidate = RankedResult & { userId: string; name: string; attemptNumber: number };

/** The user id stays in this file: only `row` leaves it. */
type RankedStudent = { userId: string; row: LeaderboardRow };

type Board = {
  examId: string;
  slug: string;
  title: string;
  language: string;
  examStatus: "published" | "archived";
  ranking: RankedStudent[];
};

const currentVersion = and(eq(examVersion.examId, exam.id), eq(examVersion.version, exam.currentVersion));

/** A leaderboard is shown for a published or an archived exam, never for a draft (spec 9.1). */
const visibleStatus = inArray(exam.status, ["published", "archived"]);

/** The finished attempts of the student for the exam row of the outer query. */
function finishedAttemptOf(userId: string) {
  return exists(
    db
      .select({ one: sql`1` })
      .from(attempt)
      .where(and(eq(attempt.examId, exam.id), eq(attempt.userId, userId), ne(attempt.status, "in_progress"))),
  );
}

/** The entry of the student for the exam row of the outer query. */
function entryOf(userId: string) {
  return exists(
    db
      .select({ one: sql`1` })
      .from(leaderboardEntry)
      .where(and(eq(leaderboardEntry.examId, exam.id), eq(leaderboardEntry.userId, userId))),
  );
}

/**
 * The exam of the slug and its full ranking, or null for an unknown slug and
 * for a draft. The ranking has the best attempt of each student with an entry,
 * in the order of spec 17.2. The rank is 1 plus the number of students before
 * (spec 10.4): students with equal results have the same rank. One request
 * reads it one time.
 */
const loadBoard = cache(async (slug: string): Promise<Board | null> => {
  const [[found], attempts] = await Promise.all([
    db
      .select({
        examId: exam.id,
        examStatus: exam.status,
        title: examVersion.title,
        language: examVersion.language,
      })
      .from(exam)
      .innerJoin(examVersion, currentVersion)
      .where(and(eq(exam.slug, slug), visibleStatus))
      .limit(1),
    db
      .select({
        userId: attempt.userId,
        name: user.name,
        attemptNumber: attempt.attemptNumber,
        scorePoints: attempt.scorePoints,
        maxPoints: attempt.maxPoints,
        durationSeconds: attempt.durationSeconds,
        finishedAt: attempt.finishedAt,
      })
      .from(leaderboardEntry)
      .innerJoin(exam, eq(exam.id, leaderboardEntry.examId))
      .innerJoin(
        attempt,
        and(eq(attempt.examId, leaderboardEntry.examId), eq(attempt.userId, leaderboardEntry.userId)),
      )
      .innerJoin(user, eq(user.id, leaderboardEntry.userId))
      .where(and(eq(exam.slug, slug), visibleStatus, ne(attempt.status, "in_progress")))
      // A fixed order: students with equal results keep their order at each view.
      .orderBy(asc(attempt.userId), asc(attempt.attemptNumber)),
  ]);
  if (!found) return null;

  // All versions count (spec 17.2). The check constraint
  // `attempt_finished_complete_check` makes the result columns not null for a
  // finished attempt.
  const byStudent = new Map<string, Candidate[]>();
  for (const row of attempts) {
    const list = byStudent.get(row.userId) ?? [];
    list.push({
      userId: row.userId,
      name: row.name,
      attemptNumber: row.attemptNumber,
      scorePoints: row.scorePoints!,
      maxPoints: row.maxPoints!,
      durationSeconds: row.durationSeconds!,
      finishedAt: row.finishedAt!.toISOString(),
    });
    byStudent.set(row.userId, list);
  }
  const best = [...byStudent.values()].flatMap((results) => bestResult(results) ?? []);
  best.sort(compareResults);

  const ranking: RankedStudent[] = [];
  for (const [position, student] of best.entries()) {
    const tied = position > 0 && compareResults(best[position - 1], student) === 0;
    ranking.push({
      userId: student.userId,
      row: {
        rank: tied ? ranking[position - 1].row.rank : position + 1,
        position,
        name: student.name,
        scorePoints: student.scorePoints,
        maxPoints: student.maxPoints,
        durationSeconds: student.durationSeconds,
        attemptNumber: student.attemptNumber,
      },
    });
  }

  return {
    examId: found.examId,
    slug,
    title: found.title,
    language: found.language,
    examStatus: found.examStatus === "archived" ? "archived" : "published",
    ranking,
  };
});

/** The published exams with one or more entries, the exam that was published last first (spec 17.4). */
export async function listLeaderboards(): Promise<
  { slug: string; title: string; language: string; entryCount: number }[]
> {
  return db
    .select({ slug: exam.slug, title: examVersion.title, language: examVersion.language, entryCount: count() })
    .from(exam)
    .innerJoin(examVersion, currentVersion)
    .innerJoin(leaderboardEntry, eq(leaderboardEntry.examId, exam.id))
    .where(eq(exam.status, "published"))
    .groupBy(exam.id, examVersion.id)
    .orderBy(desc(exam.publishedAt), asc(exam.slug));
}

/**
 * The leaderboard of an exam: the first 100 rows, and the number of all rows.
 * Null for an unknown slug and for a draft. An archived exam still has its
 * leaderboard (spec 9.1).
 */
export async function getLeaderboard(slug: string): Promise<{
  slug: string;
  title: string;
  language: string;
  examStatus: "published" | "archived";
  rows: LeaderboardRow[];
  total: number;
} | null> {
  const board = await loadBoard(slug);
  if (!board) return null;
  return {
    slug: board.slug,
    title: board.title,
    language: board.language,
    examStatus: board.examStatus,
    rows: board.ranking.slice(0, ROW_LIMIT).map((student) => student.row),
    total: board.ranking.length,
  };
}

/**
 * The card of the student on a leaderboard (spec 17.4): a finished attempt,
 * the entry, and the rank and the position in the full ranking, also above
 * 100. Null for an unknown slug and for a draft. The card and the "You" chip
 * of one request share one read.
 */
export const getLeaderboardViewer = cache(
  async (
    userId: string,
    slug: string,
  ): Promise<{
    hasFinishedAttempt: boolean;
    hasEntry: boolean;
    rank: number | null;
    position: number | null;
    total: number;
  } | null> => {
    const board = await loadBoard(slug);
    if (!board) return null;

    const [state] = await db
      .select({
        hasFinishedAttempt: finishedAttemptOf(userId).mapWith(Boolean),
        hasEntry: entryOf(userId).mapWith(Boolean),
      })
      .from(exam)
      .where(eq(exam.id, board.examId));
    if (!state) return null; // The exam was deleted after the read of the ranking.

    const own = board.ranking.find((student) => student.userId === userId);
    return {
      hasFinishedAttempt: state.hasFinishedAttempt,
      hasEntry: state.hasEntry,
      rank: own?.row.rank ?? null,
      position: own?.row.position ?? null,
      total: board.ranking.length,
    };
  },
);

/**
 * The two facts of the switch on the exam page and on the results page (spec
 * 13.2 and 17.1): a finished attempt, and the entry. One small query, with no
 * ranking. Null for an unknown slug and for a draft.
 */
export async function getLeaderboardSwitchState(
  userId: string,
  slug: string,
): Promise<{ hasFinishedAttempt: boolean; hasEntry: boolean } | null> {
  const [state] = await db
    .select({
      hasFinishedAttempt: finishedAttemptOf(userId).mapWith(Boolean),
      hasEntry: entryOf(userId).mapWith(Boolean),
    })
    .from(exam)
    .where(and(eq(exam.slug, slug), visibleStatus))
    .limit(1);
  return state ?? null;
}

/**
 * Turns the entry of the student on or off (spec 17.1). The insert makes an
 * entry only if the student has a finished attempt of the exam. Safe to run
 * two times. `on` is always the state that the database has after the call.
 */
export async function setLeaderboardEntry(
  userId: string,
  slug: string,
  on: boolean,
): Promise<{ ok: true; on: boolean } | { ok: false; reason: "not_found" | "no_finished_attempt"; on: boolean }> {
  if (on) {
    const made = await db
      .insert(leaderboardEntry)
      .select(
        db
          // The keys in the order of the columns of the table (Drizzle checks it).
          .select({
            examId: exam.id,
            userId: sql<string>`${userId}::text`.as("user_id"),
            createdAt: sql<Date>`now()`.as("created_at"),
          })
          .from(exam)
          .where(and(eq(exam.slug, slug), visibleStatus, finishedAttemptOf(userId))),
      )
      .onConflictDoNothing()
      .returning({ examId: leaderboardEntry.examId });
    if (made.length > 0) return { ok: true, on: true };
  } else {
    const deleted = await db
      .delete(leaderboardEntry)
      .where(
        and(
          inArray(
            leaderboardEntry.examId,
            db.select({ id: exam.id }).from(exam).where(and(eq(exam.slug, slug), visibleStatus)),
          ),
          eq(leaderboardEntry.userId, userId),
        ),
      )
      .returning({ examId: leaderboardEntry.examId });
    if (deleted.length > 0) return { ok: true, on: false };
  }

  // No row changed: a second small query finds the reason.
  const [found] = await db
    .select({ hasEntry: entryOf(userId).mapWith(Boolean) })
    .from(exam)
    .where(and(eq(exam.slug, slug), visibleStatus));
  if (!found) return { ok: false, reason: "not_found", on: false };
  if (!on) return { ok: true, on: false };
  return found.hasEntry ? { ok: true, on: true } : { ok: false, reason: "no_finished_attempt", on: false };
}
