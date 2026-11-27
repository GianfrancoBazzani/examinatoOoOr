// The rule of the display name (spec 11.4). A pure function: the `before` hook
// of Better Auth and the forms use it.

const message = "The display name must have 2 to 40 characters.";

export function checkDisplayName(
  value: unknown,
): { ok: true; name: string } | { ok: false; message: string } {
  if (typeof value !== "string") return { ok: false, message };
  const name = value.trim();
  if (name.length < 2 || name.length > 40) return { ok: false, message };
  return { ok: true, name };
}
