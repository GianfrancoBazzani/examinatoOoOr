"use server";

import { redirect } from "next/navigation";
import { z } from "zod";
import { runnerPath } from "@/lib/attempt-api";
import { getMutationSession } from "@/lib/auth/session";
import { startAttempt } from "@/lib/data/attempts";

// The slug rule of the exam document. A slug that breaks it names no exam.
const slugSchema = z
  .string()
  .min(3)
  .max(64)
  .regex(/^[a-z0-9]+(-[a-z0-9]+)*$/);

/**
 * Starts an attempt (spec 14.2), or opens the attempt in progress. On success
 * it redirects to the runner and does not return.
 */
export async function startAttemptAction(
  slug: string,
): Promise<{ ok: false; reason: "signed_out" | "not_found" | "closed" | "no_attempts_left" }> {
  const parsed = slugSchema.safeParse(slug);
  if (!parsed.success) return { ok: false, reason: "not_found" };
  const session = await getMutationSession();
  if (!session) return { ok: false, reason: "signed_out" };
  const result = await startAttempt(session.user.id, parsed.data);
  if (!result.ok) return { ok: false, reason: result.reason };
  redirect(runnerPath(parsed.data, result.attemptId));
}
