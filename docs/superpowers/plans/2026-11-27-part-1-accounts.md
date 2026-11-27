# Part 1: Accounts Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** A student can sign up, sign in, sign out, and use the profile page. The pages for students need a session.

**Architecture:** One `pg` pool and one Drizzle client talk to Postgres. Better Auth keeps accounts and sessions in the same database. A proxy makes the fast cookie check, and the session functions make the real check. The profile reads and ends sessions through the data access layer. One maintenance endpoint removes expired rows.

**Tech Stack:** Next.js 16.4.6 (Cache Components), React 19.3, `better-auth` 1.7.28, `pg` 8.23.1, `drizzle-orm` 0.45.4, `drizzle-kit` 0.31.11, `zod` 4.6.7, `@vercel/functions` 3.11.4, `server-only` 0.0.1, Vitest.

**Spec:** `docs/superpowers/specs/2026-11-27-examinatooooor-app-design.md`. This plan is part 1 of its section 22. "Spec 11.2" means section 11.2 of that file. "STYLE 11.1" means section 11.1 of `STYLE.md`.

**Needs:** Part 0 is complete (`docs/superpowers/plans/2026-11-27-style-foundation-and-app-shell.md`).

## Global Constraints

- Do the work on a branch named `feat/accounts`, made from the branch of part 0.
- Use `pnpm` only. Install each package with the exact version of the Tech Stack line (`pnpm add -E`). Do not change the versions of `next`, `react`, `react-dom`, or `tailwindcss`. Do not change `cacheComponents` or `partialPrefetching`.
- Before you write Next.js code, read the relevant guide in `node_modules/next/dist/docs/` (rule of `AGENTS.md`). Read these guides one time before Task 2: `authentication-with-cache-components.md`, `migrating-to-cache-components.md`, `data-security.md`, `server-actions.md`.
- Better Auth changes fast. Before you use an API name of this plan, find it in the documentation or the types of the installed version. If a name is different, use the name of the installed version and keep the behavior of the spec.
- Obey the layer rules of spec 7.4 and the Next.js rules of spec 7.5. The most important: a Server Component reads the session only below a `<Suspense>` boundary; a layout does not read the session; a render never changes data; a route file exports no route segment config other than `maxDuration`.
- Each file in `src/lib/data/` and the file `src/lib/auth/session.ts` start with `import "server-only";`. The files `src/lib/env.ts`, `src/lib/db/client.ts`, and `src/lib/auth/auth.ts` do not import `server-only`, because the command line tools of Better Auth and Drizzle load them. Only server files import these three files.
- A function of the data access layer that reads or writes the data of a student has `userId` as its first parameter. The caller passes only the id that a session function returned.
- No environment variable has the prefix `NEXT_PUBLIC_`.
- Use only the tokens, classes, and recipes of `STYLE.md`. Do not use the `dark:` variant. Icons come from `@phosphor-icons/react` (`/ssr` in a Server Component).
- Each layout works at a width of 320px. Touch targets are 44px or more.
- UI texts that this plan does not give are short, plain English.
- **Tests are minimal** (spec 21). This plan adds two test files: the `next` path check and the bearer check. Do not add other tests. A behavior with no test has a check by hand in its task.
- Do not add `IDEAS.md` to a commit.
- Checks before each commit: `pnpm test && pnpm lint && pnpm build`.

## Review Focus

1. A session cookie whose session ended, on `/sign-in`: the page shows the form. It does not make a redirect loop between `/sign-in` and `/exams`. Check by hand in Task 8.
2. A `next` value that points to a different site (`//evil.com`, `/\evil.com`, `https://evil.com`, a control character): the app goes to `/exams`. Test in Task 3.
3. The id of a session row of a different student sent to the "end one session" action: no row is deleted. Code rule in Task 5: the `DELETE` has the condition `user_id = <session user>`.
4. A display name of only spaces, or of 41 characters, in a direct request to `/api/auth/update-user`: the server refuses it. Check with `curl` in Task 2.
5. `CRON_SECRET` is not set, and a request has the header `Authorization: Bearer undefined` or `Authorization: Bearer `: the maintenance endpoint refuses it. Test in Task 7.

---

### Task 1: Owner setup, database client, and environment

**Files:**
- Create: `src/lib/env.ts`, `src/lib/db/client.ts`, `src/lib/db/schema.ts`, `drizzle.config.ts`
- Modify: `README.md`, `package.json`, `.gitignore`

**Interfaces:**
- Produces:

```ts
// src/lib/env.ts
export function parseEnv(source: Record<string, string | undefined>): Env; // throws an Error that names the variable
export const env: Env; // parseEnv(process.env)
export type Env = {
  POSTGRES_URL: string;               // necessary
  POSTGRES_URL_NON_POOLING?: string;
  POSTGRES_CA_CERT?: string;          // PEM text of the CA certificate of Supabase
  BETTER_AUTH_SECRET: string;         // necessary, 32 characters or more
  BETTER_AUTH_URL?: string;
  MCP_ADMIN_TOKEN?: string;
  CRON_SECRET?: string;
};

// src/lib/db/client.ts
export const pool: import("pg").Pool;
export const db: NodePgDatabase<typeof schema>;
export type Tx = Parameters<Parameters<typeof db.transaction>[0]>[0];
```

- [ ] **Step 1: Write the setup of the owner into `README.md`**

Replace the scaffold text of `README.md`. Write a section "First setup" with steps 1 to 7 of spec 20.3 and the two notes below its table (a change of a variable has an effect only after a new deployment; after the first deployment, check that `GET /api/auth/ok` answers), with exact commands (`npm i -g vercel`, `vercel link`, `vercel env add … --type secret`, `vercel env pull .env.local`, `openssl rand -base64 32`). Add the table of variables of spec 20.2, with `POSTGRES_CA_CERT` (the PEM text of the CA certificate that the owner downloads from the database settings of Supabase; all environments). Add the rule of spec 20.6: the owner applies a migration by hand before the deployment that needs it.

Only the owner can do these steps. Do not wait for the owner. Continue with the local database of Step 2.

- [ ] **Step 2: Add a section "Local database" to `README.md`, and start the database**

```bash
initdb -D .local/pg -U postgres --auth=trust
pg_ctl -D .local/pg -o "-p 54329" -l .local/pg.log start
createdb -h localhost -p 54329 -U postgres examinatooooor
```

Add `.local/` to `.gitignore`. Create `.env.local` (git ignores it):

```
POSTGRES_URL=postgres://postgres@localhost:54329/examinatooooor
POSTGRES_URL_NON_POOLING=postgres://postgres@localhost:54329/examinatooooor
BETTER_AUTH_SECRET=<output of: openssl rand -base64 32>
BETTER_AUTH_URL=http://localhost:3000
CRON_SECRET=<output of: openssl rand -hex 16>
```

- [ ] **Step 3: Install the packages**

```bash
pnpm add -E better-auth@1.7.28 pg@8.23.1 drizzle-orm@0.45.4 zod@4.6.7 @vercel/functions@3.11.4 server-only@0.0.1
pnpm add -E -D drizzle-kit@0.31.11 @types/pg
```

Run `pnpm why zod`. Expected: one version of `zod` (spec 12.1).

- [ ] **Step 4: Implement `src/lib/env.ts`**

- One Zod schema. `POSTGRES_URL` is a URL. `BETTER_AUTH_SECRET` has 32 characters or more. `MCP_ADMIN_TOKEN` and `CRON_SECRET` are optional strings with no length rule here: each endpoint applies its own rule and refuses all requests without its variable.
- An empty string counts as "not set".
- If the host of `POSTGRES_URL` is not `localhost` or `127.0.0.1`, `POSTGRES_CA_CERT` is necessary. Without it, `parseEnv` throws the message for `POSTGRES_CA_CERT`. Reason: a missing certificate gives a TLS error later that is not clear.
- The error message names each variable that is missing or incorrect, for example `Environment variable POSTGRES_URL is missing or incorrect.`

- [ ] **Step 5: Implement `src/lib/db/client.ts` and `drizzle.config.ts`**

- One `pg` `Pool` at the module level: `max: 3`, `idleTimeoutMillis: 5000`. Call `attachDatabasePool(pool)` from `@vercel/functions` immediately after it.
- TLS: if the host of `POSTGRES_URL` is `localhost` or `127.0.0.1`, use no TLS. For all other hosts, use `ssl: { ca: env.POSTGRES_CA_CERT, rejectUnauthorized: true }`. Remove an `sslmode` parameter from the connection string before you give it to the pool, because it replaces the `ssl` option (spec 20.4). Never set `rejectUnauthorized: false`.
- `db = drizzle(pool, { schema })`. `src/lib/db/schema.ts` is the one export point of all tables. In this task it is empty.
- Do not use named prepared statements, `SET`, `LISTEN`, or advisory locks (spec 20.4).
- `drizzle.config.ts`: schema `./src/lib/db/schema.ts`, output `./drizzle`, dialect `postgresql`. It loads `.env.local` with `process.loadEnvFile` and uses `POSTGRES_URL_NON_POOLING`. It applies the same TLS rule as `client.ts`: for a host that is not local, it removes `sslmode` from the address and gives `dbCredentials` with `ssl: { ca: POSTGRES_CA_CERT, rejectUnauthorized: true }`. The owner uses this file for the migrations of Supabase.
- Scripts in `package.json`: `"db:generate": "drizzle-kit generate"`, `"db:migrate": "drizzle-kit migrate"`.

- [ ] **Step 6: Run the checks**

Run: `pnpm test && pnpm lint && pnpm build`
Expected: all pass.

Run: `node --env-file=.env.local -e "import('pg').then(async ({default: pg}) => { const p = new pg.Pool({connectionString: process.env.POSTGRES_URL}); console.log((await p.query('select 1 as ok')).rows); await p.end(); })"`
Expected: `[ { ok: 1 } ]`

- [ ] **Step 7: Commit**

```bash
git add -A -- ':!IDEAS.md'
git commit -m "feat: add the environment check, the database client, and the setup guide"
```

---

### Task 2: Better Auth

**Files:**
- Create: `src/lib/auth/auth.ts`, `src/lib/auth/client.ts`, `src/lib/auth/session.ts`, `src/lib/auth/display-name.ts`, `src/lib/db/auth-schema.ts` (generated), `src/app/api/auth/[...all]/route.ts`, `drizzle/*` (generated)
- Modify: `src/lib/db/schema.ts`

**Interfaces:**
- Consumes: `env`, `db` of Task 1.
- Produces:

```ts
// src/lib/db/auth-schema.ts (generated). schema.ts exports its tables again.
export const user, session, account, verification, rateLimit; // Drizzle tables

// src/lib/auth/auth.ts
export const auth: ReturnType<typeof betterAuth>;

// src/lib/auth/client.ts
export const authClient: ReturnType<typeof createAuthClient>; // from "better-auth/react"

// src/lib/auth/display-name.ts (pure)
export function checkDisplayName(value: unknown): { ok: true; name: string } | { ok: false; message: string };
// trims, then 2 to 40 characters. Message: "The display name must have 2 to 40 characters."

// src/lib/auth/session.ts (server-only)
export type SessionUser = { id: string; name: string; email: string };
export type AppSession = { sessionId: string; user: SessionUser };
export const getPageSession: () => Promise<AppSession | null>; // for Server Components. It does not renew the session
export function requirePageUser(): Promise<AppSession>;        // redirect("/sign-in") when there is no session
export function getMutationSession(): Promise<AppSession | null>; // for Server Actions and Route Handlers. It can renew the session
```

- [ ] **Step 1: Write `src/lib/auth/auth.ts` with the configuration of spec 11.2**

| Option | Value |
| --- | --- |
| `database` | `drizzleAdapter(db, { provider: "pg" })` |
| `secret`, `baseURL` | `env.BETTER_AUTH_SECRET`, `env.BETTER_AUTH_URL` (can be undefined) |
| `emailAndPassword` | `enabled: true`, `minPasswordLength: 8`, `maxPasswordLength: 128`, `autoSignIn: true`, `resetPasswordTokenExpiresIn: 86400`, `revokeSessionsOnPasswordReset: true` |
| `verification.storeIdentifier` | `"hashed"` |
| `session` | `expiresIn: 604800`, `updateAge: 86400`, `cookieCache: { enabled: false }` |
| `rateLimit` | `storage: "database"`, `customRules: { "/sign-in/email": { window: 60, max: 60 }, "/sign-up/email": { window: 3600, max: 300 } }` |
| `advanced.backgroundTasks.handler` | `waitUntil` from `@vercel/functions` |
| `hooks.before` | For `/sign-up/email`: always apply `checkDisplayName(body.name)`. For `/update-user`: apply it if the key `name` is in the body (`"name" in body`), for each value, also `""`, `null`, and a value that is not a string. Refuse with a `BAD_REQUEST` error and the message, or continue with the name that has no spaces at its start and its end |
| `disabledPaths` | `/request-password-reset`, `/list-sessions`, `/change-email`, `/delete-user`, and each other path of the installed version that the app does not use. The app uses only: `/sign-up/email`, `/sign-in/email`, `/sign-out`, `/update-user`, `/change-password`, `/reset-password`, the `GET` callback `/reset-password/:token`, `/ok`, and `/error`. Also disable `/get-session`: its answer contains the session token, and the pages read the session through `auth.api`. If the installed client calls `/get-session` during a sign-in, a sign-up, a sign-out, or a profile function, keep that path and write the reason in the commit message |
| `plugins` | `[nextCookies()]`. It is the last plugin |

Do not set `sendResetPassword`. Part 5 adds it.

- [ ] **Step 2: Make the auth tables and the first migration**

```bash
set -a; source .env.local; set +a
pnpm dlx auth@latest generate --config src/lib/auth/auth.ts --output src/lib/db/auth-schema.ts --yes
```

The command must not wait for an answer in the terminal. Find the name of the "yes" option in `--help` of the installed tool.

- Expected: `auth-schema.ts` defines the tables `user`, `session`, `account`, `verification`, and `rateLimit`. Do not change this file by hand (spec 10.1).
- `src/lib/db/schema.ts`: `export * from "./auth-schema";`
- Run `pnpm db:generate`. Then make a second, custom migration (`pnpm drizzle-kit generate --custom --name enable-rls-auth`) with one `ALTER TABLE "<name>" ENABLE ROW LEVEL SECURITY;` for each of the five tables (spec 10.3).
- Run `pnpm db:migrate`. Expected: `psql -h localhost -p 54329 -U postgres examinatooooor -c '\dt'` lists the five tables.

- [ ] **Step 3: Add the Route Handler and the client**

- `src/app/api/auth/[...all]/route.ts`: `export const { GET, POST } = toNextJsHandler(auth);` and no other export.
- `src/lib/auth/client.ts`: `createAuthClient()` with no options. The file starts with no `"use client"`: Client Components import it.

- [ ] **Step 4: Implement `src/lib/auth/session.ts`**

- `getPageSession`: `auth.api.getSession({ headers: await headers(), query: { disableRefresh: true } })`, in the `cache` function of React. Reason: Better Auth issue 9776 (spec 11.3). Make sure that the installed version has this option.
- `getMutationSession`: the same call with no `disableRefresh`.
- The two functions return the small object: `sessionId` is the id of the session row, and `user` has only `id`, `name`, and `email`. They never return the token.
- `requirePageUser`: calls `getPageSession`, and `redirect("/sign-in")` if it is null.

- [ ] **Step 5: Check the handler and the name rule by hand**

Run: `pnpm dev`. Then:

```bash
curl -s http://localhost:3000/api/auth/ok
curl -s -X POST http://localhost:3000/api/auth/sign-up/email -H 'content-type: application/json' -H 'origin: http://localhost:3000' \
  -d '{"name":"   ","email":"t1@example.com","password":"password123"}'
curl -s -c /tmp/exa.jar -X POST http://localhost:3000/api/auth/sign-up/email -H 'content-type: application/json' -H 'origin: http://localhost:3000' \
  -d '{"name":"  Test One  ","email":"t1@example.com","password":"password123"}'
curl -s -b /tmp/exa.jar -X POST http://localhost:3000/api/auth/update-user -H 'content-type: application/json' -H 'origin: http://localhost:3000' \
  -d '{"name":"01234567890123456789012345678901234567890"}'
curl -s -b /tmp/exa.jar -X POST http://localhost:3000/api/auth/update-user -H 'content-type: application/json' -H 'origin: http://localhost:3000' \
  -d '{"name":""}'
curl -s -o /dev/null -w '%{http_code}\n' -X POST http://localhost:3000/api/auth/request-password-reset -H 'content-type: application/json' -d '{"email":"t1@example.com"}'
```

Expected, in this order: an OK answer; an error with the message of the name rule; a user with the name `Test One`; an error with the message of the name rule; an error with the message of the name rule; `404`.

- [ ] **Step 6: Run the checks and commit**

Run: `pnpm test && pnpm lint && pnpm build`

```bash
git add -A -- ':!IDEAS.md'
git commit -m "feat: add Better Auth with database sessions"
```

---

### Task 3: `next` path check, proxy, and session checks of the pages

**Files:**
- Create: `src/lib/auth/next-path.ts`, `src/proxy.ts`, `src/components/ui/skeleton.tsx`
- Modify: `src/app/(app)/exams/page.tsx`, `src/app/(app)/profile/page.tsx`
- Test: `src/lib/auth/next-path.test.ts`

**Interfaces:**
- Consumes: `requirePageUser` of Task 2.
- Produces:

```ts
// src/lib/auth/next-path.ts (pure, no imports of the app)
export function safeNextPath(next: string | null | undefined, origin: string): string;
// Returns the path, the query, and the hash of `next` if it is a path of this origin. Returns "/exams" for all other values.

// src/components/ui/skeleton.tsx
export function Skeleton(props: { bars: string[]; className?: string }): React.JSX.Element;
// STYLE 11.16: a <div aria-busy="true" className={className}> with <span class="sr-only">Loading</span>,
// and one <span aria-hidden="true" class="skeleton block <bar>"> for each entry of bars. Example of an entry: "h-4 w-40 rounded-full"
```

- [ ] **Step 1: Write the failing test `src/lib/auth/next-path.test.ts`** (test 6 of spec 21.2)

With `const origin = "https://app.example";`:

| Test name | Assertion |
| --- | --- |
| it accepts a path of the app | `safeNextPath("/exams/biology-unit-3?x=1#top", origin)` is `"/exams/biology-unit-3?x=1#top"` |
| it refuses a different origin | `safeNextPath("https://evil.example/exams", origin)` is `"/exams"` |
| it refuses a path that starts with two slashes | `safeNextPath("//evil.example", origin)` is `"/exams"` |
| it refuses a backslash | `safeNextPath("/\\evil.example", origin)` and `safeNextPath("/exams\\x", origin)` are `"/exams"` |
| it refuses a control character | `safeNextPath("/exams\n", origin)` and `safeNextPath("/ex\tams", origin)` are `"/exams"` |
| it refuses a value that is not a path | `safeNextPath("exams", origin)`, `safeNextPath("", origin)`, `safeNextPath(null, origin)` are `"/exams"` |

- [ ] **Step 2: Run the test and make sure that it fails**

Run: `pnpm test`
Expected: FAIL. The module does not exist.

- [ ] **Step 3: Implement `safeNextPath`**

Rules of spec 7.8: refuse a value with a backslash or a control character, and a value that does not start with one `/`. Then build `new URL(next, origin)` and accept the result only if its origin is equal to `origin`.

- [ ] **Step 4: Implement `src/proxy.ts`**

Read `node_modules/next/dist/docs/01-app/03-api-reference/03-file-conventions/proxy.md` first.

- The matcher is `["/exams/:path*", "/profile/:path*"]`. It does not include `/api/`, `/leaderboard`, `/sign-in`, or `/sign-up`.
- For a `GET` request with no session cookie (`getSessionCookie` from `better-auth/cookies`): a redirect to `/sign-in?next=<path and query>`.
- All other requests continue with no change. The proxy does not read the database.

- [ ] **Step 5: Add the session check to the two pages for students**

In `/exams` and `/profile`: move the content into an `async` component that calls `await requirePageUser()` first. The page renders it below `<Suspense>` with a `Skeleton` as its fallback. The page header stays outside the boundary.

- [ ] **Step 6: Run the checks**

Run: `pnpm test && pnpm lint && pnpm build`
Expected: all tests pass. The build completes.

Run `pnpm dev`, then `curl -s -o /dev/null -w '%{http_code} %{redirect_url}\n' 'http://localhost:3000/exams?x=1'`.
Expected: `307 http://localhost:3000/sign-in?next=%2Fexams%3Fx%3D1`.

Run `curl -s -o /dev/null -w '%{http_code}\n' http://localhost:3000/leaderboard`. Expected: `200`.

- [ ] **Step 7: Commit**

```bash
git add -A -- ':!IDEAS.md'
git commit -m "feat: add the proxy, the next path check, and the session checks"
```

---

### Task 4: UI parts and the auth pages

**Files:**
- Create: `src/components/ui/button.tsx`, `src/components/ui/field.tsx`, `src/components/ui/banner.tsx`, `src/app/(auth)/layout.tsx`, `src/app/(auth)/sign-in/page.tsx`, `src/app/(auth)/sign-up/page.tsx`, `src/app/(auth)/forgot-password/page.tsx`, `src/components/auth/sign-in-form.tsx`, `src/components/auth/sign-up-form.tsx`
- Modify: `STYLE.md`

**Interfaces:**
- Consumes: `authClient`, `getPageSession`, `safeNextPath`.
- Produces:

```ts
// src/components/ui/button.tsx
export type ButtonVariant = "primary" | "tinted" | "gray" | "plain" | "destructive" | "glass";
export type ButtonSize = "lg" | "md" | "sm";
export function buttonClass(variant: ButtonVariant, size: ButtonSize, extra?: string): string; // STYLE 11.1, also for a link
export function Button(props: React.ComponentProps<"button"> & { variant?: ButtonVariant; size?: ButtonSize; busy?: boolean }): React.JSX.Element;
// Defaults: primary, lg, type="button". busy: the spinner, aria-busy, and no action.

// src/components/ui/field.tsx
export function Field(props: React.ComponentProps<"input"> & { label: string; help?: string; error?: string }): React.JSX.Element; // STYLE 11.9, id from useId

// src/components/ui/banner.tsx
export function Banner(props: { tone: "danger" | "warning" | "info"; title: string; children?: React.ReactNode; action?: React.ReactNode }): React.JSX.Element; // STYLE 11.15. "info" has role="status", the others have role="alert"
```

- [ ] **Step 1: Add the auth page to `STYLE.md`** (spec 7.10)

Add a section "13.11 Auth page": one card (`rounded-panel bg-surface p-5 lg:p-8`) in the center of the canvas with a maximum width of 28rem, the name of the app above it in `text-title-2`, the page title in the card in `text-title-1`, the fields of section 11.9, and one Large Primary button with the full width. Add a row to the decision log of section 17.

- [ ] **Step 2: Implement the three UI parts from the recipes of STYLE 11.1, 11.9, and 11.15**

- [ ] **Step 3: Implement `(auth)/layout.tsx` and the three pages**

- The layout is the shell of the auth page. It reads no session.
- `/sign-in` and `/sign-up`: an `async` component below `<Suspense>` calls `getPageSession()`. If a session exists, `redirect("/exams")`. If not, it renders the form.
- The forms are Client Components. A form reads `next` with `useSearchParams`, thus it is below a `<Suspense>` boundary.
- After a successful sign-in or sign-up: `window.location.href = safeNextPath(next, window.location.origin)` (full page load, spec 7.5).
- The fields have the correct `type`, `autoComplete` (`email`, `current-password`, `new-password`, `nickname`), and `required`. The button is busy while the request runs.
- `/forgot-password` is a static page.

Texts:

| Page | Part | Text |
| --- | --- | --- |
| Sign-in | Title, button | "Sign in" |
| Sign-in | Fields | "Email address", "Password" |
| Sign-in | Error (each failed sign-in) | "The email address or the password is incorrect." |
| Sign-in | Error for the status 429 | "Too many attempts. Wait one minute and try again." |
| Sign-up | Error for the status 429 | "Too many attempts. Try again later." |
| Sign-in | Links | "Create an account" to `/sign-up` (keep `next`), "Forgot your password?" to `/forgot-password` |
| Sign-up | Title | "Create an account" |
| Sign-up | Fields | "Display name" (help: "2 to 40 characters."), "Email address", "Password" (help: "8 to 128 characters.") |
| Sign-up | Button | "Create account" |
| Sign-up | Error for an email address that has an account | "An account with this email address already exists." |
| Sign-up | Note below the form | "The app stores your display name, your email address, and your exam results. The leaderboards are public, and your display name shows on a leaderboard only if you turn that on." |
| Sign-up | Link | "Sign in" to `/sign-in` (keep `next`) |
| Forgot password | Title | "Forgot your password?" |
| Forgot password | Text | "Ask the administrator of this app for a reset link. The administrator sends the link to the email address of your account." |
| Forgot password | Link | "Back to sign in" |

An error shows in a `Banner` with the tone `danger` above the fields. An error of the name rule or of the password length shows the message of the server.

- [ ] **Step 4: Run the checks, then check in the browser**

Run: `pnpm test && pnpm lint && pnpm build`

Run `pnpm dev` and open `http://localhost:3000/exams`.
Expected: the address changes to `/sign-in?next=%2Fexams`. Sign up with a new email address: the address changes to `/exams`. Open `/sign-in` again: the address changes to `/exams`. At a width of 320px the card has no horizontal scroll.

- [ ] **Step 5: Commit**

```bash
git add -A -- ':!IDEAS.md'
git commit -m "feat: add the sign-in, sign-up, and forgot-password pages"
```

---

### Task 5: Profile page

**Files:**
- Create: `src/lib/data/sessions.ts`, `src/lib/actions/sessions.ts`, `src/lib/user-agent.ts`, `src/components/ui/sheet.tsx`, `src/components/ui/chip.tsx`, `src/components/local-date.tsx`, `src/components/profile/display-name-row.tsx`, `src/components/profile/change-password-row.tsx`, `src/components/profile/sessions-list.tsx`, `src/components/profile/sign-out-button.tsx`
- Modify: `src/app/(app)/profile/page.tsx`

**Interfaces:**
- Consumes: `requirePageUser`, `getMutationSession`, `authClient`, `db`, `Button`, `Field`, `Banner`, `ThemeSwitch` of part 0.
- Produces:

```ts
// src/lib/data/sessions.ts (server-only)
export type SessionRow = { id: string; createdAt: string; userAgent: string | null; current: boolean };
export function listSessions(userId: string, currentSessionId: string): Promise<SessionRow[]>; // only rows that are not expired, newest first. No token, no IP address
export function endSession(userId: string, sessionRowId: string): Promise<boolean>;            // DELETE … WHERE id = $2 AND user_id = $1
export function endOtherSessions(userId: string, currentSessionId: string): Promise<number>;

// src/lib/actions/sessions.ts ("use server")
export function endSessionAction(sessionRowId: string): Promise<{ ok: boolean }>;
export function endOtherSessionsAction(): Promise<{ ok: boolean }>;

// src/lib/user-agent.ts (pure)
export function describeUserAgent(userAgent: string | null): string; // "Chrome on macOS", "Safari on iPhone", or "Unknown device"

// src/components/ui/sheet.tsx ("use client")
export function Sheet(props: { open: boolean; onClose: () => void; title: string; dismissible?: boolean; children: React.ReactNode }): React.JSX.Element;
// STYLE 11.12 on a <dialog> element with showModal(). dismissible defaults to true. With false: no close button, and Escape and the scrim do not close it.

// src/components/ui/chip.tsx
export function Chip(props: { tone: "neutral" | "accent" | "success" | "danger" | "warning"; icon?: React.ReactNode; children: React.ReactNode }): React.JSX.Element; // STYLE 11.2

// src/components/local-date.tsx ("use client")
export function LocalDate(props: { iso: string; withTime?: boolean }): React.JSX.Element; // a <time> element with the date in the time zone and the format of the device (spec 7.7)
```

- [ ] **Step 1: Implement the data access layer and the two Server Actions**

- Each action validates its input with Zod, calls `getMutationSession()`, and returns `{ ok: false }` with no session.
- `endSessionAction` refuses the id of the current session. The "Sign out" button ends the current session.
- Each successful action calls `refresh()` from `next/cache`.

- [ ] **Step 2: Implement the UI parts `Sheet`, `Chip`, and `LocalDate`**

`LocalDate` renders an empty `<time dateTime={iso}>` on the server, and gets its text from `Intl.DateTimeFormat` in the browser (in an effect, or with `useSyncExternalStore` and an empty server value). Do not use `suppressHydrationWarning`: React then keeps the text of the server, which is in the time zone of the server.

- [ ] **Step 3: Build the page from the sketch and the table of spec 18**

The content is below `<Suspense>` and starts with `requirePageUser()`. Use the section titles of STYLE 11.5 and the grouped lists of STYLE 11.4.

| Section | Content |
| --- | --- |
| Account | Row "Display name" with the name. A press opens a sheet with one field and the button "Save". It calls `authClient.updateUser({ name })`, shows the message of the server on an error, and calls `router.refresh()` on success. Row "Email" with the email address. This row is not a button |
| Appearance | The `ThemeSwitch` of part 0 |
| Security | Row "Change password". A press opens a sheet with the fields "Current password" and "New password" and the button "Change password". It calls `authClient.changePassword({ currentPassword, newPassword, revokeOtherSessions: true })`. Only the error code of an incorrect password gives "The current password is incorrect." An error of the length shows the message of the server. The field "New password" has the help "8 to 128 characters." Success: the sheet closes, the page shows "Your password is changed." in an element with `role="status"`, and `router.refresh()` runs |
| Sessions | One row with two lines for each session: `describeUserAgent`, and "Signed in" with the `LocalDate`. The current session has the chip "This device". Each other row has a Small Gray button "Sign out" that calls `endSessionAction` |
| Buttons | "Sign out of other sessions" (Gray, calls `endOtherSessionsAction`, not shown with one session). "Sign out" (Plain, in `text-danger`): `await authClient.signOut()`, then `window.location.href = "/sign-in"` |

The page has no function to delete the account.

- [ ] **Step 4: Run the checks, then check in the browser**

Run: `pnpm test && pnpm lint && pnpm build`

In the browser: change the display name to a value of one character. Expected: the message of the name rule. Change it to a correct value. Expected: the row shows the new name.

- [ ] **Step 5: Commit**

```bash
git add -A -- ':!IDEAS.md'
git commit -m "feat: add the profile page with sessions and password change"
```

---

### Task 6: Security headers and error pages

**Files:**
- Create: `src/app/error.tsx`, `src/app/global-error.tsx`, `src/app/not-found.tsx`
- Modify: `next.config.ts`

- [ ] **Step 1: Add the headers of spec 19.2 to `next.config.ts`**

Read `node_modules/next/dist/docs/01-app/02-guides/content-security-policy.md` first. Add `headers()` for the source `/(.*)`:

- `Content-Security-Policy`: the example "Without Nonces" of the guide, with `img-src 'self' https: data:` and `frame-ancestors 'none'`. Keep the additions of the guide for development. Add `upgrade-insecure-requests` only if `NODE_ENV` is not `development`.
- `X-Content-Type-Options: nosniff`
- `Referrer-Policy: strict-origin-when-cross-origin`
- `Permissions-Policy: camera=(), microphone=(), geolocation=()`
- `X-Robots-Tag: noindex, nofollow` (spec 7.7: search engines must not index the pages).

Keep the redirect of part 0 and the two flags.

- [ ] **Step 2: Add the three files**

- `not-found.tsx`: the `EmptyState` of part 0 with the magnifying glass icon, the title "Not found", the text "This page does not exist.", and a link "Go to exams".
- `error.tsx` (`"use client"`): the `EmptyState` with the warning circle icon, the title "Something went wrong", the text "Try again in a moment.", and a button "Try again". Read the file convention `error.md` for the name of the retry function in this Next.js version.
- `global-error.tsx`: the same content with its own `<html>` and `<body>`. It imports `./globals.css`, and its `<html>` has the theme script of STYLE 15.2, because this file replaces the root layout.

- [ ] **Step 3: Run the checks**

Run: `pnpm test && pnpm lint && pnpm build`, then `pnpm dev` and `curl -sI http://localhost:3000/sign-in`.
Expected: the five headers are present. Open `/sign-in` in the browser: the console shows no error of the content security policy, and the theme script still works.

- [ ] **Step 4: Commit**

```bash
git add -A -- ':!IDEAS.md'
git commit -m "feat: add the security headers and the error pages"
```

---

### Task 7: Maintenance job

**Files:**
- Create: `src/lib/bearer.ts`, `src/lib/data/maintenance.ts`, `src/app/api/cron/maintenance/route.ts`, `vercel.json`
- Test: `src/lib/bearer.test.ts`

**Interfaces:**
- Produces:

```ts
// src/lib/bearer.ts (pure: only node:crypto)
export function bearerMatches(header: string | null, secret: string | undefined, minLength: number): boolean;
// true only if the secret has minLength characters or more and the header is exactly "Bearer <secret>".
// It compares the SHA-256 digests of the two values with timingSafeEqual. It never throws.

// src/lib/data/maintenance.ts (server-only)
export function deleteExpiredAuthRows(): Promise<{ sessions: number; verifications: number; rateLimits: number }>;
```

- [ ] **Step 1: Write the failing test `src/lib/bearer.test.ts`** (test 7 of spec 21.2; part 2 uses the same function for the MCP token)

With `const token = "a".repeat(64);`:

| Test name | Assertion |
| --- | --- |
| a correct token passes | `bearerMatches("Bearer " + token, token, 32)` is `true` |
| an incorrect token does not pass | `bearerMatches("Bearer " + "b".repeat(64), token, 32)` is `false` |
| a variable that is not set does not pass | `bearerMatches("Bearer undefined", undefined, 32)`, `bearerMatches("Bearer ", undefined, 32)`, and `bearerMatches("Bearer ", "", 32)` are `false` |
| a short secret does not pass | `bearerMatches("Bearer short", "short", 32)` is `false` |
| a missing header or a different scheme does not pass | `bearerMatches(null, token, 32)` and `bearerMatches("Basic " + token, token, 32)` are `false` |

- [ ] **Step 2: Run the test and make sure that it fails**

Run: `pnpm test`
Expected: FAIL. The module does not exist.

- [ ] **Step 3: Implement `bearerMatches`, the data function, and the Route Handler**

- `deleteExpiredAuthRows` deletes: the `session` rows and the `verification` rows whose end time is before `now()`, and the `rateLimit` rows whose last request is older than 24 hours. The column of the last request holds milliseconds since 1970 as a number, not a timestamp: compare it with `extract(epoch from now()) * 1000 - 86400000`. Make sure of the type in `auth-schema.ts`. Each statement is safe to run two times (spec 20.5).
- The Route Handler exports only `GET`. It accepts a request only if `bearerMatches(request.headers.get("authorization"), env.CRON_SECRET, 16)`. If not, the status is 401.
- The answer is JSON with the three numbers. The queries of the job also keep the database active.
- `vercel.json`: the `schedules` block of spec 20.5, with no change.

- [ ] **Step 4: Run the checks**

Run: `pnpm test && pnpm lint && pnpm build`, then `pnpm dev` and:

```bash
curl -s -o /dev/null -w '%{http_code}\n' http://localhost:3000/api/cron/maintenance
set -a; source .env.local; set +a
curl -s http://localhost:3000/api/cron/maintenance -H "Authorization: Bearer $CRON_SECRET"
```

Expected: `401`, then `{"sessions":0,"verifications":0,"rateLimits":0}` (the numbers can be different).

- [ ] **Step 5: Commit**

```bash
git add -A -- ':!IDEAS.md'
git commit -m "feat: add the maintenance job"
```

---

### Task 8: Check by hand

This task has no code. It is the check of spec 21.3 for part 1. Do it with a browser tool if one is available. If not, do each step with `curl` and a cookie file for each "browser".

- [ ] **Step 1:** Sign up, sign out, and sign in. Expected: each step ends on the correct page (`/exams`, `/sign-in`, `/exams`).
- [ ] **Step 2:** Sign in with an incorrect password, and with an unknown email address. Expected: the same message for the two cases.
- [ ] **Step 3:** Change the password in the profile. Sign out and sign in with the new password. Expected: it works. The old password does not.
- [ ] **Step 4:** Sign in from a second browser. In the first browser, the profile shows two sessions. End the session of the second browser. Load `/exams` in the second browser. Expected: the second browser shows the sign-in form, with no redirect loop (Review Focus 1).
- [ ] **Step 5:** In the HTML of `/profile`, in its page data, and in the answers of the two Server Actions, search for the session token of the cookie and for the IP address. Expected: no result. The answers of `/api/auth/sign-in/email`, `/sign-up/email`, and `/change-password` contain the token by design (spec 11.3). Ignore them.
- [ ] **Step 6:** If a step fails, correct the code, run `pnpm test && pnpm lint && pnpm build`, and commit the correction.
