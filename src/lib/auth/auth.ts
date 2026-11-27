import { waitUntil } from "@vercel/functions";
import { betterAuth } from "better-auth";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import { APIError, createAuthMiddleware } from "better-auth/api";
import { nextCookies } from "better-auth/next-js";
import { eq } from "drizzle-orm";
import { db } from "../db/client";
import { verification } from "../db/schema";
import { env } from "../env";
import { checkDisplayName } from "./display-name";
import { RESET_LINK_SECONDS, resetLinkStore } from "./reset-link";

// Only server files import this file. It does not import "server-only",
// because the command line tool of Better Auth loads it. For the same reason
// it uses relative imports.

/**
 * Deletes all reset links of an account: the `verification` rows whose
 * `value` is the id of the user. The identifier is hashed, thus `value` is
 * the key. Reset tokens are the only verification rows of this app. Never
 * throws: the password change already succeeded, and an error here must not
 * change its answer.
 *
 * This file already holds the database client for the adapter. Thus this
 * query is the accepted exception to the rule that only `src/lib/data` uses
 * the client (spec 7.4).
 */
async function endResetLinks(userId: string): Promise<void> {
  try {
    await db.delete(verification).where(eq(verification.value, userId));
  } catch (error) {
    console.error(
      `auth: the reset links of an account were not deleted: ${error instanceof Error ? error.name : typeof error}`,
    );
  }
}

export const auth = betterAuth({
  database: drizzleAdapter(db, { provider: "pg" }),
  secret: env.BETTER_AUTH_SECRET,
  baseURL: env.BETTER_AUTH_URL,
  emailAndPassword: {
    enabled: true,
    minPasswordLength: 8,
    maxPasswordLength: 128,
    autoSignIn: true,
    resetPasswordTokenExpiresIn: RESET_LINK_SECONDS,
    revokeSessionsOnPasswordReset: true,
    // No email (spec 11.6): the URL goes back to the MCP tool that started the
    // reset. With no store, the URL goes nowhere. Never log the URL or the token.
    sendResetPassword: async ({ url }) => {
      resetLinkStore.getStore()?.deliver(url);
    },
    // A reset stops all other reset links of the account (spec 11.6).
    onPasswordReset: async ({ user }) => {
      await endResetLinks(user.id);
    },
  },
  verification: {
    storeIdentifier: "hashed",
  },
  session: {
    expiresIn: 604800,
    updateAge: 86400,
    cookieCache: { enabled: false },
  },
  // On by default only in production.
  rateLimit: {
    storage: "database",
    customRules: {
      "/sign-in/email": { window: 60, max: 60 },
      "/sign-up/email": { window: 3600, max: 300 },
    },
  },
  advanced: {
    backgroundTasks: { handler: waitUntil },
  },
  hooks: {
    // The rule of the display name (spec 11.4). It applies to HTTP requests
    // and to calls through `auth.api`.
    before: createAuthMiddleware(async (ctx) => {
      const body: unknown = ctx.body;
      const hasName =
        typeof body === "object" && body !== null && "name" in body;
      if (
        ctx.path !== "/sign-up/email" &&
        !(ctx.path === "/update-user" && hasName)
      ) {
        return;
      }
      const result = checkDisplayName(hasName ? body.name : undefined);
      if (!result.ok) {
        throw new APIError("BAD_REQUEST", { message: result.message });
      }
      return { context: { body: { ...(body as object), name: result.name } } };
    }),
    // A change of the password in the profile also stops all reset links of
    // the account (spec 11.6). The session middleware of /change-password
    // puts the session in the context.
    after: createAuthMiddleware(async (ctx) => {
      if (ctx.path !== "/change-password") return;
      const userId = ctx.context.session?.user.id;
      if (!userId || ctx.context.returned instanceof Error) return;
      await endResetLinks(userId);
    }),
  },
  // The app uses only /sign-up/email, /sign-in/email, /sign-out, /update-user,
  // /change-password, /reset-password, /reset-password/:token, /ok, and
  // /error. The pages read the session through `auth.api`, thus /get-session
  // is off too: its answer contains the session token.
  disabledPaths: [
    "/account-info",
    "/change-email",
    "/delete-user",
    "/delete-user/callback",
    "/get-access-token",
    "/get-session",
    "/link-social",
    "/list-accounts",
    "/list-sessions",
    "/refresh-token",
    "/request-password-reset",
    "/revoke-other-sessions",
    "/revoke-session",
    "/revoke-sessions",
    "/send-verification-email",
    "/sign-in/social",
    "/unlink-account",
    "/update-session",
    "/verify-email",
    "/verify-password",
  ],
  // nextCookies must be the last plugin.
  plugins: [nextCookies()],
});
