"use server";

import { refresh } from "next/cache";
import { z } from "zod";
import { getMutationSession } from "@/lib/auth/session";
import { setLeaderboardEntry } from "@/lib/data/leaderboard";
import { examSlugSchema } from "@/lib/exam/schema";

const inputSchema = z.object({ slug: examSlugSchema, on: z.boolean() });

/**
 * The switch of spec 17.1: makes or deletes the leaderboard entry of the
 * signed-in student. The data function makes an entry only with a finished
 * attempt. `on` is always the state that the database has after the action.
 */
export async function setLeaderboardEntryAction(slug: string, on: boolean): Promise<{ ok: boolean; on: boolean }> {
  const parsed = inputSchema.safeParse({ slug, on });
  // A request that is not valid changes nothing: the switch stays where it was.
  if (!parsed.success) return { ok: false, on: !on };
  const session = await getMutationSession();
  if (!session) return { ok: false, on: !parsed.data.on };
  const result = await setLeaderboardEntry(session.user.id, parsed.data.slug, parsed.data.on);
  if (result.ok) refresh();
  return { ok: result.ok, on: result.on };
}
