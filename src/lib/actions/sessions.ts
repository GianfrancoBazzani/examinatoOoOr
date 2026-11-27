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
  const ended = await endSession(current.user.id, parsed.data);
  // Also with no deleted row: the row can have ended in a different way, and
  // the list of the page is then old.
  refresh();
  return { ok: ended };
}

/** Ends all sessions of the student other than the current session. */
export async function endOtherSessionsAction(): Promise<{ ok: boolean }> {
  const current = await getMutationSession();
  if (!current) return { ok: false };
  await endOtherSessions(current.user.id, current.sessionId);
  refresh();
  return { ok: true };
}
