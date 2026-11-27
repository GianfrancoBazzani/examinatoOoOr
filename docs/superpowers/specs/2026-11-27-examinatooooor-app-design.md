# Examinatooooor: design of the full app

| | |
| --- | --- |
| Date | 2026-11-27 |
| Status | Approved. The owner ordered the build on 2026-11-27 |
| Review | Two independent reviews on 2026-11-27. This text contains their corrections |
| Scope | The full product: accounts, exams, attempts, results, leaderboard, profile, and the admin MCP server |
| Look of the screens | `STYLE.md` (repository root) |
| Related plans | `docs/superpowers/plans/`: one plan for each part of section 22. Part 0 is `2026-11-27-style-foundation-and-app-shell.md`. Parts 1 to 5 are `2026-11-27-part-<n>-<name>.md` |

This document says what the app does and how its parts fit together. `STYLE.md` says how each screen looks. If the two documents disagree about the look, `STYLE.md` is correct. If they disagree about behavior, this document is correct.

## Contents

1. [Intent](#1-intent)
2. [Terms](#2-terms)
3. [Goals, non-goals, and anti-goals](#3-goals-non-goals-and-anti-goals)
4. [Decisions](#4-decisions)
5. [Constraints](#5-constraints)
6. [Approaches](#6-approaches)
7. [Architecture](#7-architecture)
8. [Exam document](#8-exam-document)
9. [Exams: statuses, versions, and changes](#9-exams-statuses-versions-and-changes)
10. [Data model](#10-data-model)
11. [Accounts and sessions](#11-accounts-and-sessions)
12. [Admin MCP server](#12-admin-mcp-server)
13. [Exam list and exam page](#13-exam-list-and-exam-page)
14. [Attempt](#14-attempt)
15. [Results and review](#15-results-and-review)
16. [Copy as Markdown](#16-copy-as-markdown)
17. [Leaderboard](#17-leaderboard)
18. [Profile](#18-profile)
19. [Security and privacy](#19-security-and-privacy)
20. [Operations](#20-operations)
21. [Tests](#21-tests)
22. [Build order](#22-build-order)
23. [Left to the builder](#23-left-to-the-builder)
24. [Risks](#24-risks)

---

## 1. Intent

Examinatooooor is a web app where students do practice exams. It is a learning project for a university course, thus it must run on free plans.

- A student signs up, does an exam, and gets a score. The app keeps all scores of the student.
- A student can show their best score of an exam on a public leaderboard. This is optional.
- After an attempt, a student can copy a question as Markdown and ask their own AI agent about it.
- The owner creates, changes, and deletes exams with an AI agent. The agent talks to an MCP server that is a part of the app.

The product is successful when these four statements are true:

1. An agent that has the token publishes an exam from one JSON document with one tool call.
2. A student goes from the sign-up page to a finished exam on a phone with no help.
3. The score is correct, and the student cannot change it.
4. The monthly cost is zero.

## 2. Terms

This document uses each term with one meaning.

| Term | Meaning |
| --- | --- |
| Student | A person who has an account |
| Owner | The person who operates the app. The owner holds the MCP token |
| Agent | The AI agent of the owner. It connects to the MCP server |
| Exam | A list of questions with settings. It has a slug, a status, and one or more versions |
| Exam document | The JSON object that defines an exam. Refer to section 8 |
| Version | A copy of an exam document that never changes. Each change of an exam makes a new version |
| Answer key | The parts of an exam document that give the solution: the `correct` flags and the explanations |
| Attempt | One run of one exam by one student. The request of the owner calls it an "instance" |
| Finished attempt | An attempt that the student submitted, or that reached its time limit |
| Time ended | The name for an attempt that is not finished in the database more than 10 seconds after its deadline. Refer to section 14.9 |
| Best attempt | The finished attempt of a student that is first by the order rule of section 17.2 |
| Leaderboard entry | The decision of one student to show their best attempt of one exam |
| Runner | The screen where a student does an attempt. It uses the focus mode of `STYLE.md` |

## 3. Goals, non-goals, and anti-goals

### 3.1 Goals

1. A student creates an account with an email address and a password. The session stays in the database.
2. A profile page lets the student change the password, see the sessions, and end a session.
3. An exam is one JSON document. A schema validates it.
4. Only the MCP server creates, changes, and deletes exams. A bearer token from an environment variable protects it.
5. Each published exam has a URL and shows in the exam list.
6. A student starts an attempt, answers the questions, and submits. The server calculates the score and stores it.
7. A student can show their best attempt of an exam on a public leaderboard. The default is off.
8. In the review, each question has a button that copies the question as Markdown.
9. All services stay on free plans.
10. All screens follow `STYLE.md`: phone first, and all students can use the app.

### 3.2 Non-goals

The first version does not have these features.

| Area | Not in the first version |
| --- | --- |
| Email | Email of all types. No email verification. No "forgot password" email |
| Sign-in | Sign-in with Google, GitHub, or a different OAuth provider. Two-factor sign-in |
| Account | The deletion of an account by the student. A change of the email address |
| Admin | A web page for the owner. The MCP server and the Supabase dashboard are the admin tools |
| Question types | True or false, short text, numeric, order, match, and essay questions |
| Score | Partial credit. Negative points. A score that a person gives |
| Exam settings | Open and close dates. A random order of the questions or the options. Groups, courses, and tags |
| Content | Upload of image files. Math notation. Color for code syntax |
| Cheat prevention | Supervision, a lock of the browser, a block on copy |
| MCP | A change of one part of an exam. Tools for user management other than the reset link. Tools that read the results of students. OAuth for the MCP server |
| Other | A UI in a language other than English. Statistics for each question. Export of results. Offline use. Live updates of the leaderboard |

### 3.3 Anti-goals

The product fails if one of these occurs, although all features work.

1. The answer key gets to a browser in a way other than the review of section 15.3.
2. The browser can set or change a score.
3. A person sees the answers, the attempts, or the email address of a student. The only exception is the leaderboard row of a student who has an entry (section 17.3).
4. A student shows on a leaderboard without their own decision.
5. A change of an exam changes the result of a finished attempt.
6. The app needs a paid plan to operate.
7. The runner takes the attention of the student away from the question, for example with a toast or with the result of each answer.

## 4. Decisions

### 4.1 Decisions of the owner

The owner gave the answers on 2026-11-27, in two groups of questions and one later request.

| Decision | Source |
| --- | --- |
| The app runs on Vercel and Supabase, on free plans | Request |
| Better Auth does the sign-in, with an email address and a password | Request |
| An exam is a JSON document. An MCP server with a bearer token from an environment variable creates, changes, and deletes exams | Request |
| An exam that the MCP server creates has a URL and shows in the exam list | Request |
| The database stores the score of each attempt | Request |
| Each question has a button that copies it as Markdown | Request |
| The destinations are Exams, Leaderboard, and Profile | The app shell plan |
| The leaderboard is optional. A student opts in one time for each exam, and the leaderboard then shows the best attempt automatically | First answers |
| A student who forgot the password gets a reset link from the owner. The app has no email service | First answers |
| The first version has two question types: single choice and multiple choice | First answers |
| All persons who have the address of the app can sign up. A rate limit applies | First answers |
| "OAuth best practices" means the best practices for sessions and tokens. The first version has no OAuth provider | Second answers |
| A new exam is published immediately, unless the agent asks for a draft | Second answers |
| The review of a finished attempt is always open, also during a retake | Second answers |
| The copy button shows only in the review, not in the runner | Second answers |
| A multiple choice question gives all its points or none | Second answers |
| All visitors can see the leaderboards. Only a student with an account can see exams and take exams | Second answers |
| Search engines must not index the pages of the app | Second answers |
| The first version has no random order of questions, no tool for a change of one part of an exam, and no open and close dates | Second answers |
| One Supabase database for all environments | Second answers |
| The profile page has the password change, the display name, and the list of sessions. It has no account deletion | Second answers |
| A session ends after 7 days with no use | Second answers |
| The tests are minimal: a small set of fast unit tests. No end-to-end test and no Playwright | Later request |

### 4.2 Calls of the design

The owner did not decide these points. The design made each call for the reason in the table. The owner can change each one.

| # | Call | Reason | Section |
| --- | --- | --- | --- |
| 1 | One Next.js app talks to Postgres. The MCP server is a part of the app | The smallest number of parts. One set of rules | 6 |
| 2 | Drizzle with the `pg` driver | One migration tool for all tables. `pg` works with the pooler of Supabase | 7.2 |
| 3 | The server has no cache of database data | The queries are small. The Next.js cache does not keep its entries on a serverless host, thus the design must not depend on it | 7.6 |
| 4 | The answer key is a `correct` flag on each option | It is easy for an agent to write, and the public form of a question removes it in one place | 8 |
| 5 | The exam settings include a pass mark and a limit of attempts | The style guide needs a pass mark. The limit of attempts lets the owner make an exam more strict | 8.2 |
| 6 | Each change of an exam makes a version that never changes | A finished attempt keeps its result and its review | 9.2 |
| 7 | A deletion of an exam with attempts needs the number of attempts | An agent cannot delete results by mistake | 9.3, 12.4 |
| 8 | One row for each attempt, with the answers as JSON | A save is one small write. The table stays small | 10.2 |
| 9 | A session has no cookie cache | The end of a session has an immediate effect | 11.2 |
| 10 | The profile reads the sessions from the database, not from the client function of Better Auth | That function sends session tokens to the browser | 11.5 |
| 11 | A reset link works for 24 hours. The owner sends it to the email address of the account | The owner sends it by hand. Only a person who reads that mailbox can use it | 11.6 |
| 12 | The rate limit is 60 sign-ins each minute and 300 sign-ups each hour, for one IP address | A full class can be behind one address | 11.7 |
| 13 | The MCP server has eight tools | One owner with one agent needs no more | 12.4 |
| 14 | The `exam` argument of a tool is an open object, and the handler validates it | The SDK loses rules when it makes a JSON Schema | 12.3 |
| 15 | The runner loads all questions at the same time and saves each change | A change of question is immediate. A closed browser loses a maximum of the last change | 14 |
| 16 | The save and the submit of the runner are Route Handlers, not Server Actions | Next.js sends Server Actions one at a time, thus a slow save can block the submit at time zero. A Route Handler also continues to work after a deployment | 14.4 |
| 17 | The server accepts a save and a submit until 10 seconds after the deadline | The delay of the network | 14.7 |
| 18 | No page read writes to the database. An attempt that passed its deadline shows as "Time ended" until a request or the maintenance job finishes it | The Next.js documentation says that a render must not change data | 14.9 |
| 19 | No answer gives negative points. The UI rounds the percent down | The rules are simple to explain and cannot cause a dispute | 15.1 |
| 20 | The copied text contains the answer of the student, the correct answer, and the explanation | After the exam, the student wants to ask why an answer is correct | 16 |
| 21 | A leaderboard row shows the number of the attempt. A page shows 100 rows | The number of the attempt tells the visitors how the score was made | 17 |
| 22 | Equal scores: the shorter duration is first, then the earlier end time | The order is always complete | 17.2 |
| 23 | The display name is the `name` field of Better Auth. It is not unique. The email address cannot change | Less code. A change of the email address needs email verification | 11.4, 18 |
| 24 | The policy for content security has no nonce | A nonce does not work with the static shell of Cache Components | 19.2 |
| 25 | A maintenance job runs each hour | It finishes old attempts, removes old rows, and keeps the free database active | 20.5 |
| 26 | The UI is in English. The content of an exam can be in each language | The texts of the related plan are in English | 8.2 |

## 5. Constraints

| Constraint | Effect on the design |
| --- | --- |
| All services are on free plans | Vercel Hobby and Supabase Free. No email service, no Redis, no paid add-on |
| Vercel Hobby is only for personal use and non-commercial use | A university project is permitted. A commercial use needs a different plan |
| Supabase Free pauses a project after 7 days of low activity | The maintenance job of section 20.5 keeps the database active |
| Supabase Free has no backups | The owner makes a dump of the database by hand. Refer to section 20.7 |
| On Supabase Free, the direct database address uses only IPv6. Vercel functions use IPv4 | The app connects through the shared connection pooler of Supabase |
| The repository already has a stack | Next.js 16.4.6 with `cacheComponents: true` and `partialPrefetching: true`, React 19.3, Tailwind CSS 4.3, TypeScript, and pnpm. Do not change these versions or these flags |
| `AGENTS.md` | Read the guide in `node_modules/next/dist/docs/` before you write Next.js code. This Next.js version is different from older versions |
| `STYLE.md` | All UI uses its tokens, classes, and recipes |
| The app shell plan | The destinations are Exams (`/exams`), Leaderboard (`/leaderboard`), and Profile (`/profile`). The test tool is Vitest |
| Better Auth and the MCP packages change fast | This document gives the facts of 2026-11-27. The builder must check the documentation of the installed version |

## 6. Approaches

The owner selected the main services: Vercel, Supabase, Better Auth, and an MCP server with a bearer token. Three ways to put them together were possible.

### 6.1 Approach A: one Next.js app that talks to Postgres (selected)

- Pages are Server Components. Changes go through Server Actions, and through three small endpoints for the runner.
- Server code reads and writes Postgres with a query library. Supabase is only the Postgres host.
- Better Auth keeps its tables in the same database.
- The MCP server is one Route Handler in the same app. It uses the same validation code and the same database code as the pages.

| For | Against |
| --- | --- |
| One deployment and one code base | The MCP server stops when the app has a failure |
| The rules for validation and score exist one time | The app does not use the other features of Supabase: Data API, Auth, and Realtime |
| The answer key stays in server code. No rule in a different system must protect it | |
| No second service to pay for or to operate | |

### 6.2 Approach B: data access through the Supabase Data API

The browser and the server read the tables through `supabase-js`. Row Level Security policies protect each table. Better Auth does only the sign-in. Database functions calculate the score.

| For | Against |
| --- | --- |
| Less server code for reads | Row Level Security needs a token that Supabase trusts. Better Auth uses cookies, thus a bridge between the two systems is necessary |
| Live updates of the leaderboard are possible | One incorrect policy sends the answer key to all browsers |
| | The score rules move into SQL, where tests are harder |

Not selected: two security models for one small app, and the answer key is at risk.

### 6.3 Approach C: a separate MCP server

The MCP server is a program on the computer of the owner, or a second deployment. It writes to the database directly.

| For | Against |
| --- | --- |
| The app has no admin endpoint on the internet | The owner asked for a token in the environment of the app, thus for a server in the app |
| | A local program needs the database password on the computer of the owner |
| | Two programs must have the same validation rules |

Not selected: more parts to operate, and it is not what the owner asked for.

### 6.4 Result

Approach A. It gives the smallest number of parts, it keeps the answer key on the server, and it fits the free plans.

## 7. Architecture

### 7.1 Parts

```
 Browser of a student                      Agent of the owner
   | pages, Server Actions, runner API       | POST /api/mcp
   | session cookie                          | Authorization: Bearer <token>
   v                                         v
+------------------------------------------------------------------+
| Next.js app on Vercel: one deployment, Node.js runtime           |
|                                                                  |
|  src/proxy.ts               redirect when no session cookie      |
|  app/(auth)                 sign-in, sign-up, password reset     |
|  app/(app)                  exams, results, leaderboard, profile |
|  app/(focus)                runner                               |
|  app/api/auth/[...all]      Better Auth                          |
|  app/api/attempts/...       save and submit of the runner        |
|  app/api/mcp                MCP server                           |
|  app/api/cron/maintenance   maintenance job                      |
|                                                                  |
|  lib/exam    pure rules: schema, score, order, Markdown text     |
|  lib/data    data access layer: the only code that reads the     |
|              database, and the code that checks ownership        |
|  lib/auth    Better Auth configuration and session functions     |
+------------------------------------------------------------------+
                         | pg pool, TLS, transaction pooler
                         v
                Supabase Postgres (free plan)
```

### 7.2 Stack

| Purpose | Package | Version on 2026-11-27 | Why |
| --- | --- | --- | --- |
| Framework | `next`, `react` | 16.4.6, 19.3.0 | In the repository |
| Auth | `better-auth` | 1.7.28 | Decision of the owner |
| Database driver | `pg` | 8.23 | It works with the transaction pooler of Supabase. The Supabase documentation warns that `postgres` (postgres.js) can hang there or mix results |
| Queries and migrations | `drizzle-orm`, `drizzle-kit` | 0.45, 0.31 | Types for each query. One migration tool for the auth tables and the app tables. Better Auth has an adapter for it |
| Validation | `zod` | 4.6 | The MCP SDK needs Zod 4. It also gives the JSON Schema of the exam document |
| MCP server | `mcp-handler`, `@modelcontextprotocol/server` | 2.4, 2.4 | The pattern that the Vercel documentation gives |
| Markdown | `react-markdown`, `remark-gfm` | 10.1, 4.0 | It renders React elements and does not render HTML source |
| Connection pool on Vercel | `@vercel/functions` | 3.11 | `attachDatabasePool` closes idle connections before a function stops |
| Server-only guard | `server-only` | 0.0.1 | A build error if client code imports server code |
| Tests | `vitest` | 5.1 | It is in the app shell plan. The first version has only a small set of unit tests |

### 7.3 Layout of the code

This layout is a guide. The builder can change names, but not the rules of section 7.4.

```
src/
  proxy.ts
  app/
    (auth)/sign-in, sign-up, forgot-password, reset-password
    (app)/layout.tsx                       app shell (from the related plan)
    (app)/exams/page.tsx
    (app)/exams/[slug]/page.tsx
    (app)/exams/[slug]/results/[attemptId]/page.tsx
    (app)/exams/[slug]/results/[attemptId]/questions/[number]/page.tsx
    (app)/leaderboard/page.tsx
    (app)/leaderboard/[slug]/page.tsx
    (app)/profile/page.tsx
    (focus)/exams/[slug]/attempt/[attemptId]/page.tsx
    api/auth/[...all]/route.ts
    api/attempts/[attemptId]/state/route.ts
    api/attempts/[attemptId]/answers/route.ts
    api/attempts/[attemptId]/submit/route.ts
    api/mcp/route.ts
    api/cron/maintenance/route.ts
  lib/
    env.ts                                 reads and validates the environment variables
    auth/                                  Better Auth server config, client, session functions
    db/                                    pg pool, Drizzle client, schema
    exam/                                  schema, question types, score, order rule, Markdown text
    data/                                  data access layer
    actions/                               Server Actions
    mcp/                                   tools of the MCP server
  components/                              UI components
drizzle/                                   SQL migrations (generated, in git)
```

### 7.4 Rules for the layers

1. **`lib/exam` is pure.** It imports no database code and no Next.js code. Unit tests cover it.
2. **`lib/data` is the data access layer.** Each file imports `server-only`. No other code uses the database client.
3. **Ownership is a rule of the data access layer.** A function that reads or writes the data of a student gets the user id from the session function. It does not trust a user id from the browser.
4. **The data access layer returns small objects.** It never returns a full database row to a page.
5. **The answer key leaves the data access layer in two cases only:** the review of section 15.3, and the functions for the MCP tools.
6. **The functions for the MCP tools are in their own files.** No page, no Server Action, and no runner endpoint imports them.
7. **A Server Action and a Route Handler are thin.** Each one validates its input with Zod, gets the session, and calls one function of the data access layer.
8. **Each Server Action and each Route Handler checks the caller.** A check in a page or in the proxy does not protect them.
9. **A read never writes.** A page and a function that reads data do not change the database.

### 7.5 Rules of Next.js 16.4 with Cache Components

These rules come from the documentation in `node_modules/next/dist/docs/`. The builder must read the guides `authentication-with-cache-components.md`, `migrating-to-cache-components.md`, `data-security.md`, and `server-actions.md` first.

| Rule | Reason |
| --- | --- |
| A Server Component reads the session only below a `<Suspense>` boundary or a `loading.tsx` | If not, `next build` fails |
| A layout does not `await` the session, and a layout is not a security check | A layout does not render again at each navigation |
| The tab bar and the sidebar use `usePathname`, thus they need a `<Suspense>` boundary | The app has routes with parameters, and the build fails without the boundary |
| `params` and `searchParams` are promises. Read them below a `<Suspense>` boundary | The app does not use `generateStaticParams` |
| Do not call `Date.now()`, `new Date()`, `Math.random()`, or `crypto.randomUUID()` while a component renders, unless the component already read request data | The build fails. A timer reads the clock in an effect |
| Do not use `unauthorized()` and `forbidden()` | They are experimental. Use `redirect()` and `notFound()` |
| The proxy makes the HTTP redirect for a page request with no session cookie | A page sends its static shell with the status 200 before the session check, thus a `redirect()` in a page occurs in the browser |
| A route file exports no route segment config other than `maxDuration` | `dynamic`, `revalidate`, `fetchCache`, and `runtime` are errors with Cache Components |
| A render never changes data. A page never starts or finishes an attempt | The documentation forbids it, and Next.js can render a page before the student opens it |
| A Server Action that changes data of the current page calls `refresh()` from `next/cache`, or `redirect()` | The data are not in a cache, thus no tag needs an update |
| After a sign-in, a sign-up, a sign-out, and a password reset, the app makes a full page load: `window.location.href` | Next.js keeps the state of hidden pages. A full load removes the state of the previous user |

The shell shows no name and no picture of the student. The Profile destination is in the navigation. Thus the shell needs no session.

### 7.6 No cache, and old pages

- The server reads the database at each request. The first version uses no `'use cache'` function for database data.
- Reason: the Next.js documentation says that a serverless host usually does not keep such cache entries between requests. A design that needs the cache can fail without a sign.
- A page in the history of the browser can show old data, for example "Continue exam" for an attempt that is finished.
- Thus each action and each endpoint checks the state again on the server, and a link to an old state goes to the correct page. Section 14.11 gives the cases.

An exam document can be large, and Supabase Free limits the data that leave the database. Thus these rules apply:

| Request | What it reads from `exam_version.document` |
| --- | --- |
| A save of an answer | Nothing. The database checks the ids with the small column `question_index` (section 10.2) |
| The review of one question | Only that question, with a `jsonb` path in the query |
| The runner page, the finish of an attempt, and the results page | The full document, one time for each request |
| The exam list and the exam page | Nothing. They use the small columns |

### 7.7 Routes

| Route | Who | Content at request time |
| --- | --- | --- |
| `/` | – | A redirect to `/exams` |
| `/sign-in`, `/sign-up` | All persons | A session check: a signed-in student goes to `/exams` |
| `/forgot-password`, `/reset-password` | All persons | None |
| `/leaderboard`, `/leaderboard/[slug]` | All persons | The lists. For a signed-in student also the switch, the rank, and the "You" chip |
| `/exams` | Student | The exam list |
| `/exams/[slug]` | Student | All content |
| `/exams/[slug]/attempt/[attemptId]` | Student | The runner |
| `/exams/[slug]/results/[attemptId]` | Student | All content |
| `/exams/[slug]/results/[attemptId]/questions/[number]` | Student | All content |
| `/profile` | Student | The account data and the sessions |
| `/api/auth/[...all]` | All persons | Better Auth |
| `/api/attempts/[attemptId]/…` | Student | The endpoints of the runner (section 14.4) |
| `/api/mcp` | Token | The MCP server |
| `/api/cron/maintenance` | `CRON_SECRET` | The maintenance job |

- Each part with content at request time shows a skeleton of `STYLE.md` section 11.16 while it loads.
- A slug in the address and an attempt id in the address must agree. If the attempt is not an attempt of that exam, the page is "Not found".
- The app has an `error.tsx`, a `global-error.tsx`, and a `not-found.tsx` with the empty state of `STYLE.md` section 13.10.
- All pages tell search engines not to index them. This includes the public leaderboards.
- A Server Component sends a date as text in the ISO format. A small Client Component shows it in the time zone and the format of the device.

### 7.8 Proxy

`src/proxy.ts` makes only a fast check: is a session cookie present? It does not read the database. Better Auth gives the function `getSessionCookie` for this check.

| Request | Result |
| --- | --- |
| A `GET` request for `/exams`, for `/profile`, or for a page below them, with no session cookie | A redirect to `/sign-in?next=<path>` |
| All other requests | No change |

- The matcher does not include `/api/`, the files of `_next`, and static files.
- The proxy changes only `GET` requests. A Server Action is a `POST` request to its page, and it must get the answer of the action, not a redirect.
- The proxy does not redirect a request for a leaderboard page. The leaderboards are public.
- The proxy does not redirect a request for `/sign-in` or `/sign-up`. A cookie can be present after its session ended, for example after a password reset. A redirect from `/sign-in` would then make a loop between `/sign-in` and `/exams`.
- The pages `/sign-in` and `/sign-up` do the real session check. If the session is valid, they redirect to `/exams`.
- After the sign-in, the app goes to the `next` path. The app builds a URL from `next` and the origin of the app, and it accepts the result only if the origin is the same. It refuses a value with a backslash or a control character.
- The session check of the data access layer is the real check for each page for students.

### 7.9 Markdown and the runner

- A Server Component renders Markdown with `react-markdown` and `remark-gfm`. It maps each element to the classes of `STYLE.md`.
- The runner is a Client Component, because it holds the answers and the timer. The page gives it the rendered questions as props.
- Thus the Markdown library is not in the JavaScript of the browser.
- The copy button of the review is a small Client Component. It gets the Markdown text of section 16 as a prop.

### 7.10 Additions to `STYLE.md`

`STYLE.md` says that a new pattern goes into the style guide first. The build needs these additions:

| Addition | Content | Needed for |
| --- | --- | --- |
| Auth page | One card in the center of the canvas, with the name of the app above it. It uses the button and the field of the style guide (its sections 11.1 and 11.9) | Part 1 |
| Header of the review card | The style guide puts the copy button at the top right (its section 13.4) and the result chip at the top right (its section 13.9). New rule: the result chip is in the line of the eyebrow, immediately before the copy button | Part 3 |
| Leaderboard row | A row with two lines of the grouped list of the style guide, with the rank as a numeral at the start and the score as a numeral at the end. Section 17.4 of this document has the sketch | Part 4 |
| Status "Time ended" | The neutral chip of the style guide. The style guide already permits more states for an exam | Part 3 |

## 8. Exam document

An exam document is one JSON object. The agent sends it to the MCP server, and the server validates it.

One Zod schema in the code defines the rules. The same schema gives the JSON Schema that the tool `get_exam_schema` returns. Thus the rules have one source.

### 8.1 Example

```json
{
  "schemaVersion": 1,
  "slug": "biology-unit-3",
  "title": "Biology · Unit 3",
  "description": "Cells, energy, and membranes.",
  "language": "en",
  "timeLimitMinutes": 60,
  "passMarkPercent": 60,
  "maxAttempts": 3,
  "questions": [
    {
      "id": "atp-organelle",
      "type": "single_choice",
      "prompt": "Which organelle makes most of the ATP in a eukaryotic cell?",
      "options": [
        { "id": "a", "text": "The nucleus" },
        { "id": "b", "text": "The mitochondrion", "correct": true },
        { "id": "c", "text": "The Golgi apparatus" },
        { "id": "d", "text": "The ribosome" }
      ],
      "points": 1,
      "explanation": "The inner membrane of the mitochondrion makes ATP by oxidative phosphorylation."
    },
    {
      "id": "nucleic-acids",
      "type": "multiple_choice",
      "prompt": "Which of these molecules are nucleic acids?",
      "options": [
        { "id": "a", "text": "DNA", "correct": true },
        { "id": "b", "text": "RNA", "correct": true },
        { "id": "c", "text": "Glucose" }
      ],
      "points": 2
    }
  ]
}
```

### 8.2 Fields of the exam

| Field | Type | Necessary | Default | Rules |
| --- | --- | --- | --- | --- |
| `schemaVersion` | integer | Yes | – | Must be `1` |
| `slug` | string | Yes | – | 3 to 64 characters. Lowercase letters, digits, and single hyphens: `^[a-z0-9]+(-[a-z0-9]+)*$`. It is the URL of the exam. It cannot change after the exam is created |
| `title` | string | Yes | – | 1 to 120 characters |
| `description` | string | No | none | Markdown. Maximum 2,000 characters |
| `language` | string | No | `"en"` | Language tag of the content, for example `"es"`. Maximum 35 characters. A language code of 2 or 3 letters, then optional parts of 1 to 8 letters or digits, each after a hyphen: `^[A-Za-z]{2,3}(-[A-Za-z0-9]{1,8})*$`, for example `"en"` or `"en-US"`. The app sets it as the `lang` attribute of the exam content |
| `timeLimitMinutes` | integer or `null` | No | `null` | 1 to 600. `null` means no time limit |
| `passMarkPercent` | integer | No | `50` | 0 to 100 |
| `maxAttempts` | integer or `null` | No | `null` | 1 to 100. `null` means no limit |
| `questions` | array | Yes | – | 1 to 200 questions |

### 8.3 Fields of a question

| Field | Type | Necessary | Default | Rules |
| --- | --- | --- | --- | --- |
| `id` | string | Yes | – | Unique in the exam. `^[a-z0-9][a-z0-9_-]{0,31}$` |
| `type` | string | Yes | – | `"single_choice"` or `"multiple_choice"` |
| `prompt` | string | Yes | – | Markdown. 1 to 4,000 characters |
| `options` | array | Yes | – | 2 to 10 options |
| `points` | integer | No | `1` | 1 to 100 |
| `explanation` | string | No | none | Markdown. Maximum 4,000 characters. Only the review shows it |

Fields of an option:

| Field | Type | Necessary | Default | Rules |
| --- | --- | --- | --- | --- |
| `id` | string | Yes | – | Unique in the question. `^[a-z0-9][a-z0-9_-]{0,15}$` |
| `text` | string | Yes | – | Markdown. 1 to 1,000 characters |
| `correct` | boolean | No | `false` | `true` for a correct option |

### 8.4 Rules of the document

- A `single_choice` question has exactly one option with `correct: true`.
- A `multiple_choice` question has one or more options with `correct: true`.
- A field that is not in the tables is an error. This rule finds a wrong field name, for example `timeLimit`.
- The JSON text of the document has a maximum size of 512 KB.
- The server removes the spaces at the start and the end of `title`, `prompt`, and `text` before it applies the length rules.
- The server reports all errors of a document in one result. Each error has the path of the field and a sentence that tells the agent how to correct it. Example: `questions[3].options: a single_choice question must have exactly one option with "correct": true. This question has 2.`

### 8.5 Markdown in a document

`description`, `prompt`, `text`, and `explanation` are Markdown.

| Element | Behavior |
| --- | --- |
| Paragraphs, bold, italic, inline code, lists, block quotes | Supported |
| Code blocks with fences | Supported. The app shows them with the code style of `STYLE.md` section 13.4, with no color for the syntax |
| Tables | Supported. A table scrolls in its own container |
| Links | Supported for `https` URLs only. A link opens in a new tab |
| Images | Supported for `https` URLs only. The author must write a text alternative: the server refuses an image with an empty text alternative (`![](…)`). The app does not store image files |
| Headings | The app shows a heading as bold text. The question is already the heading of the page |
| HTML | Not supported. The app shows HTML source as text |
| Math notation | Not supported |

The app renders Markdown without `dangerouslySetInnerHTML`, thus content from an exam document cannot run a script.

### 8.6 How a new question type fits

The `type` field selects one variant of the question schema. Each type has its own module with these parts:

1. The schema of the question.
2. The public form of the question, with no answer key.
3. The schema of an answer of the student.
4. The function that gives the points for an answer.
5. The Markdown text for the copy button.
6. The input component for the runner and the component for the review.

To add a type, add one module and add it to the list of types. The other code does not change.

### 8.7 Changes of the format

`schemaVersion` identifies the format. A stored document keeps its `schemaVersion`. If a later format changes a field, the code must convert the old documents when it reads them.

## 9. Exams: statuses, versions, and changes

### 9.1 Statuses

| Status | Exam list | URL of the exam | New attempts | Leaderboard |
| --- | --- | --- | --- | --- |
| `draft` | Not shown | "Not found" page | Not possible | Not shown |
| `published` | Shown to all students | Open | Possible | Shown |
| `archived` | Shown only to a student who has an attempt of it, in a group with the title "Closed" | Open, with the message "This exam is closed" | Not possible | Still shown at its URL. Not in the list of leaderboards |

- A new exam is `published`, unless the agent asks for `draft`. Refer to section 12.4.
- Permitted changes of status: `draft` to `published`, `published` to `archived`, and `archived` to `published`.
- A `published` or `archived` exam cannot go back to `draft`.
- A `draft` exam has no page for students. The owner reads it with the MCP tool `get_exam`.
- When an exam becomes `archived`, a student can still complete an attempt that is in progress.
- A student can always open the results of their own finished attempts, also for an `archived` exam.

### 9.2 Versions

- The first document of an exam is version 1.
- Each change of the document makes a new version with the next number. The old versions do not change, and the server keeps all of them.
- An attempt always uses the version that was the current version when the attempt started.
- Thus a change of an exam does not change an attempt in progress, and it does not change the result or the review of a finished attempt.
- A change of status does not make a new version.

Which version gives a value:

| Value | Version |
| --- | --- |
| The title, the facts, and the limit of attempts in the exam list and on the exam page | The current version |
| The time limit and the questions of a new attempt | The current version at the start |
| The title, the pass mark, the questions, and the answer key on the results page and in the review | The version of the attempt |

### 9.3 Deletion

- A deletion removes the exam, its versions, its attempts, and its leaderboard entries. It cannot be undone.
- If the exam has attempts, the deletion needs an explicit confirmation from the agent. Refer to section 12.4.
- The usual way to remove an exam from the list is to archive it.

## 10. Data model

All tables are in one Postgres database, in the `public` schema. Drizzle defines them in `src/lib/db/schema.ts`.

### 10.1 Tables of Better Auth

Better Auth needs five tables. The command `pnpm dlx auth@latest generate` makes their Drizzle schema from the Better Auth configuration. Then `drizzle-kit` makes the migration.

| Table | Content |
| --- | --- |
| `user` | The id, the name, the email address (unique), and the dates. The name is the display name of the student |
| `session` | One row for each session: the token (unique), the user, the end time, the IP address, and the user agent |
| `account` | One row for each user, with the provider `credential` and the hash of the password |
| `verification` | The tokens of the reset links, with their end time |
| `rateLimit` | The counters of the rate limit |

- Keep the names and the columns that the command gives. Do not change these tables by hand.
- The id of a user is a text of 32 characters. This is the default of Better Auth. Thus the user id columns of the app tables have the type `text`.
- The columns `emailVerified` and `image` of `user` exist, but the first version does not use them.

### 10.2 Tables of the app

**`exam`**: one row for each exam.

| Column | Type | Notes |
| --- | --- | --- |
| `id` | uuid | Primary key |
| `slug` | text | Unique |
| `status` | text | `draft`, `published`, or `archived` |
| `current_version` | integer | The number of the current version |
| `published_at` | timestamptz, can be null | The time of the last change to `published`. The exam list uses it for its order |
| `created_at`, `updated_at` | timestamptz | |

**`exam_version`**: one row for each version. A row never changes.

| Column | Type | Notes |
| --- | --- | --- |
| `id` | uuid | Primary key |
| `exam_id` | uuid | Reference to `exam`. A deletion of the exam deletes the row |
| `version` | integer | Unique together with `exam_id` |
| `title`, `description` | text | Copies of the fields of the document, for the lists. `description` can be null |
| `language` | text | A copy of the field of the document, for the `lang` attribute. Thus a page does not read `document` for it |
| `time_limit_seconds` | integer, can be null | |
| `pass_mark_percent` | integer | |
| `max_attempts` | integer, can be null | |
| `question_count`, `total_points` | integer | Calculated from the document |
| `question_index` | jsonb | A small map for the checks of a save. Each question id gives the type and the list of option ids |
| `document` | jsonb | The full exam document after validation, with the answer key |
| `created_at` | timestamptz | |

Example of `question_index`: `{"atp-organelle": {"type": "single_choice", "options": ["a", "b", "c", "d"]}}`. One pure function makes it from the document when the version is made.

**`attempt`**: one row for each attempt.

| Column | Type | Notes |
| --- | --- | --- |
| `id` | uuid | Primary key. It is in the URL of the runner and of the results |
| `user_id` | text | Reference to the user. A deletion of the user deletes the row |
| `exam_id` | uuid | Reference to `exam`. A deletion of the exam deletes the row |
| `exam_version_id` | uuid | Reference to `exam_version`, with the action `NO ACTION` |
| `attempt_number` | integer | Unique together with `user_id` and `exam_id` |
| `status` | text | `in_progress`, `submitted`, or `timed_out` |
| `answers` | jsonb | An object: the id of a question gives the list of the selected option ids. Example: `{"atp-organelle": ["b"]}` |
| `flags` | jsonb | The list of the ids of the flagged questions |
| `started_at` | timestamptz | |
| `deadline_at` | timestamptz, can be null | Null for an exam with no time limit |
| `finished_at` | timestamptz, can be null | |
| `duration_seconds` | integer, can be null | |
| `score_points`, `max_points` | integer, can be null | |
| `correct_count`, `answered_count` | integer, can be null | |
| `passed` | boolean, can be null | |

The columns from `finished_at` to `passed` are null while the attempt is `in_progress`. They are not null for a finished attempt.

- One row holds all answers of an attempt. Reason: a save is then one small `UPDATE`, and the table stays small on the free plan.
- The table has no column for the percent. The code calculates the percent from the points with integers.
- The reference to `exam_version` has `NO ACTION`. Thus the deletion of an exam can remove its versions and its attempts in one statement, and no other statement can delete a version that has attempts.

**`leaderboard_entry`**: one row for each student who shows their best attempt of an exam.

| Column | Type | Notes |
| --- | --- | --- |
| `exam_id` | uuid | Reference to `exam`. A deletion of the exam deletes the row |
| `user_id` | text | Reference to the user. A deletion of the user deletes the row |
| `created_at` | timestamptz | |

The primary key is `exam_id` together with `user_id`.

### 10.3 Rules of the database

- **One attempt in progress.** A unique index on `attempt (user_id, exam_id)` with the condition `status = 'in_progress'` prevents a second attempt in progress.
- **Finished attempts are complete.** A check constraint makes sure that a finished attempt has all its result columns.
- **A save cannot change a finished attempt.** Each `UPDATE` of answers has the conditions `user_id = <session user>` and `status = 'in_progress'`.
- **One clock.** The database gives all times of the time rules with `now()`: the start, the deadline, and the end. The code does not use the clock of the function for these rules.
- **The finish locks the row.** The transaction of section 14.8 reads the attempt with `FOR UPDATE`. A save at the same moment waits and then finds a finished attempt.
- **A transaction uses one connection.** All queries of a transaction use the client of that transaction. Thus a transaction never waits for a second connection of the small pool.
- **Ids.** Postgres makes each uuid with `gen_random_uuid()`.
- **Row Level Security.** Each table has Row Level Security on, with no policies. The app connects as the `postgres` role, which is not subject to it. Section 19 gives the reason.
- **Indexes.** `attempt (exam_id, user_id)` for the leaderboard. The unique constraints give the other indexes.

### 10.4 Important queries

**A save of an answer** (section 14.5) is one statement. The database does all the checks, and the statement does not read the document:

```sql
update attempt a
set answers = a.answers || jsonb_build_object($3::text, $4::jsonb),
    flags = case when $5 then (a.flags - $3::text) || to_jsonb($3::text)
                 else a.flags - $3::text end
from exam_version v
where a.id = $1 and a.user_id = $2
  and a.status = 'in_progress'
  and (a.deadline_at is null or now() <= a.deadline_at + interval '10 seconds')
  and v.id = a.exam_version_id
  and v.question_index ? $3::text
  and $4::jsonb <@ (v.question_index -> $3::text -> 'options')
  and (v.question_index -> $3::text ->> 'type' = 'multiple_choice'
       or jsonb_array_length($4::jsonb) <= 1)
returning a.id;
-- $1 attempt id, $2 user id of the session, $3 question id, $4 option ids, $5 flagged
```

If the statement changes no row, a second small query finds the reason for the error.

**Leaderboard of an exam** (section 17):

```sql
-- The best attempt of each student who has an entry
select distinct on (a.user_id)
       a.user_id, u.name, a.score_points, a.max_points,
       a.duration_seconds, a.finished_at, a.attempt_number
from leaderboard_entry e
join attempt a on a.exam_id = e.exam_id and a.user_id = e.user_id
join "user" u on u.id = a.user_id
where e.exam_id = $1 and a.status <> 'in_progress'
order by a.user_id,
         a.score_points::numeric / a.max_points desc,
         a.duration_seconds asc, a.finished_at asc;
-- Then put the rows in the order of section 17.2 and take the first 100.
```

**Rank of one student:** 1 plus the number of students on that leaderboard whose best attempt is before the best attempt of this student in the order of section 17.2.

**Exam list for one student** (section 13.1): the `published` exams, and the `archived` exams of which the student has an attempt. For each exam: the attempt in progress if there is one, and the best finished attempt.

### 10.5 Size

| Data | Estimate for 300 students and 20 exams |
| --- | --- |
| Users, sessions, accounts | Less than 2 MB |
| Exam versions | 20 exams × 10 versions × 50 KB = 10 MB |
| Attempts | 300 students × 20 exams × 3 attempts × 2 KB = 36 MB |
| Total | Less than 50 MB of the 500 MB of the free plan |

Data that leave the database, for 2,000 attempts in one month with documents of 50 KB:

| Request | Estimate |
| --- | --- |
| Runner page, finish, and results page | 2,000 × 4 full documents × 50 KB = 400 MB |
| Review of questions | 2,000 × 10 questions × 2 KB = 40 MB |
| Saves | Almost nothing |
| Total | Less than 1 GB of the 5 GB of the free plan |

## 11. Accounts and sessions

Better Auth does all the work for accounts and sessions. The app does not write its own code for passwords, tokens, or cookies.

The owner asked for "OAuth best practices". The first version has no OAuth provider, thus this document reads the request as the best practices for sessions and tokens. Section 11.3 lists them.

### 11.1 Setup

| | |
| --- | --- |
| Package | `better-auth` 1.7.28 or later. Do not use a version before 1.7.16, which corrected security problems |
| Server configuration | `src/lib/auth/auth.ts` |
| Route Handler | `src/app/api/auth/[...all]/route.ts`, with `toNextJsHandler(auth)` |
| Client | `createAuthClient` from `better-auth/react` |
| Database | `drizzleAdapter(db, { provider: "pg" })` from `better-auth/adapters/drizzle` |
| Plugins | Only `nextCookies()` from `better-auth/next-js`. It must be the last plugin. It lets a Server Action set the session cookie |
| Command line tool | The npm package `auth`: `pnpm dlx auth@latest generate`. It needs Node.js 22.12 or later |
| Check | `GET /api/auth/ok` answers when the handler works |

### 11.2 Configuration

| Option | Value | Reason |
| --- | --- | --- |
| `emailAndPassword.enabled` | `true` | Sign-in with email and password |
| `emailAndPassword.minPasswordLength`, `maxPasswordLength` | 8 and 128 | The defaults |
| `emailAndPassword.autoSignIn` | `true` | A new student is signed in after the sign-up |
| `emailAndPassword.resetPasswordTokenExpiresIn` | 86,400 seconds | A reset link works for 24 hours. The owner sends it by hand, thus one hour is too short |
| `emailAndPassword.revokeSessionsOnPasswordReset` | `true` | A reset ends all sessions of the account |
| `emailAndPassword.sendResetPassword` | A function that gives the URL to the MCP tool | Section 11.6 |
| `verification.storeIdentifier` | `"hashed"` | A copy of the database does not give a reset link that works |
| `session.expiresIn`, `session.updateAge` | 7 days and 1 day | A decision of the owner. These are also the defaults |
| `session.cookieCache` | Off | When a student ends a session, the effect is immediate. The cost is one small query for each request |
| `rateLimit.storage` | `"database"` | The default storage is the memory of one function. On Vercel, the functions do not share memory |
| `rateLimit.customRules` | Section 11.7 | |
| `hooks.before` | A check of the rules of the display name | Section 11.4 |
| `advanced.backgroundTasks.handler` | `waitUntil` from `@vercel/functions` | A task that Better Auth starts in the background completes on Vercel |
| `disabledPaths` | `/request-password-reset`, `/list-sessions`, `/change-email`, `/delete-user`, and each other path that the app does not use | Fewer public endpoints. Sections 11.5 and 11.6 give the reasons |
| Password hash | The default: scrypt | Slow for an attacker. No configuration is necessary |

`disabledPaths` stops only HTTP requests. Server code can still call the same function through `auth.api`. A hook applies to an HTTP request and to a call through `auth.api`.

### 11.3 Sessions and tokens

How a session works:

1. After a sign-in, Better Auth makes a random session token and stores it in the `session` table.
2. The browser gets the token in one cookie. The cookie has a signature that uses `BETTER_AUTH_SECRET`.
3. At each request, the server reads the cookie, checks the signature, and finds the session in the database.
4. A session ends when it is not renewed for 7 days. Better Auth renews a session one time each day, when a request that can write the cookie uses it.

The best practices that the app applies:

| Practice | How |
| --- | --- |
| Scripts cannot read the session cookie | The cookie has `HttpOnly` |
| The app code does not keep a token | The sign-in response of Better Auth contains the token. The app does not read it, and it does not put a token in `localStorage` |
| The token goes only through HTTPS | In production the cookie has `Secure` and the `__Secure-` prefix |
| A different site cannot use the cookie for a change | `SameSite=Lax`, and the origin checks of Better Auth, of Next.js, and of the runner endpoints |
| The server can end a session | Sessions are rows in the database. A deleted row ends the session at the next request |
| A token has a limited life | 7 days with no renewal |
| A new password ends the other sessions | Sections 11.5 and 11.6 |
| A token from the database is not sufficient | The cookie needs the signature, and the signature needs the secret |
| Error messages do not help an attacker | The sign-in gives the same message for an unknown email address and for an incorrect password |
| The secret is long and random | `BETTER_AUTH_SECRET` has 32 characters or more, and each environment has its own value |

Where the code reads a session:

- `src/lib/auth/session.ts` imports `server-only`. It has a function that returns the session, and a function that returns the user or redirects to `/sign-in`.
- These functions call `auth.api.getSession` with the headers of the request.
- Each page, each Server Action, each runner endpoint, and each function of the data access layer for student data uses them. Refer to sections 7.4 and 7.5.
- A runner endpoint does not redirect. It answers with the code `signed_out`. Refer to section 14.4.
- The functions return a small object: the id, the name, and the email address of the user.

A known problem (Better Auth issue 9776): a Server Component cannot write a cookie. If a session read in a Server Component renews the session, the database gets the new end time but the cookie does not. The student is then signed out too early.

- Thus a session read in a Server Component must not renew the session. The option `query: { disableRefresh: true }` of `getSession` does this.
- The reads in Server Actions, in the runner endpoints, and in the Route Handler of Better Auth renew the session, because they can write the cookie.
- A student who only reads pages for 7 days must sign in again.
- The builder must make sure that this is correct for the installed version.

### 11.4 Sign-up, sign-in, and sign-out

**Sign-up: `/sign-up`.**

| Field | Rules |
| --- | --- |
| Display name | 2 to 40 characters, after the removal of spaces at the start and the end. The server removes control characters. The name must have 2 or more visible characters |
| Email address | A correct email address. It is unique |
| Password | 8 to 128 characters |

- The form calls `authClient.signUp.email`. After a successful sign-up, the student is signed in and goes to the `next` path or to `/exams`.
- All persons who have the address of the app can sign up.
- If the email address already has an account, the form says so. Without email verification, a different behavior is not possible.
- A `before` hook of Better Auth checks the rules of the display name on the server, for `/sign-up/email` and for `/update-user`.
- The page tells the student that the leaderboards are public, and that the display name shows on a leaderboard only if the student turns that on.

**Sign-in: `/sign-in`.**

- The form calls `authClient.signIn.email`. After a successful sign-in, the student goes to the `next` path or to `/exams`.
- The error message is always "The email address or the password is incorrect."
- The page has a link to `/sign-up` and a link "Forgot your password?" to `/forgot-password`.

**Sign-out.** The app calls `authClient.signOut()` and then loads `/sign-in`.

**Email address.** A student cannot change the email address in the first version. No email verification exists that could prove the new address.

Each of these changes ends with a full page load. Refer to section 7.5.

### 11.5 Profile functions

| Function | How |
| --- | --- |
| Change the display name | `authClient.updateUser({ name })`. Then the page shows the new name |
| Change the password | `authClient.changePassword` with the current password, the new password, and `revokeOtherSessions: true`. Better Auth deletes all sessions and makes a new session for this device |
| Show the sessions | The data access layer reads the `session` rows of the user. It returns the id of the row, the dates, the user agent, and a mark for the current session. It never returns a token or an IP address |
| End one session | A Server Action gets the id of a session row. It makes sure that the row is a session of the signed-in student, and then it deletes the row |
| End the other sessions | A Server Action deletes all session rows of the student other than the current session |

Two reasons why the page does not use `authClient.listSessions()`:

1. That function sends the token of each session to the browser.
2. That function refuses a session that is older than one day.

The first version has no function to delete an account. This is a decision of the owner. A student who wants their account deleted asks the owner. Refer to section 20.8.

### 11.6 Forgot password: a reset link from the owner

The app has no email service. The owner makes a reset link with the MCP tool `create_password_reset_link` and sends it to the student.

1. The student tells the owner the email address of the account.
2. The owner asks the agent for a reset link for that address.
3. The agent calls `create_password_reset_link` with the email address.
4. The tool looks for the account. If there is none, it returns an error.
5. The tool asks Better Auth for a reset token and returns the URL and the time when it expires.
6. The owner sends the URL in an email to the email address of the account. Thus only a person who can read that mailbox can use the link.
7. The student opens the URL. Better Auth checks the token and sends the browser to `/reset-password?token=…`.
8. The student types a new password. The page calls `authClient.resetPassword` with the new password and the token.
9. Better Auth stores the new hash, deletes the token, and ends all sessions of the account. The student signs in with the new password.

Rules:

- A link works one time and for 24 hours.
- A reset stops all other links of the account: `onPasswordReset` deletes the `verification` rows of the user. A change of the password in the profile (`/change-password`) also deletes them.
- If the token is not valid, the page shows "This link is not valid. Ask for a new link."
- `/forgot-password` is a static page. It tells the student to ask the administrator of the app for a reset link.
- A reset link gives access to an account. The result of the tool stays in the records of the agent, thus the owner must keep those records private.

How the tool gets the URL:

- Better Auth has no public function that makes a reset link. The documented way is `auth.api.requestPasswordReset`, which calls the `sendResetPassword` function of the configuration with the URL.
- In this app, `sendResetPassword` sends no email. It gives the URL back to the tool that made the request. An `AsyncLocalStorage` can connect the two.
- Better Auth can call `sendResetPassword` after `requestPasswordReset` returns. Thus the tool must wait for the URL.
- The HTTP path `/request-password-reset` is disabled. Only the MCP tool can start a reset.

### 11.7 Rate limit

Better Auth limits the requests to its endpoints for each IP address and each path. The counters are in the database.

| Path | Limit | Reason |
| --- | --- | --- |
| `/sign-in/email` | 60 requests in 60 seconds | The default is 3 in 10 seconds. A full class on one campus network has one IP address, and the default stops it |
| `/sign-up/email` | 300 requests in one hour | A full class can sign up in one lesson. A program cannot make more than 7,200 accounts in one day from one address |
| All other paths | The defaults of Better Auth | |

- These limits are for one IP address and one path. They are a balance: a class can sign in, and a program cannot try thousands of passwords each minute.
- On Vercel, the `x-forwarded-for` header contains the IP address of the client. Better Auth uses it by default.
- The rate limit does not apply to a call through `auth.api` from server code.
- The maintenance job deletes old counters. Better Auth does not delete all of them (issue 12557).
- These limits do not stop a person who wants to use up the free plan. Section 24 lists this risk.

### 11.8 Not in the first version, and how to add it later

| Feature | How to add it |
| --- | --- |
| Sign-in with an OAuth provider | The `socialProviders` option of Better Auth, and a button on the sign-in page |
| Email for a password reset and for email verification | A domain, an email service, and a `sendResetPassword` function that sends the URL by email |
| A check of new passwords against lists of stolen passwords | The `haveIBeenPwned` plugin |
| A block for programs on the sign-up page | The `captcha` plugin with Vercel BotID |
| OAuth for the MCP server | The `@better-auth/mcp` package |

## 12. Admin MCP server

The MCP server is the only way to manage exams. It is one Route Handler in the app, thus it uses the same validation code and the same database code as the pages.

### 12.1 Endpoint

| | |
| --- | --- |
| URL | `POST /api/mcp` on the production domain |
| File | `src/app/api/mcp/route.ts` |
| Protocol | MCP with the Streamable HTTP transport, with no session. The current revision of the protocol is 2026-07-28 |
| Packages | `mcp-handler` 2.x, `@modelcontextprotocol/server` 2.x, and `zod` 4. Use exact versions in `package.json` |
| Other services | None. The server needs no Redis and no SSE route |

Rules:

- The file exports only `POST` and `maxDuration = 60`. Next.js answers all other methods with the status 405.
- The file exports no other route segment config. With `cacheComponents`, the exports `dynamic`, `revalidate`, `fetchCache`, and `runtime` are errors.
- The handler makes a new server object for each request. `mcp-handler` does this. The database client is at the module level.
- Set these options: `capabilities: { tools: { listChanged: false } }` and `maxSubscriptions: 0`. Thus no request stays open. An open request uses the function time of the free plan.
- `mcp-handler` also serves clients that use an older revision of the protocol.
- The project must have only one copy of `zod`. Two copies cause type errors.
- `src/proxy.ts` must not match `/api/mcp`. The MCP endpoint does not use cookies and must not get a redirect to the sign-in page.

### 12.2 Token

The environment variable `MCP_ADMIN_TOKEN` holds the token. Section 20 gives the steps to make it and to put it in Vercel.

- The agent sends the header `Authorization: Bearer <token>` with each request.
- The server compares the SHA-256 digests of the two values with `timingSafeEqual`. Thus the time of the comparison does not tell an attacker a part of the token.
- Use `withMcpAuth(handler, verifyToken, { required: true })` of `mcp-handler`. `verifyToken` returns `undefined` for a missing or incorrect token. It must not throw, because the package writes a thrown error to the log.
- A request with a missing or incorrect token gets the status 401 with a `WWW-Authenticate: Bearer` header.
- If `MCP_ADMIN_TOKEN` is not set, or has fewer than 32 characters, the server refuses all requests.
- If a request has an `Origin` header that is not the origin of the app, the server answers with the status 403. The MCP specification requires this check. A request with no `Origin` header continues, because an agent sends none.
- The token must not be in a URL. The server must not write the token to a log.

The token gives full control of all exams, shows all answer keys, and can make a reset link for each account. Keep it as safe as a root password.

### 12.3 Rules for all tools

- A tool name uses lowercase letters and underscores.
- Each tool has a `title`, a `description`, an `inputSchema` made with `z.object`, and an `outputSchema`.
- The description says what the tool does, what it returns, and which other tool to use for a related task.
- Each result has `structuredContent` and one text block with the same data as JSON.
- An error that the agent can correct is a result with `isError: true`. Its text tells the agent the next step.
- The tools that only read data have the annotation `readOnlyHint: true`. `delete_exam` has `destructiveHint: true`.
- The `exam` argument of a tool is an open object in the `inputSchema`. The handler validates it with the full schema of section 8. Reason: the JSON Schema that the SDK makes from a Zod schema loses some rules, and a large schema in the list of tools costs tokens in each session of the agent.
- Each call writes one line to the log: the tool, the slug, the result, and the duration. The line does not contain the token, an exam document, or a reset link.
- The SDK refuses a call with an argument of an incorrect type, or with an unknown tool name, before the handler of the tool runs: such a call gets the error of the SDK and no log line.

### 12.4 Tools

| Tool | Type | Input | Result |
| --- | --- | --- | --- |
| `get_exam_schema` | Read | None | The JSON Schema of the exam document, the rules of sections 8.4 and 8.5 as text, and one example |
| `list_exams` | Read | `status` (optional) | For each exam: slug, title, status, version, number of questions, time limit, number of attempts, number of leaderboard entries, date of the last change, and URL |
| `get_exam` | Read | `slug` | The status, the version, the URL, and the exam document with the answer key |
| `create_exam` | Write | `exam`. `status`: `"published"` (default) or `"draft"` | Slug, version 1, status, and URL |
| `replace_exam` | Write | `slug`, `exam` | Slug, the new version, and URL. The full document replaces the current document |
| `set_exam_status` | Write | `slug`, `status` | Slug and status |
| `delete_exam` | Delete | `slug`, `confirmAttemptCount` (optional) | The numbers of deleted versions, attempts, and leaderboard entries |
| `create_password_reset_link` | Write | `email` | A URL, the time when it expires, and the email address of the account. Refer to section 11.6 |

Details:

- **Errors of an exam document.** `create_exam` and `replace_exam` validate the full document before they store it. If the document has an error, the tool stores nothing and returns the list of errors of section 8.4. Thus the agent can correct the document and call the tool again.
- **`create_exam`.** With the default status, the exam shows in the exam list immediately. With `"draft"`, the result says that students cannot see the exam until its status is `published`.
- **`create_exam` with a slug that exists.** The tool returns an error. The error tells the agent to use `replace_exam`, or to select a different slug.
- **`replace_exam`.** The `slug` in the document must be equal to the `slug` argument. If the new document is equal to the current document, the tool makes no new version and says so.
- **`set_exam_status`.** It applies the rules of section 9.1. An error tells the agent which changes of status are permitted.
- **`delete_exam`.** If the exam has no attempts, the tool deletes it. If the exam has attempts, `confirmAttemptCount` must be equal to the number of attempts. If it is absent or different, the tool deletes nothing and the error gives the number. The error also tells the agent that `set_exam_status` with `archived` hides the exam and keeps the results.
- **`list_exams`.** It returns a maximum of 200 exams and says if the list is not complete.

### 12.5 How the owner connects an agent

Keep the token in an environment variable of the computer of the owner, for example `EXAMINATOOOOOR_MCP_TOKEN`. Example for Claude Code:

```bash
claude mcp add --transport http examinatooooor https://<production-domain>/api/mcp \
  --header "Authorization: Bearer $EXAMINATOOOOOR_MCP_TOKEN"
```

- With the variable, the token is not in the history of the shell.
- Do not put a file that contains the token in git. A configuration file of the agent in the repository must use `${EXAMINATOOOOOR_MCP_TOKEN}`, not the value.
- Use the production domain. The standard Deployment Protection of Vercel puts the preview deployments behind a login, and then an agent cannot call them.
- For local work, the URL is `http://localhost:3000/api/mcp` with the token of `.env.local`.

### 12.6 Limits

| Limit | Value |
| --- | --- |
| Body of a request | 4 MiB (default of the SDK). Vercel permits 4.5 MB |
| Exam document | 512 KB (section 8.4) |
| Duration of a request | 60 seconds |
| Output of the agent | The agent must write the full `exam` argument as output tokens. A document of 50 KB is about 15,000 tokens. Thus an exam of more than 100 questions is not practical in the first version |

## 13. Exam list and exam page

### 13.1 Exam list: `/exams`

This page is the main page of the app. The address `/` goes to it.

- The list shows all `published` exams. The exam that was published last is first.
- Below it, a group with the title "Closed" shows the `archived` exams of which the student has an attempt. The group does not show if it is empty.
- Each exam is a row or a card of `STYLE.md` section 13.1: title, status, meta data, and ring set. A press opens the exam page.
- The empty state has the title "No exams yet" and the text "Your exams show here."

The status of an exam for a student:

| Condition | Status | Rings |
| --- | --- | --- |
| The student has an attempt in progress | In progress | Progress and Time of that attempt |
| The student has an attempt that is "Time ended" (section 14.9) | Time ended, with the neutral chip | Progress of that attempt, and a full Time ring |
| The student has one or more finished attempts, and no attempt in progress | Passed or Failed, from the best attempt | All values of the best attempt |
| The student has no attempts | Not started | Only the tracks |

### 13.2 Exam page: `/exams/[slug]`

This page is the URL of an exam. The owner can give this URL to the students.

```
+------------------------------+
| EXAM                         |  eyebrow
| Biology · Unit 3             |  page title
| Cells, energy, and membranes |  description (Markdown)
| +--------------------------+ |
| | 30 questions    60 min   | |  facts
| | Pass mark 60%   1 of 3   | |
| +--------------------------+ |
| [       Start exam        ]  |  main action
| Your attempts                |
| +--------------------------+ |
| | Attempt 1 · Nov 20   86% | |  one row for each attempt
| +--------------------------+ |
| Leaderboard >                |  link to /leaderboard/[slug]
| +--------------------------+ |
| | Show my best score  (o)  | |  switch, section 17.1
| +--------------------------+ |
+------------------------------+
```

Facts: the number of questions, the time limit, the pass mark, and the attempts that the student used. An exam with no time limit shows "No time limit". An exam with no limit of attempts shows only the number of attempts that the student used.

The main action:

| Condition | Main action |
| --- | --- |
| The student has an attempt in progress | "Continue exam". It opens the runner |
| The student has an attempt that is "Time ended" | "Show results". It finishes the attempt and opens the results page (section 14.9) |
| The exam is `published`, and the student can start an attempt | "Start exam" |
| The student used all attempts | No button. The text "You used all attempts" |
| The exam is `archived` | No button. An information banner with the text "This exam is closed" |

- If the exam has a time limit or a limit of attempts, "Start exam" opens a dialog first. The dialog tells the student the time limit and the number of this attempt. It tells the student that the timer cannot stop.
- "Your attempts" shows one row for each attempt: the number of the attempt, the date, the score, and a Passed or Failed chip. A row of a finished attempt opens its results page.
- The switch shows only if the student has a finished attempt of this exam.
- The app shows a date in the time zone and the format of the device.

## 14. Attempt

The runner has the look of `STYLE.md` sections 6.5 and 13.3 to 13.7. This section gives the behavior.

### 14.1 States

```
               submit, not later than the deadline
in_progress ------------------------------------> submitted
     |
     |         the deadline passes
     +------------------------------------------> timed_out
```

- `submitted` and `timed_out` are the two states of a finished attempt. A finished attempt never changes.
- A student has a maximum of one attempt `in_progress` for each exam.
- **"Time ended"** is the name for an attempt that is still `in_progress` in the database more than 10 seconds after its deadline. Such an attempt waits for its finish. Refer to section 14.9.

### 14.2 Start

The start is a Server Action. It starts an attempt only if all these conditions are true:

1. The student is signed in.
2. The exam is `published`.
3. The student has no attempt `in_progress` for this exam. If there is one, the action opens that attempt and does not make a new one. If that attempt is "Time ended", the action finishes it first.
4. The current version has no limit of attempts, or the student has fewer attempts than the limit. An attempt in each state counts.

The new attempt stores:

- the current version of the exam,
- the number of the attempt (1 for the first attempt of this student for this exam),
- the start time, from the clock of the database,
- the deadline: the start time plus the time limit, or no deadline.

Two requests at the same time must not make two attempts. The unique index of section 10.3 prevents this. Then the action redirects to the runner.

### 14.3 What the runner gets

The page of the runner gets these data from the server:

- The title of the exam, and the questions in the order of the document. Each question has its prompt, its options, and its points. It has no `correct` flag and no explanation.
- The answers and the flags that the student already saved.
- The deadline.

All questions load at the same time. A change of question does not make a request to the server. The runner writes the number of the current question into the address with `window.history.replaceState`, for example `?q=7`.

### 14.4 Endpoints of the runner

The runner talks to the server through three Route Handlers.

| Endpoint | Purpose | Body of the request | Answer |
| --- | --- | --- | --- |
| `GET /api/attempts/[attemptId]/state` | Read the state | None | The state, the deadline, and the saved answers and flags |
| `POST /api/attempts/[attemptId]/answers` | Save the answer and the flag of one question | `{ questionId, optionIds, flagged }` | Confirmation |
| `POST /api/attempts/[attemptId]/submit` | Finish the attempt | `{ answers: [{ questionId, optionIds, flagged }] }` | The URL of the results page |

Rules of the three endpoints:

- Each answer of an endpoint contains the time of the database. The runner uses it to correct its clock. Refer to section 14.7.
- Each endpoint checks the session and the owner of the attempt. It does not redirect.
- An error is a JSON object with a code:

| Code | HTTP status | Meaning |
| --- | --- | --- |
| `signed_out` | 401 | No valid session |
| `not_found` | 404 | The attempt does not exist, is an attempt of a different student, or its exam was deleted |
| `finished` | 409 | The attempt is finished. The answer contains the URL of the results page |
| `invalid` | 422 | The body is not correct, or an id is not in the exam |

- A `POST` endpoint accepts a request only if its `Origin` header is the origin of the app, and its body is JSON.
- An endpoint never returns a part of the answer key.
- The format of these endpoints must stay compatible. After a deployment, an open runner of the previous deployment still calls them.

Why these are Route Handlers and not Server Actions:

1. Next.js sends the Server Actions of one browser one at a time. A slow save would block the submit at time zero.
2. The runner can stop a request that takes too long and send it again. A Server Action cannot be stopped.
3. A request with `keepalive` continues when the student closes the page. A Server Action does not.
4. A deployment changes the ids of the Server Actions, but not the address of a Route Handler.

### 14.5 Answers

- The student can change an answer and move between the questions in each direction until the attempt is finished.
- The student can flag a question. A flag has no effect on the score.
- The runner does not show if an answer is correct.
- The runner saves each change. It waits 500 ms after the last change of a question, then it sends the answer and the flag of that question.
- The runner sends an answer that is not saved immediately when the student moves to a different question.
- When the page goes to the background or closes, the runner sends the answers that are not saved with `keepalive`.
- The runner shows no message when a save is successful.

The server accepts a save only if all these conditions are true:

1. The attempt is an attempt of the signed-in student.
2. The attempt is `in_progress`.
3. The time of the database is not later than the deadline plus 10 seconds.
4. The question is in the version of the attempt, and each option is an option of that question.
5. A `single_choice` answer has zero options or one option.

- An answer with zero options means "not answered".
- A save replaces the stored answer of that one question. It does not change the answers of the other questions.
- The save is the one statement of section 10.4. The server does not read the exam document for a save.

### 14.6 A save that fails

- The runner stops a request that has no answer after 10 seconds.
- The runner keeps the answer in memory and tries again after 1, 2, 4, 8, and then each 30 seconds.
- After the first failure, the banner of `STYLE.md` section 11.15 shows above the question card. It goes away when all answers are saved.
- If the student tries to close the page while an answer is not saved, the browser shows its usual warning.
- With the code `signed_out`, the banner shows a link to the sign-in page. The link opens in a new tab, thus the runner keeps the answers that are not saved.
- With the code `finished`, the runner opens the results page.
- With the code `not_found`, the runner shows "This exam is not available" and a link to the exam list.

### 14.7 Time

- The deadline of the server is the only limit. The clock of the device does not change it.
- **Tolerance.** The server accepts a save and a submit until 10 seconds after the deadline. The 10 seconds allow for the delay of the network. This is the only time limit of the server, and all rules use it.
- **Clock.** The runner calls the `state` endpoint when it starts and each time the page shows again. From each answer of an endpoint, it calculates the difference between the clock of the database and the clock of the device. The timer uses this difference.
- The timer capsule uses the states and the limits of `STYLE.md` section 13.7: warning at 10% of the time, critical at 60 seconds.
- The choice to hide the time stays in the browser of the student.

When the timer gets to zero:

1. The runner locks the answers and opens a dialog with the title "Time is up".
2. The runner sends the submit request with the answers that are not saved.
3. If the request is successful, the dialog shows "Your answers are submitted." and the button "Show results".
4. If the request fails, the runner tries again until 10 seconds after the deadline.
5. After that, the dialog shows "The app uses the answers that it saved." and the button "Show results". The button sends the submit request again and opens the results page when the request is successful.

### 14.8 Submit and finish

- On the last question, the main button is "Submit exam". The question navigator also has a "Submit exam" button.
- A dialog asks for a confirmation. It shows the number of questions with no answer and the number of flagged questions.
- The submit request contains only the answers that the server did not confirm. For each one, the server applies the rules of a save and replaces the stored answer of that question.
- A submit of an attempt that is already finished changes nothing. The answer has the code `finished`, and the student goes to the results page.

The time of the request decides the result. The clock is the clock of the database.

| Time of the submit request | Answers of the request | State | End time |
| --- | --- | --- | --- |
| The exam has no deadline, or the time is not later than the deadline | Accepted | `submitted` | The time of the request |
| Later than the deadline, and not later than the deadline plus 10 seconds | Accepted | `timed_out` | The deadline |
| Later than the deadline plus 10 seconds | Ignored | `timed_out` | The deadline |

When the server finishes an attempt, it does these steps in one database transaction:

1. It reads the attempt with a lock. If the attempt is finished, it stops.
2. It stores the answers of the request, if the table permits them.
3. It reads the exam document of the version and calculates the score with the rules of section 15.1.
4. It stores the score, the end time, the duration, and the state.

### 14.9 An attempt that passes its deadline

A student can close the browser before the timer gets to zero. No request then tells the server that the time ended. The attempt becomes "Time ended".

- **No page read finishes the attempt.** A render must not change data. Refer to section 7.5.
- **What the student sees.** The exam list and the exam page show the status "Time ended" with the neutral chip. The main action is "Show results". This button sends the submit request with no answers. The server finishes the attempt with the third row of the table of section 14.8, and the results page opens.
- **The runner.** The address of the runner of such an attempt shows the "Time is up" dialog of section 14.7, step 5.
- **A new attempt.** The start of a new attempt finishes the old attempt first. Refer to section 14.2.
- **The maintenance job.** Each hour, the job finishes all attempts that are "Time ended". Refer to section 20.5.
- Until it is finished, such an attempt is not the best attempt, and it is not on a leaderboard.

### 14.10 Leave

- The close button opens a dialog with the title "Leave the exam?" and the buttons "Leave" and "Stay".
- The text of the dialog: "Your answers are saved." If an answer is not saved, the text is "The app saves your answers before you leave." For an exam with a time limit, the text continues: "The timer does not stop."
- If the student presses "Leave", the runner sends the answers that are not saved and waits for its requests. If all answers are saved, the exam page opens. The attempt stays `in_progress`, and the student can continue it later.
- If the answers are still not saved after the wait, the dialog stays open and its text is "Some answers are not saved. Check your connection, or sign in again." The buttons are "Leave anyway" and "Stay". "Leave anyway" opens the exam page.
- If the time ends, the attempt is finished, or the exam is not available during the wait, the runner does not open the exam page. The dialog closes, and the runner shows the next step of that condition.
- An attempt with no time limit can stay `in_progress` for an unlimited time.

### 14.11 Special conditions

| Condition | Behavior |
| --- | --- |
| The student opens the runner in two tabs or on two devices | A save replaces the answer of one question only, and a submit sends only answers that are not confirmed. Thus an old tab cannot replace newer answers of other questions. The first submit finishes the attempt. The other tab gets the code `finished` at its next request |
| The runner shows again after it was hidden | The runner calls the `state` endpoint. It takes the saved answers of the server, puts its own answers that are not confirmed on top, and corrects its clock |
| The student loads the page again | The runner shows the saved answers and the correct time. The address keeps the number of the current question |
| The owner changes the exam during an attempt | The attempt continues with its version |
| The owner deletes the exam during an attempt | The next request gets the code `not_found` |
| The owner deploys the app during an attempt | An open runner continues to work, because the endpoints keep their addresses and their format |
| The session ends during an attempt | The next request gets the code `signed_out` |
| The student opens the URL of a finished attempt in the runner | The results page opens |
| A student opens the URL of an attempt of a different student | "Not found" page |
| A page in the history of the browser shows "Continue exam" for a finished attempt | The link opens the address of the runner, which opens the results page |

## 15. Results and review

### 15.1 Score rules

- Each question has a number of points. The default is 1.
- `single_choice`: the student gets the points if the selected option is the correct option.
- `multiple_choice`: the student gets the points only if the selected options are exactly the correct options.
- A question with no answer gives zero points. No answer gives negative points.
- Score in points: the sum of the points that the student got. Maximum: the sum of the points of all questions.
- The database stores the points and the maximum. It does not store a percent.
- The UI shows the percent as a whole number: points × 100 ÷ maximum, always rounded down. Thus 59.9% shows as 59%, and only a full score shows 100%.
- Passed: points × 100 ≥ `passMarkPercent` × maximum.
- The code uses integers for the percent and for the pass mark. It does not use numbers with a decimal point.
- Duration: the end time minus the start time, in seconds.
- Only the server calculates a score. No request from the browser contains a score.

The rings use these values (`STYLE.md` section 12.1):

| Ring | Value |
| --- | --- |
| Score | Points ÷ maximum. The pass mark is `passMarkPercent` |
| Progress | Questions with an answer ÷ all questions |
| Time | Duration ÷ time limit. An exam with no time limit has no Time ring |

### 15.2 Results page: `/exams/[slug]/results/[attemptId]`

The page has the layout of `STYLE.md` section 13.8. It shows only a finished attempt of the signed-in student. If the attempt is `in_progress`, the runner opens.

From top to bottom:

1. The page header. The eyebrow is the title of the exam.
2. The hero card with the ring set, the score, and the pass mark. Below it, a Passed or Failed chip.
3. The numbers of the metrics.
4. If the attempt is `timed_out`: an information banner with the text "The time ended. The app submitted your saved answers."
5. The leaderboard card with the switch of section 17.1 and a link to the leaderboard of the exam.
6. The button "Try again", if the exam is `published` and the student can start an attempt. It has the same behavior as "Start exam".
7. The review list: one row for each question, in the order of the document. A press opens the review of that question.

### 15.3 Review of a question: `/exams/[slug]/results/[attemptId]/questions/[number]`

`number` is the position of the question in the document of the version, from 1.

- The page has the look of `STYLE.md` section 13.9: the question card with the review states of the options, the result chip, and the explanation.
- The page has links to the previous question, to the next question, and back to the results.
- The copy button is on the card. Refer to section 16.
- The page reads only that question from the database, not the full document.
- The review of a finished attempt is always open. This is a decision of the owner. Thus a student can read the review of an old attempt during a retake.

**The rule for the answer key.** The answer key gets to a browser only on a review page, and only for a finished attempt of the signed-in student.

## 16. Copy as Markdown

In the review, each question card has one copy button. Its place and its look are in `STYLE.md` section 13.4, with the addition of section 7.10.

A press copies the question to the clipboard as Markdown text. The student can then paste it into a chat with their own AI agent, and ask why an answer is correct.

The runner has no copy button. This is a decision of the owner.

### 16.1 Text

````markdown
# Biology · Unit 3: question 7 of 30

Which organelle makes most of the ATP in a eukaryotic cell?

Choose one answer.

- **A.** The nucleus
- **B.** The mitochondrion
- **C.** The Golgi apparatus
- **D.** The ribosome

**My answer:** A (incorrect)

**Correct answer:** B

**Explanation:** The inner membrane of the mitochondrion makes ATP by oxidative phosphorylation.
````

### 16.2 Rules

- The letters follow the order of the options in the exam document. They are the letters that the student sees.
- The prompt, the options, and the explanation keep their Markdown source.
- An option with more than one line stays one item of the list. The function indents its other lines.
- The line below the prompt is "Choose one answer." or "Choose all correct answers."
- With no answer, the text has the line `**My answer:** none (not answered)`.
- A `multiple_choice` question gives the letters with commas, for example `**Correct answer:** A, C`.
- If the question has no explanation, the text has no explanation line.
- After a successful copy, the icon changes to a check mark for 2 seconds. A screen reader gets the message "Copied".
- If the browser refuses the clipboard, the button stays the same and a screen reader gets the message "Copy failed".
- One pure function makes the text. It has unit tests.

## 17. Leaderboard

### 17.1 Opt-in

- A student is on the leaderboard of an exam only if the student has a leaderboard entry for that exam. The default is no entry.
- One switch makes or deletes the entry: "Show my best score on the public leaderboard". It uses the switch of `STYLE.md` section 11.10.
- The help text below the switch is: "All visitors of this app see your display name, your best score, its time, and the number of that attempt."
- The switch is on the results page, on the exam page, and on the leaderboard page of the exam. It shows only if the student has a finished attempt of that exam.
- When the entry exists, the leaderboard always shows the best attempt of the student. The student does not publish each attempt.
- The student can turn the switch off at all times. The student then goes off the leaderboard immediately.

The switch calls a Server Action.

- The action makes an entry only if the signed-in student has a finished attempt of that exam.
- The switch shows the state that the server confirmed. If the action fails, the switch goes back to its previous position and a banner tells the student.
- Thus a student never thinks that they are off the leaderboard while the entry still exists.

### 17.2 Order rule

The same rule selects the best attempt of a student and gives the order of the students.

1. The higher score is first. The score is points ÷ maximum, compared with no loss of precision.
2. If the scores are equal, the shorter duration is first.
3. If the durations are equal, the earlier end time is first.

- All finished attempts of the exam count, from all versions. The division by the maximum makes versions with different maximum points comparable.
- `maxAttempts: 1` limits each account to one attempt of an exam. It does not stop a person who makes a second account, because the sign-up is open.

### 17.3 What a row shows

| Part | Content |
| --- | --- |
| Rank | The position in the order, from 1 |
| Name | The display name of the student at this moment. For a signed-in student, their own row has a "You" chip |
| Second line | The duration, and the number of the attempt that is the best attempt, for example `31:02 · attempt 2` |
| Score | The percent of section 15.1, as a numeral in the Score color |

A row never shows an email address. A leaderboard gives no other data of a student.

### 17.4 Pages

The two pages are public. A visitor needs no account to see them.

**List of leaderboards: `/leaderboard`.** A grouped list with one row for each `published` exam that has one or more entries. A row shows the title of the exam and the number of students on its leaderboard. A press opens the leaderboard of the exam. The empty state has the title "No results yet" and the text "The ranking shows here after the first exam."

**Leaderboard of an exam: `/leaderboard/[slug]`.**

```
+------------------------------+
| BIOLOGY · UNIT 3             |  eyebrow: title of the exam
| Leaderboard                  |  page title
| +--------------------------+ |
| | Show my best score  (on) | |  switch, section 17.1
| | Your rank: 3 of 12       | |  only if the student has an entry
| +--------------------------+ |
| +--------------------------+ |
| | 1 (AB) Ana B.        98% | |
| |    31:02 · attempt 1     | |
| | 2 (LM) Luis M.       95% | |
| |    28:40 · attempt 2     | |
| | 3 (GB) Gian  [You]   86% | |
| |    42:10 · attempt 1     | |
| +--------------------------+ |
+------------------------------+
```

- The page shows the first 100 rows.
- For a signed-in student, the card at the top shows the switch and the rank of the student, also if the rank is higher than 100.
- For a visitor with no session, the card at the top shows a link to the sign-in page. The page then has no switch, no rank, and no "You" chip.
- The empty state has the title "No results yet" and a sentence that tells the visitor how to get on the leaderboard.
- The exam page and the results page link to this page.
- The tab bar and the sidebar show the three destinations to a visitor. Exams and Profile send a visitor to the sign-in page.

### 17.5 Rules

- All visitors can see a leaderboard. This is a decision of the owner.
- The title of a `published` exam is public when the exam has a leaderboard entry.
- The page reads the database at each view. It has no cache and no live update.
- The part of the page that needs the session has its own `<Suspense>` boundary. The list does not need a session.
- A leaderboard entry is deleted when the student turns the switch off, when the owner deletes the account of the student, or when the owner deletes the exam.
- A new name of a student shows on the leaderboard at the next view.
- An attempt that is "Time ended" shows on the leaderboard after it is finished. The maintenance job does this each hour.

## 18. Profile

The page is `/profile`. It uses cards and grouped lists of `STYLE.md`.

```
+------------------------------+
| Profile                      |
| Account                      |
| +--------------------------+ |
| | Display name       Gian >| |
| | Email      gian@uni.edu  | |
| +--------------------------+ |
| Appearance                   |
| +--------------------------+ |
| | ( System | Light | Dark )| |
| +--------------------------+ |
| Security                     |
| +--------------------------+ |
| | Change password         >| |
| +--------------------------+ |
| Sessions                     |
| +--------------------------+ |
| | Chrome on macOS  [This]  | |
| | Safari on iPhone  Sign out|
| +--------------------------+ |
| [ Sign out of other sessions]|
| [ Sign out ]                 |
+------------------------------+
```

| Part | Behavior |
| --- | --- |
| Display name | The student can change it. 2 to 40 characters. It is the name on the public leaderboards. It is not unique |
| Email | The page shows it. The student cannot change it in the first version |
| Appearance | The theme switch of the related plan |
| Change password | A sheet with two fields: the current password and the new password. A successful change ends all other sessions of the student |
| Sessions | One row for each session: the browser and the system, the date of the sign-in, and a "This device" chip for the current session. Each other row has a "Sign out" button |
| Sign out of other sessions | It ends all sessions other than the current session |
| Sign out | It ends the current session and opens the sign-in page |

- The page has no function to delete the account. This is a decision of the owner.
- Section 11 gives the rules for passwords and sessions.

## 19. Security and privacy

### 19.1 Threats and controls

| Threat | Control |
| --- | --- |
| The browser reads the answer key during an attempt | The data access layer gives the runner only the public form of each question (sections 7.4 and 14.3). Test 2 of section 21.2 covers the function that removes the answer key |
| A student changes a score | No request contains a score. Only the server calculates it (section 15.1) |
| A student reads or changes the data of a different student | Each query has the user id of the session. The result is "Not found" |
| A visitor reads the data of a student | A leaderboard gives only the display name, the score, the duration, and the number of the attempt, and only for a student with an entry. All other pages need a session |
| A student answers after the deadline | The clock of the database, and the conditions of each save (sections 10.3 and 14.5) |
| A different site uses the session of a student | The session cookie has `SameSite=Lax`. Next.js checks the origin of each Server Action. Better Auth checks the origin of each auth request. The runner endpoints check the `Origin` header |
| A script in the content of an exam | Markdown renders as React elements. HTML source shows as text. Links and images accept only `https` addresses |
| A stolen session cookie | The cookie has `HttpOnly` and `Secure`. A session ends when it is not renewed for 7 days. The student can end each session in the profile |
| A person guesses passwords | The rate limit and the slow password hash of section 11 |
| A copy of the database gets out | The database stores passwords only as hashes |
| A person calls the MCP endpoint | The token check of section 12.2 |
| A person calls the maintenance endpoint | The `CRON_SECRET` check of section 20.5 |
| A person reads the tables through the Data API of Supabase | The Data API is off. Row Level Security is on with no policies, thus a request through the Data API gets no rows if the API is turned on by mistake |
| The sign-in page sends a student to a different site | The check of the `next` path (section 7.8) |
| A secret gets into the code or into the browser | Secrets are only in environment variables. No variable has the prefix `NEXT_PUBLIC_`. Server files import `server-only` |
| A different site shows the app in a frame | The header `frame-ancestors 'none'` |

### 19.2 HTTP headers

`next.config.ts` sets these headers for all routes.

| Header | Value |
| --- | --- |
| `Content-Security-Policy` | Start from the example "Without Nonces" of the guide `content-security-policy.md`. Change `img-src` to `'self' https: data:` |
| `X-Content-Type-Options` | `nosniff` |
| `Referrer-Policy` | `strict-origin-when-cross-origin` |
| `Permissions-Policy` | `camera=(), microphone=(), geolocation=()` |

- The policy has no nonce. A nonce needs a full render at each request, and it does not work with the static shell of Cache Components. The guide says this.
- Thus `script-src` contains `'unsafe-inline'`. The controls against a script in content are React and the Markdown rules of section 8.5.
- `img-src` permits `https` images, because a question can show an image from a different site. Each such image has `referrerPolicy="no-referrer"`.

### 19.3 Input

- Each Server Action, each runner endpoint, and each MCP tool validates its input with a Zod schema before it uses a value.
- A text from a student goes to the database only as a parameter of a query. The code does not put it into SQL text.
- The answers of a student contain only ids. The server accepts only ids that are in the version of the attempt.

### 19.4 Privacy

| Data | Who can see it |
| --- | --- |
| Email address | The student and the owner |
| Display name | The student and the owner. All visitors see it on a leaderboard where the student has an entry |
| Password | Nobody. The database has only a hash |
| Sessions | The student sees the browser, the system, and the date of each session in the profile. The owner can also see the IP address in the database |
| Attempts: answers, scores, and times | The student and the owner |
| Best score of an exam, its time, and the number of that attempt | All visitors, only if the student has a leaderboard entry for that exam |

- The owner can see all data, because the owner operates the database.
- The app sets only the cookies that the sign-in needs. The theme is in the storage of the browser.
- The app has no analytics and no scripts from a different site.
- A student who wants their data removed asks the owner. The owner deletes the user in the Supabase dashboard. The database then deletes the sessions, the attempts, and the leaderboard entries of that user.
- The sign-up page tells the student, in two sentences, what the app stores and where the display name shows.
- The owner turns off the use of the content for AI model training in Vercel (section 20.3).

## 20. Operations

### 20.1 Environments

| Environment | App | Database |
| --- | --- | --- |
| Local | `pnpm dev` on the computer of the owner | The Supabase project |
| Preview | Preview deployments of Vercel | The Supabase project |
| Production | The production domain | The Supabase project |

The owner decided to use one database for all environments. The setup is short, but a mistake in local work or in a preview deployment can change the data of the students. These rules reduce the risk:

- The automated tests use no database. Refer to section 21.
- After students use the app, the owner makes a dump of the database before each migration. Refer to section 20.6.
- For local work, the owner uses a test account, not the account of a student.

A second Supabase project for development can be added later. Only the environment variables change.

### 20.2 Environment variables

| Variable | Used for | Environments | Notes |
| --- | --- | --- | --- |
| `POSTGRES_URL` | All database access of the app | All | The transaction pooler of Supabase, port 6543 |
| `POSTGRES_URL_NON_POOLING` | Migrations and database dumps | Local | The session pooler of Supabase, port 5432 |
| `BETTER_AUTH_SECRET` | Better Auth | All | A different value for production and for local work. Make it with `openssl rand -base64 32` |
| `BETTER_AUTH_URL` | Better Auth | Production and local | The address of the app. Do not set it for Preview: Better Auth then takes the address from the request |
| `MCP_ADMIN_TOKEN` | MCP server | Production and local | A different value for each. Make it with `openssl rand -hex 32` |
| `CRON_SECRET` | Maintenance job | Production | 16 characters or more. Vercel sends it with each scheduled request |

- The two `POSTGRES_` names are the names that the Supabase integration of the Vercel Marketplace makes. After the installation, check the port of each value.
- `src/lib/env.ts` reads and validates all variables with Zod. If `POSTGRES_URL` or `BETTER_AUTH_SECRET` is missing or incorrect, the app stops with a message that names the variable.
- `MCP_ADMIN_TOKEN` and `CRON_SECRET` are optional, because Preview does not have them. Without its variable, an endpoint refuses all requests.
- No variable has the prefix `NEXT_PUBLIC_`. The browser gets none of them.
- In Vercel, each secret that the owner makes has the type "Secret". Such a value cannot be read again after it is saved.
- `.env.local` holds the local values. `.gitignore` already excludes all `.env` files.

### 20.3 First setup

Only the owner can do these steps, because they need the accounts of the owner. The table shows the part of the build order that needs each step. The README of the repository must contain the steps with the exact commands, from part 1.

| # | Step | Needed for |
| --- | --- | --- |
| 1 | Install the Vercel CLI and link the repository to a Vercel project | Part 1 |
| 2 | Make the database: install the Supabase integration from the Vercel Marketplace on the free plan. Connect it to all environments | Part 1 |
| 3 | Select a Supabase region near the students. Set the function region of the Vercel project to the nearest region. The default region of Vercel is in the United States | Part 1 |
| 4 | In the Supabase project, turn the Data API off: Integrations, then Data API, then "Enable Data API" | Part 1 |
| 5 | Make `BETTER_AUTH_SECRET` and `CRON_SECRET` and add them to Vercel. Set `BETTER_AUTH_URL` to the production address | Part 1 |
| 6 | Get the variables for local work with `vercel env pull`. Add the local-only values to `.env.local` | Part 1 |
| 7 | In the settings of the Vercel team, turn off the use of the project content for AI model training | Part 1 |
| 8 | Make `MCP_ADMIN_TOKEN` and add it to Vercel. Add a different local value to `.env.local` | Part 2 |
| 9 | Install the packages and apply the database schema: `pnpm install`, then `pnpm db:migrate` (section 20.6). This is the first TLS connection to Supabase | Part 1 |
| 10 | Deploy to production. Check that `/api/auth/ok` answers and that a sign-up of a test account works. Then do the checks after the first deployment (README) | Part 1 |
| 11 | Connect the agent (section 12.5) and call `get_exam_schema` | Part 2 |

How to make a secret and add it to Vercel:

```bash
openssl rand -hex 32          # copy the output: it is the MCP token
vercel env add MCP_ADMIN_TOKEN --environment production --type secret
```

- This form of the command needs the Vercel CLI 64.6 or later. The dashboard of Vercel can also add a variable.
- A change of an environment variable has an effect only after a new deployment.
- After the first deployment of part 1, check that `GET /api/auth/ok` answers and that a sign-up of a test account works. `/api/auth/ok` does not use the database.

### 20.4 Database connection

- One `pg` pool at the module level, with a maximum of 3 connections and an idle time of 5 seconds.
- Call `attachDatabasePool(pool)` from `@vercel/functions` immediately after the pool is made.
- The connection uses TLS and verifies the certificate of the server with the CA certificate of Supabase. The owner downloads the certificate from the database settings of Supabase. Do not turn the verification off in production.
- If the connection string contains an `sslmode` parameter, it can replace the `ssl` option of the code. Make sure that the pool uses the CA certificate.
- The transaction pooler does not keep a session. Thus the code must not use named prepared statements, `SET`, `LISTEN`, or advisory locks. Transactions work.
- All queries of a transaction use the client of that transaction. Refer to section 10.3.

### 20.5 Maintenance job

One job runs each hour. It is the Route Handler `GET /api/cron/maintenance`.

```json
{
  "schedules": {
    "maintenance": { "schedule": "0 * * * *", "path": "/api/cron/maintenance", "requestMethod": "GET" }
  }
}
```

This block goes in `vercel.json` or in `vercel.ts`. It uses Vercel Schedules, which is a beta feature. On the free plan, a schedule can run each 15 minutes or less frequently. If Schedules is not available, use a Cron Job of Vercel one time each day.

The job does three tasks:

1. It finishes each attempt that is "Time ended" (section 14.9).
2. It deletes the rows of Better Auth that are expired: sessions, verification values, and old rate limit counters.
3. Its queries keep the Supabase project active, thus Supabase does not pause it.

Rules:

- The handler accepts a request only if its `Authorization` header is `Bearer <CRON_SECRET>`.
- Vercel can send a run two times, and it does not try a failed run again. Each task must be safe to run more than one time.
- The handler returns the number of rows that each task changed. This helps with a check by hand.
- If a task fails, the other tasks still run, and the status of the answer is 500 with the same body. The list `failed` names the task.
- Part 1 builds the job with tasks 2 and 3. Part 3 adds task 1.

### 20.6 Migrations

- `drizzle-kit` makes SQL migration files from the schema. The files are in `drizzle/` and in git.
- The scripts are `pnpm db:generate` and `pnpm db:migrate`. They read `POSTGRES_URL_NON_POOLING` from `.env.local`.
- The owner applies a migration by hand before the deployment that needs it. The build on Vercel does not apply migrations.
- All environments use one database. Thus a migration changes the database of production immediately.
- After students use the app, make a dump of the database before each migration. Refer to section 20.7.
- A migration must keep the code of the current deployment in operation. Add a column first, deploy, and remove an old column in a later migration.
- When the Better Auth configuration changes, make its schema again and then make a migration.

### 20.7 Limits of the free plans

| Limit | Value | Effect and action |
| --- | --- | --- |
| Supabase: database size | 500 MB | Section 10.5 estimates less than 50 MB |
| Supabase: pause | After 7 days of low activity | The maintenance job prevents it. If a pause occurs, the owner resumes the project in the dashboard. This is possible for one year |
| Supabase: backups | None | Before and after an important exam, the owner makes a dump with `pg_dump` and keeps the file in a safe place |
| Supabase: connections | 200 pooler clients, 15 database connections | The small pool of section 20.4 |
| Supabase: data that leave the database | 5 GB each month | Section 10.5 estimates less than 1 GB. The rules of section 7.6 keep the reads of documents low |
| Vercel: use | Personal and non-commercial | A university project is permitted |
| Vercel: functions | 1,000,000 calls and 4 hours of active CPU each month. 300 seconds for one call | A class of 300 students uses a small part |
| Vercel: request body | 4.5 MB | The exam document has a maximum of 512 KB |
| Vercel: logs | Runtime logs stay for 1 hour | Read the log soon after a problem |
| Vercel: deployments | 100 each day | No effect |

### 20.8 Operation rules for the owner

- **A deployment during an exam is permitted.** The endpoints of the runner keep their addresses. A change of their format must stay compatible with the previous deployment.
- **To change the MCP token:** make a new value, change the variable in Vercel, deploy again, and change the environment variable of the agent. Do this immediately if the token was in a place that is not safe.
- **To delete the account of a student:** delete the row of the student in the `user` table, with the table editor of the Supabase dashboard. The database then deletes the sessions, the attempts, and the leaderboard entries of that student. The first version has no tool for this.
- **To change a display name that is not acceptable:** change the `name` column of that row.

## 21. Tests

The owner wants a small and fast set of tests. Thus the first version has only unit tests of pure functions.

### 21.1 Rules

- The tool is Vitest, which the app shell plan installs.
- The first version has no end-to-end test and no Playwright.
- No test needs a database, a browser, or the network.
- `pnpm test` completes in a few seconds. A CI job can run `pnpm lint`, `pnpm test`, and `pnpm build`, and no other step.
- A function gets a test only if a defect in it can break an anti-goal of section 3.3 or give an incorrect score.
- Do not add other tests without a reason. A defect that occurred is a reason.

### 21.2 The tests

| # | Function | What the test proves |
| --- | --- | --- |
| 1 | Schema of the exam document | It accepts the example of section 8.1. It refuses a wrong field name, a question with no correct option, and a `single_choice` question with two correct options. Each error has the correct path |
| 2 | Public form of a question | The result has no `correct` flag and no explanation |
| 3 | Score | A `single_choice` question, a `multiple_choice` question, a question with no answer, and the pass mark at its exact limit |
| 4 | Percent for the UI | The percent rounds down, and only a full score gives 100 |
| 5 | Markdown text of the copy button | The example of section 16.1, a question with no answer, and a `multiple_choice` question |
| 6 | Check of the `next` path | It accepts a path of the app. It refuses a different origin, a path that starts with `//`, and a backslash |
| 7 | Token check of the MCP server | A correct token passes. An incorrect token and a variable that is not set do not pass |

These are seven small test files. The app shell plan has three more small test files for the shell.

### 21.3 Checks by hand

The tests do not cover the database rules and the pages. Thus the plan of each part ends with a short check by hand. A person does it one time in the browser, before the part is complete.

| Part | Check |
| --- | --- |
| 1 | Sign up, sign out, and sign in. Change the password. End a session from a second browser, and make sure that the second browser shows the sign-in form |
| 2 | The agent creates an exam, and the exam shows in the list. A document with an error gives a list of errors and stores nothing |
| 3 | Do an exam with a time limit and compare the score with the answer key. In the network tool of the browser, make sure that the data of the runner contain no `correct` flag. Open the address of the attempt as a second student: the page is "Not found" |
| 3 | Let a short time limit end with the browser closed. The exam page then shows "Time ended", and "Show results" gives the results |
| 4 | Turn the switch on, and see the row in a browser with no session. Turn the switch off, and make sure that the row is gone |
| 5 | Make a reset link, use it, and make sure that it does not work a second time |

## 22. Build order

The work has six parts. Each part ends in a state that works and that the owner can deploy. Each part gets its own implementation plan.

| Part | Name | Result | Main work |
| --- | --- | --- | --- |
| 0 | Style and app shell | The three destinations show with the style of `STYLE.md` | The related plan. It exists and is not built yet |
| 1 | Accounts | A student can sign up, sign in, sign out, and use the profile page. The pages for students need a session | The setup of section 20.3 with one database, the `pg` pool and Drizzle, `env.ts`, Better Auth, the proxy, the session functions, the pages `/sign-in`, `/sign-up`, and `/forgot-password`, the profile page, the security headers, the maintenance job, the README with the setup |
| 2 | Exams and MCP | The agent creates an exam. A student sees it in the list and on its page | The exam schema and the question types, the tables `exam` and `exam_version`, the MCP endpoint with the token and the seven exam tools, the exam list, the exam page with no start button |
| 3 | Attempts | A student does an exam and sees the score and the review | The table `attempt`, the start, the runner and its endpoints, the time rules, the finish, the results page, the review, the copy button |
| 4 | Leaderboard | A student shows their best score and sees their rank | The table `leaderboard_entry`, the switch, the two pages |
| 5 | Support and operations | The owner can help a student who forgot the password | The tool `create_password_reset_link` and the page `/reset-password`, the README with the operation rules and the backup |

Notes:

- **Part 1 starts with the owner.** The plan of part 1 must begin with steps 1 to 7 of section 20.3. The builder cannot do them. Until the owner completes them, the builder can work with a local Postgres database.
- Part 1 can start when part 0 is complete, because the profile page and the auth pages use the tokens and the shell of part 0.
- Each part adds its patterns to `STYLE.md` first. Refer to section 7.10.
- When part 2 adds the first route with a parameter, the tab bar and the sidebar of part 0 need a `<Suspense>` boundary. Refer to section 7.5.
- Parts 4 and 5 do not depend on each other.

## 23. Left to the builder

The builder decides these points. They change the code, but not the behavior that a student or the owner sees.

- The names of files, functions, and components. Section 7.3 is a guide.
- The state code of the runner: how it holds the answers, how it waits before a save, and how it tries again.
- The exact SQL, and indexes other than those of section 10.3. The statements of section 10.4 show the necessary conditions.
- The skeletons, and the texts of the UI that this document does not give. Use short, plain English.
- How the session function avoids a second database read in one request. The guide `authentication-with-cache-components.md` shows two ways.
- How the sessions list shows a browser and a system from a user agent string.
- If the change of the password uses a second field to confirm the new password, or a button that shows the password.
- If Markdown renders on the server, as section 7.9 says, or in the browser. Change it only if the server way causes a problem.
- The form of the CA certificate in the code: a file, a constant, or an environment variable.

## 24. Risks

| Risk | Effect | What reduces it |
| --- | --- | --- |
| Supabase pauses the database | The app shows errors until the owner resumes the project | The maintenance job. The owner reads the warning email of Supabase |
| The free plan has no backups | A mistake can delete all results | A dump by hand before and after an important exam, and before each migration |
| One database for all environments | A mistake in local work or in a preview deployment can change or delete the data of the students | A decision of the owner. The rules of section 20.1. A second project can be added later |
| The MCP token gets to a different person | That person controls all exams, reads all answer keys, and can take an account with a reset link | A long random token, type "Secret" in Vercel, an environment variable on the computer of the owner, and the steps of section 20.8 |
| No email verification | A person can sign up with an email address of a different person. A student who forgets the password needs the owner | The email address gives no rights in the app. The reset link goes to the email address of the account |
| Open sign-up | A program can make many accounts. A person can make a second account to see an exam before the attempt that counts | The rate limit of section 11.7. The owner deletes accounts in the Supabase dashboard. Section 11.8 shows how to add a block for programs |
| A person sends many requests to use up the free plan | Vercel can pause the project for the remaining days of the month. The public leaderboards make such requests easy | The rate limits reduce the cost of each address. A paid plan or the firewall of Vercel is the full solution |
| Public leaderboards | All visitors see the display name and the best score of each student with an entry | A decision of the owner. The entry is optional, the switch tells the student that the leaderboard is public, and search engines do not index the pages. A student can use a display name that is not their real name |
| The best attempt is automatic, and the review is open during a retake | The top of a leaderboard can show many scores of 100%, in the order of their time | A decision of the owner. `maxAttempts` limits the retakes of one account |
| A student cannot delete their account | A student who wants their data removed must ask the owner | A decision of the owner. Section 20.8 gives the steps for the owner |
| A full class signs up from one network address | A rate limit for each address can stop correct requests | The limits of section 11.7 allow for a full class |
| Vercel Schedules is a beta feature | The schedule format can change | The job can also run as a Cron Job one time each day. A student still gets the results with the "Show results" button |
| Better Auth, the MCP packages, and Next.js change fast | An API of this document can be different in a later version | Exact versions in `package.json`. The builder reads the documentation of the installed version |
| A display name that is not acceptable | All visitors see it on a leaderboard | The owner changes it in the Supabase dashboard |
| The tests are minimal | A defect in a database rule or in a page can get to production with no failed test | A decision of the owner. The checks by hand of section 21.3 |
| An exam is larger than the agent can write in one call | The agent cannot create or change the exam | Keep an exam at 100 questions or less. A later version can add a tool for a change of one part |
