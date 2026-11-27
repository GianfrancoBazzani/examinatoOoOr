"use server";

import { refresh } from "next/cache";
import { z } from "zod";
import { getMutationSession } from "@/lib/auth/session";
import { endOtherSessions, endSession } from "@/lib/data/sessions";

const sessionRowIdSchema = z.string().min(1).max(200);

/** Ends one other session of the student. The "Sign out" button ends the current session. */
export async function endSessionAction(sessionRowId: string): Promise<{ ok: boolean }> {
  const parsed = sessionRowIdSchema.safeParse(sessionRowId);
  if (!parsed.success) return { ok: false };
  const current = await getMutationSession();
  if (!current) return { ok: false };
  if (parsed.data === current.sessionId) return { ok: false };
  // The DELETE has the condition user_id = <session user>: the id of a row
  // of a different student deletes nothing.
  await endSession(current.user.id, parsed.data);
  // Also with no deleted row the answer is ok: the session can have ended in
  // a different way (for example from a different device), and then it is
  // gone from the new list. A row of a different student and a missing row
  // give the same answer, thus no id can be probed.
  refresh();
  return { ok: true };
}

/** Ends all sessions of the student other than the current session. */
export async function endOtherSessionsAction(): Promise<{ ok: boolean }> {
  const current = await getMutationSession();
  if (!current) return { ok: false };
  await endOtherSessions(current.user.id, current.sessionId);
  refresh();
  return { ok: true };
}
