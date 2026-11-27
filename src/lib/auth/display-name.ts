// The rule of the display name (spec 11.4). A pure function: the `before` hook
// of Better Auth uses it for /sign-up/email and /update-user.

const message = "The display name must have 2 to 40 characters.";

// Removed from the stored name: control characters and the bidi controls
// (U+202A to U+202E, U+2066 to U+2069). ZWNJ and ZWJ stay: Persian and Indic
// names and emoji sequences need them.
const removed = /[\p{Cc}\u202A-\u202E\u2066-\u2069]/gu;

// Not visible: format characters, default ignorable code points (for example
// the Hangul fillers), the braille blank, and white space. A name of only
// these characters shows as blank on a public leaderboard.
const invisible = /[\p{Cc}\p{Cf}\p{Default_Ignorable_Code_Point}\u2800\s]/gu;

/** The returned `name` is the stored value: no control or bidi characters, trimmed. */
export function checkDisplayName(
  value: unknown,
): { ok: true; name: string } | { ok: false; message: string } {
  if (typeof value !== "string") return { ok: false, message };
  const name = value.replace(removed, "").trim();
  if (name.length < 2 || name.length > 40) return { ok: false, message };
  const visible = [...name.replace(invisible, "")].length;
  if (visible < 2) return { ok: false, message };
  return { ok: true, name };
}
