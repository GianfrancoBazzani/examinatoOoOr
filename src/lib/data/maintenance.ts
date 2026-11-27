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

/** Runs the tasks of the maintenance job. Returns the number of rows that each task changed. */
export async function runMaintenance(): Promise<{
  attempts: number;
  sessions: number;
  verifications: number;
  rateLimits: number;
}> {
  const attempts = await finishTimeEndedAttempts();
  const auth = await deleteExpiredAuthRows();
  return { attempts, ...auth };
}
