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
 * returns. The limit of 10 seconds starts before the call of `requestReset`
 * and covers the call and the wait. Returns null if `requestReset` fails or no
 * URL comes in time. Never throws.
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
  const timeout = new Promise<null>((resolve) => {
    timer = setTimeout(() => resolve(null), WAIT_MS);
  });
  try {
    const requested = resetLinkStore.run({ deliver }, () => requestReset(email));
    // A rejection after the timeout must not be unhandled.
    requested.catch(() => {});
    const reachedServer = await Promise.race([requested.then(() => true), timeout]);
    if (reachedServer === null) return null;
    const url = await Promise.race([delivered, timeout]);
    if (url === null) return null;
    return { url, expiresAt: new Date(requestedAt + RESET_LINK_SECONDS * 1000).toISOString() };
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}
