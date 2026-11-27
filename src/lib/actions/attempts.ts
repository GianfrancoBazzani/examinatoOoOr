"use server";

import { refresh } from "next/cache";
import { redirect } from "next/navigation";
import { runnerPath } from "@/lib/attempt-api";
import { getMutationSession } from "@/lib/auth/session";
import { startAttempt } from "@/lib/data/attempts";
import { examSlugSchema } from "@/lib/exam/schema";

/**
 * Starts an attempt (spec 14.2), or opens the attempt in progress. On success
 * it redirects to the runner and does not return.
 */
export async function startAttemptAction(
  slug: string,
): Promise<{ ok: false; reason: "signed_out" | "not_found" | "closed" | "no_attempts_left" }> {
  // A slug that breaks the rule of the exam document names no exam.
  const parsed = examSlugSchema.safeParse(slug);
  if (!parsed.success) return { ok: false, reason: "not_found" };
  const session = await getMutationSession();
  if (!session) return { ok: false, reason: "signed_out" };
  const result = await startAttempt(session.user.id, parsed.data);
  if (!result.ok) {
    // The start can change data before it fails: it finishes an attempt that
    // is "Time ended" first (spec 14.2). The page renders again (spec 7.5).
    refresh();
    return { ok: false, reason: result.reason };
  }
  redirect(runnerPath(parsed.data, result.attemptId));
}
