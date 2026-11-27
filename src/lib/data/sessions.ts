import "server-only";
import { and, desc, eq, gt, ne, sql } from "drizzle-orm";
import { db } from "@/lib/db/client";
import { session } from "@/lib/db/schema";

// The session rows of one student (spec 11.5). The functions never return a
// token or an IP address.

export type SessionRow = { id: string; createdAt: string; userAgent: string | null; current: boolean };

// The time columns of the auth tables are `timestamp` without time zone and hold UTC values.
const notExpired = gt(session.expiresAt, sql`(now() at time zone 'utc')`);

/** The sessions that are not expired, newest first. */
export async function listSessions(userId: string, currentSessionId: string): Promise<SessionRow[]> {
  const rows = await db
    .select({ id: session.id, createdAt: session.createdAt, userAgent: session.userAgent })
    .from(session)
    .where(and(eq(session.userId, userId), notExpired))
    .orderBy(desc(session.createdAt));
  return rows.map((row) => ({
    id: row.id,
    createdAt: row.createdAt.toISOString(),
    userAgent: row.userAgent,
    current: row.id === currentSessionId,
  }));
}

/** Deletes one session row of the student. False if the student has no row with this id. */
export async function endSession(userId: string, sessionRowId: string): Promise<boolean> {
  const deleted = await db
    .delete(session)
    .where(and(eq(session.id, sessionRowId), eq(session.userId, userId)))
    .returning({ id: session.id });
  return deleted.length > 0;
}

/** Deletes all session rows of the student other than the current session. Returns the number. */
export async function endOtherSessions(userId: string, currentSessionId: string): Promise<number> {
  const deleted = await db
    .delete(session)
    .where(and(eq(session.userId, userId), ne(session.id, currentSessionId)))
    .returning({ id: session.id });
  return deleted.length;
}
