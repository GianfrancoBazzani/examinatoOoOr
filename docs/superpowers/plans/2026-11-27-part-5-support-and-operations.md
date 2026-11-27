# Part 5: Support and Operations Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** The owner can help a student who forgot the password, and has the operation rules in the README.

**Architecture:** The app has no email service. The MCP tool `create_password_reset_link` asks Better Auth for a reset token through `auth.api.requestPasswordReset`. The `sendResetPassword` function of the configuration sends no email: it gives the URL back to the tool through an `AsyncLocalStorage`. The page `/reset-password` sets the new password with the token.

**Tech Stack:** Next.js 16.4.6, `better-auth` 1.7.28, `mcp-handler` 2.4.0, `zod` 4.6.7, `node:async_hooks`.

**Spec:** `docs/superpowers/specs/2026-11-27-examinatooooor-app-design.md`. This plan is part 5 of its section 22. "Spec 11.6" means section 11.6 of that file. "STYLE 11.9" means section 11.9 of `STYLE.md`.

**Needs:** Part 2 is complete. This part does not depend on part 3 or part 4.

## Global Constraints

- Do the work on a branch named `feat/support-ops`, made from `feat/leaderboard` (part 4). If part 4 is not complete, make it from the newest complete branch of the chain, and the later parts then start from `feat/support-ops`.
- Use `pnpm` only. This part adds no package.
- Before you write Next.js code, read the relevant guide in `node_modules/next/dist/docs/` (rule of `AGENTS.md`).
- Before you use an API name of Better Auth, find it in the documentation or the types of the installed version. If a name is different, use the installed name and keep the behavior of the spec.
- A reset link gives access to an account. The code never writes a reset link or a reset token to a log. Keep the `verboseLogs` option of `mcp-handler` off: with it, the result of the tool goes to the log.
- The HTTP path `/request-password-reset` stays disabled. Only the MCP tool can start a reset.
- A reset link works one time and for 24 hours. A reset ends all sessions of the account.
- Obey the layer rules of spec 7.4 and the Next.js rules of spec 7.5. After a password reset, the app makes a full page load.
- Use only the tokens, classes, and recipes of `STYLE.md`.
- **Tests are minimal** (spec 21). This plan adds no test file. Each behavior has a check by hand.
- Do not add `IDEAS.md` to a commit.
- Checks before each commit: `pnpm test && pnpm lint && pnpm build`.

## Review Focus

1. A reset link that the student uses a second time: the page shows "This link is not valid. Ask for a new link." Check by hand in Task 4.
2. An email address with capital letters or with spaces at its start and its end: the tool finds the account. Code rule in Task 1, check by hand in Task 4.
3. An email address with no account: the tool returns an error, and it makes no row in `verification`. Check by hand in Task 4.
4. A direct `POST` request to `/api/auth/request-password-reset`: the status is 404. Check by hand in Task 4.
5. The log line of the tool: it has the tool name, the result, and the duration. It has no URL, no token, and no email address. Check by hand in Task 4.

---

### Task 1: Reset link and the MCP tool

**Files:**
- Create: `src/lib/auth/reset-link.ts`, `src/lib/data/admin-users.ts`, `src/lib/mcp/support-tools.ts`
- Modify: `src/lib/auth/auth.ts`, `src/app/api/mcp/route.ts`

**Interfaces:**
- Consumes: `auth`, `db` of part 1. `toolResult`, `toolError`, `logToolCall` of part 2.
- Produces:

```ts
// src/lib/auth/reset-link.ts (no server-only, because auth.ts imports it and the command line tool loads auth.ts)
export const RESET_LINK_SECONDS = 86_400; // auth.ts uses it for resetPasswordTokenExpiresIn
export const resetLinkStore: AsyncLocalStorage<{ deliver: (url: string) => void }>;
export function createPasswordResetLink(email: string, requestReset: (email: string) => Promise<unknown>):
  Promise<{ url: string; expiresAt: string } | null>;
// It makes a promise that the first deliver call resolves. Later calls have no effect.
// It runs `await resetLinkStore.run({ deliver }, () => requestReset(email))`. If requestReset rejects, it returns null immediately.
// If not, it waits for the URL for a maximum of 10 seconds, and returns null after that time. It clears the timer in `finally`. It never throws.

// src/lib/data/admin-users.ts (server-only; only src/lib/mcp imports it)
export function adminFindUserEmail(email: string): Promise<string | null>; // trims and makes lowercase, then finds the user. Returns the stored email address

// src/lib/mcp/support-tools.ts
export function registerSupportTools(server: McpServer, context: { origin: string }): void;
```

- [ ] **Step 1: Connect `sendResetPassword` to the store** (spec 11.6)

- In `src/lib/auth/auth.ts`, add `emailAndPassword.sendResetPassword`: a function that calls `resetLinkStore.getStore()?.deliver(url)`. It sends no email, writes no log, and never throws. With no store, it does nothing: a reset that did not start in the tool gives no link.
- `auth.ts` uses `RESET_LINK_SECONDS` for `resetPasswordTokenExpiresIn`.
- Better Auth can call this function after `requestPasswordReset` returns. Thus `createPasswordResetLink` makes a promise that `deliver` resolves, runs `requestReset` in `resetLinkStore.run(…)`, and then waits for the promise with a time limit of 10 seconds.
- `expiresAt` is the time of the request plus `RESET_LINK_SECONDS`, as ISO text.
- The Better Auth configuration changed. Make its schema again (`pnpm dlx auth@latest generate …`, the command of part 1). Expected: `src/lib/db/auth-schema.ts` has no change, and `pnpm db:generate` makes no new migration.

- [ ] **Step 2: Implement the tool `create_password_reset_link`** (spec 12.4)

- Title: "Create a password reset link". Input: `email`, with the schema `z.string().min(1).max(320)`. Do not use an email format check: `adminFindUserEmail` removes the spaces first. Output: `url`, `expiresAt`, and `email`. Annotations: none (it writes).
- Steps of the handler:
  1. `adminFindUserEmail(email)`. Null: `toolError` with "No account has this email address. Ask the student for the email address of the account."
  2. `createPasswordResetLink(storedEmail, (e) => auth.api.requestPasswordReset({ body: { email: e, redirectTo: "/reset-password" } }))`. Null: `toolError` with "The app did not make a reset link. Try again."
  3. If `url` does not start with `<context.origin>/api/auth/reset-password/`: `toolError` with "The app made a reset link with an incorrect address. Set BETTER_AUTH_URL." The message does not contain the URL.
  4. `toolResult({ url, expiresAt, email: storedEmail })`.
- The description of the tool says: the link works one time and for 24 hours; the owner must send it only to the email address of the account; the link gives access to the account.
- `logToolCall` gets only the tool name, the result, and the duration. The handler calls it in a `finally` block, thus a thrown error also makes a log line.
- `src/app/api/mcp/route.ts`: also call `registerSupportTools`. The server now has eight tools.

- [ ] **Step 3: Check the tool by hand**

Run `pnpm dev`. Call the tool with `tools/call` for the email address of a test account.
Expected: a URL of the form `http://localhost:3000/api/auth/reset-password/<token>?callbackURL=…`, and a time that is 24 hours later. The table `verification` has one new row, and its identifier is not the token in plain text.

- [ ] **Step 4: Run the checks and commit**

Run: `pnpm test && pnpm lint && pnpm build`

```bash
git add -A -- ':!IDEAS.md'
git commit -m "feat: add the reset link tool"
```

---

### Task 2: Page `/reset-password`

**Files:**
- Create: `src/app/(auth)/reset-password/page.tsx`, `src/components/auth/reset-password-form.tsx`

**Interfaces:**
- Consumes: `authClient`, `Field`, `Button`, `Banner`, the layout of the auth pages.

- [ ] **Step 1: Build the page** (spec 11.6)

- The form is a Client Component below `<Suspense>`. It reads `token` and `error` from the address with `useSearchParams`.
- With no `token`, or with an `error` value: the page shows only a `Banner` with the tone `danger` and the title "This link is not valid. Ask for a new link.", and a link "Back to sign in".
- With a `token`: the title "Set a new password", one field "New password" (`type="password"`, `autoComplete="new-password"`, help "8 to 128 characters."), and the button "Save password".
- The button calls `authClient.resetPassword({ newPassword, token })`.
- Success: `window.location.href = "/sign-in"` (full page load). The student signs in with the new password.
- An error of the token: the banner "This link is not valid. Ask for a new link." An error of the password length: the message of the server.
- The proxy does not match this page. The page reads no session.

- [ ] **Step 2: Run the checks and commit**

Run: `pnpm test && pnpm lint && pnpm build`

```bash
git add -A -- ':!IDEAS.md'
git commit -m "feat: add the reset-password page"
```

---

### Task 3: Operation rules in the README

**Files:**
- Modify: `README.md`

- [ ] **Step 1: Add the sections**

| Section | Content |
| --- | --- |
| Reset a password | The nine steps of spec 11.6, from the point of view of the owner. The warning: the result of the tool stays in the records of the agent, thus keep those records private. A note: the request log of Vercel shows the path of a used link for 1 hour, and only the owner can read that log |
| Backups | Spec 20.7: Supabase Free has no backups. The command `pg_dump "$POSTGRES_URL_NON_POOLING" --no-owner --format=custom --file=backup-$(date +%F).dump`. Before the command, load the values of Supabase (`vercel env pull .env.local`, then `set -a; source .env.local; set +a`), and make sure that the host is the session pooler of Supabase on port 5432, not `localhost`. Use a `pg_dump` whose major version is equal to or later than the Postgres version of Supabase. Make a dump before and after an important exam, and before each migration. The dump contains password hashes and session rows: keep the file in a safe place, and not in git |
| Migrations | Extend the migration text of part 1. Do not write a second section. Spec 20.6: the scripts, and the rule "add a column first, deploy, and remove an old column in a later migration". Spec 20.1: one database serves all environments, thus use a test account for local work and make a dump before each migration |
| Operation rules | The four rules of spec 20.8: a deployment during an exam, a change of the MCP token, the deletion of an account, and a change of a display name |
| Limits of the free plans | The table of spec 20.7 |
| Maintenance job | Spec 20.5: what the job does, and that a Cron Job of Vercel one time each day replaces the schedule if Vercel Schedules is not available |

Use the style of the other sections of the README: short sentences, and exact commands.

- [ ] **Step 2: Commit**

```bash
git add README.md
git commit -m "docs: add the operation rules and the backup steps"
```

---

### Task 4: Check by hand

This task has no code. It is the check of spec 21.3 for part 5.

- [ ] **Step 1:** Sign in as a test student in two browsers (or with two cookie files).
- [ ] **Step 2:** Call `create_password_reset_link` with the email address in capital letters and with a space at its end. Expected: a URL, and the `email` of the result is the stored address (Review Focus 2).
- [ ] **Step 3:** Open the URL in a third browser (or with a third cookie file). Expected: the address changes to `/reset-password?token=…`. Type a new password and save. Expected: the sign-in page opens. Do not sign in yet.
- [ ] **Step 4:** Load `/exams` in the two browsers of Step 1. Expected: each one shows the sign-in form, because the reset ended all sessions. Then, in the third browser, sign in with the old password: it does not work. Sign in with the new password: it works.
- [ ] **Step 5:** Open the URL a second time. Expected: the address is `/reset-password?error=…`, and the page shows only "This link is not valid. Ask for a new link." Then open `/reset-password?token=<the used token>` directly and save a password. Expected: the same banner (Review Focus 1).
- [ ] **Step 6:** Call the tool with an email address that has no account. Expected: an error, and `select count(*) from verification` did not change (Review Focus 3).
- [ ] **Step 7:** Run `curl -s -o /dev/null -w '%{http_code}\n' -X POST http://localhost:3000/api/auth/request-password-reset -H 'content-type: application/json' -d '{"email":"t1@example.com"}'`. Expected: `404` (Review Focus 4). Run the same request for each other path of the installed Better Auth version that can start a reset (for example `/api/auth/forget-password`, if it exists). Expected: `404` for each one. If a path answers, add it to `disabledPaths`.
- [ ] **Step 8:** Read the terminal of `pnpm dev`. Expected: the JSON line of `logToolCall` contains no URL, no token, and no email address (Review Focus 5). The request lines of Next.js show the path of the link. Those lines come from the platform, not from the code of the app.
- [ ] **Step 9:** If a step fails, correct the code, run `pnpm test && pnpm lint && pnpm build`, and commit the correction.
