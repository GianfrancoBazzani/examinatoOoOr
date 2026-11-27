import { createHash, timingSafeEqual } from "node:crypto";

// Pure: this file imports only node:crypto, because the unit test imports it.
// The maintenance job uses it for CRON_SECRET, and the MCP server of part 2
// for its token.

function digest(value: string): Buffer {
  return createHash("sha256").update(value, "utf8").digest();
}

/**
 * True only if `secret` has `minLength` characters or more and `header` is
 * exactly "Bearer <secret>". It compares the SHA-256 digests with
 * timingSafeEqual, thus the time does not depend on the length or the content
 * of the values. It never throws.
 */
export function bearerMatches(header: string | null, secret: string | undefined, minLength: number): boolean {
  try {
    // An empty secret never passes, also with a minLength of 0 or NaN.
    if (typeof secret !== "string" || secret.length === 0 || !(secret.length >= minLength)) return false;
    if (typeof header !== "string") return false;
    return timingSafeEqual(digest(header), digest(`Bearer ${secret}`));
  } catch {
    return false;
  }
}
