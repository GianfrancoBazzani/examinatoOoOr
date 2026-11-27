import "server-only";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { cache } from "react";
import { auth } from "./auth";

export type SessionUser = { id: string; name: string; email: string };
export type AppSession = { sessionId: string; user: SessionUser };

async function readSession(disableRefresh: boolean): Promise<AppSession | null> {
  const result = await auth.api.getSession({
    headers: await headers(),
    query: disableRefresh ? { disableRefresh: true } : undefined,
  });
  if (!result) return null;
  // The small object only. It never contains the token.
  return {
    sessionId: result.session.id,
    user: {
      id: result.user.id,
      name: result.user.name,
      email: result.user.email,
    },
  };
}

/**
 * For Server Components. It does not renew the session: a Server Component
 * cannot write the cookie (Better Auth issue 9776, spec 11.3).
 */
export const getPageSession: () => Promise<AppSession | null> = cache(() =>
  readSession(true),
);

/**
 * For Server Components. Redirects to /sign-in when there is no session, also
 * when the cookie is present but the session ended. `next` is the path of the
 * page (a path of this app): the sign-in then opens that page again.
 */
export async function requirePageUser(next?: string): Promise<AppSession> {
  const session = await getPageSession();
  if (!session) redirect(next ? `/sign-in?next=${encodeURIComponent(next)}` : "/sign-in");
  return session;
}

/** For Server Actions and Route Handlers. It can renew the session. */
export function getMutationSession(): Promise<AppSession | null> {
  return readSession(false);
}
