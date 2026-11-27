// The rule of the display name (spec 11.4). A pure function: the `before` hook
// of Better Auth and the forms use it.

const message = "The display name must have 2 to 40 characters.";

// Control and format characters (for example a zero-width space) are
// invisible: a name of only these characters shows as blank on a leaderboard.
const invisible = /[\p{Cc}\p{Cf}]/gu;

/** The returned `name` is the cleaned value: no invisible characters, trimmed. */
export function checkDisplayName(
  value: unknown,
): { ok: true; name: string } | { ok: false; message: string } {
  if (typeof value !== "string") return { ok: false, message };
  const name = value.replace(invisible, "").trim();
  if (name.length < 2 || name.length > 40) return { ok: false, message };
  return { ok: true, name };
}
