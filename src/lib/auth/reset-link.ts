import { AsyncLocalStorage } from "node:async_hooks";

// The reset link of the MCP tool (spec 11.6). The app has no email service:
// `sendResetPassword` of the Better Auth configuration gives the URL to the
// tool call that started the reset, through this store. With no store, the
// URL goes nowhere. Nothing here writes a URL or a token to a log.
//
// No "server-only": auth.ts imports this file, and the command line tool of
// Better Auth loads auth.ts.

/** A reset link works for 24 hours (spec 11.2). */
export const RESET_LINK_SECONDS = 86_400;

const WAIT_MS = 10_000;

export const resetLinkStore = new AsyncLocalStorage<{ deliver: (url: string) => void }>();

/**
 * Asks Better Auth for a reset link and waits for the URL that it gives to
 * `sendResetPassword`. Better Auth can call that function after `requestReset`
 * returns, thus this function waits a maximum of 10 seconds. Returns null if
 * `requestReset` fails or no URL comes. Never throws.
 */
export async function createPasswordResetLink(
  email: string,
  requestReset: (email: string) => Promise<unknown>,
): Promise<{ url: string; expiresAt: string } | null> {
  const requestedAt = Date.now();
  let deliver: (url: string) => void = () => {};
  // Only the first call resolves the promise. A later call has no effect.
  const delivered = new Promise<string>((resolve) => {
    deliver = resolve;
  });
  let timer: ReturnType<typeof setTimeout> | undefined;
  try {
    try {
      await resetLinkStore.run({ deliver }, () => requestReset(email));
    } catch {
      return null;
    }
    const timeout = new Promise<null>((resolve) => {
      timer = setTimeout(() => resolve(null), WAIT_MS);
    });
    const url = await Promise.race([delivered, timeout]);
    if (url === null) return null;
    return { url, expiresAt: new Date(requestedAt + RESET_LINK_SECONDS * 1000).toISOString() };
  } finally {
    clearTimeout(timer);
  }
}
