import "server-only";
import { lt, sql } from "drizzle-orm";
import { finishTimeEndedAttempts } from "@/lib/data/attempts";
import { db } from "@/lib/db/client";
import { rateLimit, session, verification } from "@/lib/db/schema";

// The tasks of the maintenance job (spec 20.5): task 1 finishes the attempts
// that are "Time ended", task 2 deletes the expired rows of Better Auth. Each
// task is safe to run two times: a second run finds no row and changes nothing.

// The time columns of the auth tables are `timestamp` without time zone and hold UTC values.
const nowUtc = sql`(now() at time zone 'utc')`;

// `rate_limit.last_request` is a bigint: milliseconds since 1970.
const oneDayAgoMs = sql`(extract(epoch from now()) * 1000 - 86400000)`;

/** Deletes the expired sessions and verification values, and the rate limit counters older than 24 hours. */
export async function deleteExpiredAuthRows(): Promise<{
  sessions: number;
  verifications: number;
  rateLimits: number;
}> {
  const sessions = await db
    .delete(session)
    .where(lt(session.expiresAt, nowUtc))
    .returning({ id: session.id });
  const verifications = await db
    .delete(verification)
    .where(lt(verification.expiresAt, nowUtc))
    .returning({ id: verification.id });
  const rateLimits = await db
    .delete(rateLimit)
    .where(lt(rateLimit.lastRequest, oneDayAgoMs))
    .returning({ id: rateLimit.id });
  return {
    sessions: sessions.length,
    verifications: verifications.length,
    rateLimits: rateLimits.length,
  };
}

/**
 * Runs one task. An error of the task is logged with the name of the task and
 * the name of the error (no row data), and gives null: the other tasks still run.
 */
async function runTask<T>(name: string, task: () => Promise<T>): Promise<T | null> {
  try {
    return await task();
  } catch (error) {
    console.error(`maintenance: task ${name} failed: ${error instanceof Error ? error.name : typeof error}`);
    return null;
  }
}

/**
 * Runs the tasks of the maintenance job, each one independent of the others.
 * Returns the number of rows that each task changed (0 for a task that
 * failed), and the names of the tasks that failed.
 */
export async function runMaintenance(): Promise<{
  attempts: number;
  sessions: number;
  verifications: number;
  rateLimits: number;
  failed: string[];
}> {
  const attempts = await runTask("attempts", finishTimeEndedAttempts);
  const auth = await runTask("auth", deleteExpiredAuthRows);
  const failed = [...(attempts === null ? ["attempts"] : []), ...(auth === null ? ["auth"] : [])];
  return {
    attempts: attempts ?? 0,
    sessions: auth?.sessions ?? 0,
    verifications: auth?.verifications ?? 0,
    rateLimits: auth?.rateLimits ?? 0,
    failed,
  };
}
