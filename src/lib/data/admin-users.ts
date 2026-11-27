import "server-only";
import { eq } from "drizzle-orm";
import { db } from "@/lib/db/client";
import { user } from "@/lib/db/schema";

// The data function of the support tool (spec 11.6, 12.4). Only src/lib/mcp
// imports this file.

/**
 * Finds the account of an email address. The address is trimmed and made
 * lowercase first: Better Auth stores email addresses in lowercase. Returns
 * the stored email address, or null if no account has it.
 */
export async function adminFindUserEmail(email: string): Promise<string | null> {
  const normalized = email.trim().toLowerCase();
  if (normalized === "") return null;
  const rows = await db.select({ email: user.email }).from(user).where(eq(user.email, normalized)).limit(1);
  return rows[0]?.email ?? null;
}
