import "server-only";
import type { McpServer } from "@modelcontextprotocol/server";
import { z } from "zod";
import { auth } from "@/lib/auth/auth";
import { createPasswordResetLink } from "@/lib/auth/reset-link";
import { adminFindUserEmail } from "@/lib/data/admin-users";
import { logged, toolError, toolResult } from "@/lib/mcp/result";

// The support tool of the admin MCP server (spec 11.6 and 12.4). A reset link
// gives access to an account: the log line of a call has only the tool, the
// result, and the duration. It never has the URL, the token, or the email
// address.

export function registerSupportTools(server: McpServer, context: { origin: string }): void {
  const linkPrefix = `${context.origin}/api/auth/reset-password/`;

  server.registerTool(
    "create_password_reset_link",
    {
      title: "Create a password reset link",
      description:
        "Makes a password reset link for the account of an email address, for a student who forgot the password. Returns the URL, the time when it expires, and the email address of the account. The link works one time and for 24 hours. The link gives access to the account: send it only to the email address of the account, and to no other address or person. If no account has the address, the tool returns an error and makes no link.",
      inputSchema: z.object({
        email: z
          .string()
          .min(1)
          .max(320)
          .describe("The email address of the account. Capital letters and spaces at the start and the end are permitted."),
      }),
      outputSchema: z.object({
        url: z.string().describe("The reset link. It works one time. Send it only to the email address of the account."),
        expiresAt: z.string().describe("The time when the link stops working, as ISO 8601 text in UTC."),
        email: z.string().describe("The email address of the account, as stored."),
      }),
      annotations: { destructiveHint: false },
    },
    ({ email }) =>
      // No slug: the email address does not go to the log.
      logged("create_password_reset_link", undefined, async () => {
        const storedEmail = await adminFindUserEmail(email);
        if (storedEmail === null) {
          return toolError("No account has this email address. Ask the student for the email address of the account.");
        }
        const link = await createPasswordResetLink(storedEmail, (e) =>
          auth.api.requestPasswordReset({ body: { email: e, redirectTo: "/reset-password" } }),
        );
        if (link === null) return toolError("The app did not make a reset link. Try again.");
        // The message does not contain the URL.
        if (!link.url.startsWith(linkPrefix)) {
          return toolError("The app made a reset link with an incorrect address. Set BETTER_AUTH_URL.");
        }
        return toolResult({ url: link.url, expiresAt: link.expiresAt, email: storedEmail });
      }),
  );
}
