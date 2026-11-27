const FALLBACK = "/exams";

// A backslash, or a control character: below U+0020, and U+007F.
// The URL parser removes tabs and line breaks and reads "\" as "/",
// thus such a value is refused before the parse (spec 7.8).
const UNSAFE = /[\\\u0000-\u001f\u007f]/;

/**
 * Returns the path, the query, and the hash of `next` if it is a path of
 * this origin. Returns "/exams" for all other values.
 */
export function safeNextPath(
  next: string | null | undefined,
  origin: string,
): string {
  if (typeof next !== "string") return FALLBACK;
  if (UNSAFE.test(next)) return FALLBACK;
  // Exactly one "/" at the start. "//host" is a URL of another host.
  if (!next.startsWith("/") || next.startsWith("//")) return FALLBACK;
  try {
    const base = new URL(origin);
    const url = new URL(next, base);
    if (url.origin !== base.origin) return FALLBACK;
    // Check the output too: the parser removes dot segments, thus
    // "/.//evil.example" or "/%2e%2e//evil.example" becomes "//evil.example",
    // which a browser reads as a URL of another host.
    const result = `${url.pathname}${url.search}${url.hash}`;
    if (!result.startsWith("/") || result.startsWith("//")) return FALLBACK;
    if (result.includes("\\")) return FALLBACK;
    return result;
  } catch {
    return FALLBACK;
  }
}
