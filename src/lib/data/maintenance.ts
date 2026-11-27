import "server-only";
import { lt, sql } from "drizzle-orm";
import { db } from "@/lib/db/client";
import { rateLimit, session, verification } from "@/lib/db/schema";

// The deletions of the maintenance job (spec 20.5, task 2). Each statement is
// safe to run two times: a second run finds no row and deletes nothing.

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
