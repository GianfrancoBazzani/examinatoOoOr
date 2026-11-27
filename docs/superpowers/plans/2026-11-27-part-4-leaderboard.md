# Part 4: Leaderboard Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** A student can show their best score of an exam on a public leaderboard, and sees their rank.

**Architecture:** One table holds one row for each student who shows their best attempt of an exam. One switch makes or deletes that row through a Server Action. Two public pages read the database at each view. The order rule is the pure function `compareResults` of part 3, thus the best attempt of a student and the order of the students use the same rule. The part of a page that needs the session has its own `<Suspense>` boundary.

**Tech Stack:** Next.js 16.4.6 (Cache Components), React 19.3, Drizzle with `pg`, `zod` 4.6.7.

**Spec:** `docs/superpowers/specs/2026-11-27-examinatooooor-app-design.md`. This plan is part 4 of its section 22. "Spec 17.2" means section 17.2 of that file. "STYLE 11.10" means section 11.10 of `STYLE.md`.

**Needs:** Part 3 is complete (`docs/superpowers/plans/2026-11-27-part-3-attempts.md`).

## Global Constraints

- Do the work on a branch named `feat/leaderboard`, made from the branch of part 3.
- Use `pnpm` only. This part adds no package.
- Before you write Next.js code, read the relevant guide in `node_modules/next/dist/docs/` (rule of `AGENTS.md`). Read `public-static-pages.md` and `authentication-with-cache-components.md` again for the pages of this part.
- Obey the layer rules of spec 7.4 and the Next.js rules of spec 7.5.
- Each file in `src/lib/data/` starts with `import "server-only";`. A function for student data has `userId` as its first parameter, and the caller passes only the id of a session function.
- **The default is no entry.** A student is on a leaderboard only after the student turns the switch on (anti-goal 4 of spec 3.3).
- **A leaderboard gives only:** the rank, the display name, the percent, the duration, and the number of the attempt. It never gives an email address, an answer, or a user id to the browser (anti-goal 3).
- The two pages are public. The proxy does not redirect them. The pages have no cache and no live update.
- An attempt that is `in_progress` or "Time ended" is never on a leaderboard.
- The order uses integers only (`compareResults`). No decimal number.
- Use only the tokens, classes, and recipes of `STYLE.md`. Icons come from `@phosphor-icons/react` (`/ssr` in a Server Component).
- **Tests are minimal** (spec 21). This plan adds no test file. Each behavior has a check by hand.
- Do not add `IDEAS.md` to a commit.
- Checks before each commit: `pnpm test && pnpm lint && pnpm build`.

## Review Focus

1. A direct call of the switch action for an exam of which the student has no finished attempt: no entry is made. Code rule in Task 1, check by hand in Task 5.
2. Two students with the same percent from versions with different maximum points (1 of 2 and 2 of 4): the shorter duration is first. Code rule in Task 1 (`compareResults`), check by hand in Task 5.
3. A visitor with no session: the page has no switch, no rank, and no "You" chip, and its HTML contains no email address and no user id. Check by hand in Task 5.
4. The switch action fails (for example, the session ended): the switch goes back to its previous position and a banner shows. The student never sees "off" while the entry exists. Check by hand in Task 5.
5. The slug of a `draft` exam at `/leaderboard/<slug>`: "Not found". An `archived` exam: its leaderboard shows at its URL, and it is not in the list. Check by hand in Task 5.

---

### Task 1: Table `leaderboard_entry` and the data access layer

**Files:**
- Create: `src/lib/data/leaderboard.ts`, `drizzle/*` (generated)
- Modify: `src/lib/db/app-schema.ts`, `src/lib/data/admin-exams.ts`, `src/lib/format.ts`

**Interfaces:**
- Consumes: `db`, `attempt`, `exam`, `examVersion`, `user`, `compareResults`, `bestResult`.
- Produces:

```ts
// src/lib/db/app-schema.ts
export const leaderboardEntry; // exam_id, user_id, created_at. Primary key (exam_id, user_id). The two references have ON DELETE CASCADE

// src/lib/format.ts: addition
export function initials(name: string): string; // "Ana B." gives "AB". One word gives its first two letters. Uppercase. "?" for an empty name

// src/lib/data/leaderboard.ts (server-only)
export type LeaderboardRow = {
  rank: number; position: number; name: string; // position: the index in the full ranking, from 0
  scorePoints: number; maxPoints: number; durationSeconds: number; attemptNumber: number;
};
// A row has no user id. The user ids of the ranking never leave this file.
export function listLeaderboards(): Promise<{ slug: string; title: string; entryCount: number }[]>;
export function getLeaderboard(slug: string):
  Promise<{ slug: string; title: string; language: string; examStatus: "published" | "archived"; rows: LeaderboardRow[]; total: number } | null>;
export function getLeaderboardViewer(userId: string, slug: string):
  Promise<{ hasFinishedAttempt: boolean; hasEntry: boolean; rank: number | null; position: number | null; total: number } | null>;
// Put getLeaderboardViewer in the cache function of React: the card and the "You" chips share one read.
export function setLeaderboardEntry(userId: string, slug: string, on: boolean):
  Promise<{ ok: true; on: boolean } | { ok: false; reason: "not_found" | "no_finished_attempt"; on: boolean }>;
// "on" is always the state that the database has after the call.
```

- [ ] **Step 1: Define the table and make the migrations**

Add the table to `app-schema.ts`. Run `pnpm db:generate`. Add a custom migration (`pnpm drizzle-kit generate --custom --name enable-rls-leaderboard`) that enables Row Level Security on `leaderboard_entry`. Run `pnpm db:migrate`.

- [ ] **Step 2: Implement the data access layer**

- One internal function loads the ranking of an exam: it selects the finished attempts (`status <> 'in_progress'`) of the students who have an entry for the exam, with the name of each student (spec 10.4). All versions count. It takes the best attempt of each student with `bestResult`, puts the students in the order of `compareResults`, and gives each one a position from 0 and a rank. The rank is 1 plus the number of students that are before this student in the order (spec 10.4). Thus two students with equal results (`compareResults` gives 0) have the same rank. Put this function in the `cache` function of React, thus one request reads the ranking one time.
- `getLeaderboard`: null for an unknown slug and for a `draft` exam. `rows` has the first 100 rows of the ranking, and `total` is the number of all rows. The title and the language come from the columns `title` and `language` of the current version.
- `listLeaderboards`: the `published` exams that have one or more entries, with the title of the current version and the number of entries. The exam that was published last is first.
- `getLeaderboardViewer`: null for an unknown slug and for a `draft` exam. `rank` and `position` are the values of the student in the full ranking, also if the rank is higher than 100. They are null with no entry.
- `setLeaderboardEntry` with `on: true`: one `INSERT … SELECT` that makes the row only if the student has a finished attempt of the exam, with `ON CONFLICT DO NOTHING`. If the statement makes no row, a second small query finds the reason: if the entry exists, the result is `{ ok: true, on: true }`. If not, the result is `no_finished_attempt` with `on: false`. With `on: false`: one `DELETE` with the conditions `exam_id` and `user_id`, and the result `{ ok: true, on: false }`. The two cases are safe to run two times. An unknown slug and a `draft` exam give `not_found` with `on: false`.
- `src/lib/data/admin-exams.ts`: replace only the body of `countLeaderboardEntries(client, examIds)`. It now counts the rows of `leaderboard_entry` for each exam id.

- [ ] **Step 3: Run the checks and commit**

Run: `pnpm test && pnpm lint && pnpm build`

```bash
git add -A -- ':!IDEAS.md'
git commit -m "feat: add the leaderboard table and its data access layer"
```

---

### Task 2: The switch

**Files:**
- Create: `src/lib/actions/leaderboard.ts`, `src/components/ui/switch.tsx`, `src/components/leaderboard/leaderboard-switch.tsx`

**Interfaces:**
- Consumes: `getMutationSession`, `setLeaderboardEntry`, `Banner`.
- Produces:

```ts
// src/lib/actions/leaderboard.ts ("use server")
export function setLeaderboardEntryAction(slug: string, on: boolean): Promise<{ ok: boolean; on: boolean }>;
// "on" is always the state that the database has after the action.

// src/components/ui/switch.tsx
export function Switch(props: { label: string; help?: string; checked: boolean; disabled?: boolean; onChange: (checked: boolean) => void }): React.JSX.Element; // STYLE 11.10

// src/components/leaderboard/leaderboard-switch.tsx ("use client")
export function LeaderboardSwitch(props: { slug: string; initialOn: boolean }): React.JSX.Element;
```

- [ ] **Step 1: Implement the action**

- It validates the input with Zod and gets the session with `getMutationSession()`.
- The action calls one data function: `setLeaderboardEntry`. It returns `ok` and `on` of its result.
- With no session: `ok: false`, and `on` is the opposite of the request.
- After a successful change, it calls `refresh()` from `next/cache`.

- [ ] **Step 2: Implement the two components** (spec 17.1)

- `Switch`: the recipe of STYLE 11.10. The help text is below the row and is connected with `aria-describedby`.
- `LeaderboardSwitch`: the label is "Show my best score on the public leaderboard". The help text is "All visitors of this app see your display name, your best score, its time, and the number of that attempt."
- The switch shows the state that the server confirmed. While the action runs, the switch is disabled. If the action answers `ok: false` or throws, the switch shows the `on` value of the answer (or its previous position), and a `Banner` with the tone `danger` shows: title "The change is not saved", text "Try again."

- [ ] **Step 3: Run the checks and commit**

Run: `pnpm test && pnpm lint && pnpm build`

```bash
git add -A -- ':!IDEAS.md'
git commit -m "feat: add the leaderboard switch"
```

---

### Task 3: The two leaderboard pages

**Files:**
- Create: `src/app/(app)/leaderboard/[slug]/page.tsx`, `src/components/leaderboard/leaderboard-row.tsx`, `src/components/leaderboard/viewer-card.tsx`, `src/components/leaderboard/you-chip.tsx`
- Modify: `src/app/(app)/leaderboard/page.tsx`, `STYLE.md`

**Interfaces:**
- Consumes: `listLeaderboards`, `getLeaderboard`, `getLeaderboardViewer`, `getPageSession`, `LeaderboardSwitch`, `percentFloor`, `formatDuration`, `initials`, `PageHeader`, `EmptyState`, `Chip`, `Skeleton`.

- [ ] **Step 1: Add the leaderboard row to `STYLE.md`** (spec 7.10)

Add a section "13.13 Leaderboard row": a row with two lines of the grouped list (section 11.4, `min-h-16`). At the start: the rank as `numeral text-headline text-ink-muted` with a fixed width (`w-8 text-center`), then the avatar of section 11.17 with the initials. Then the name (`truncate text-headline`) with an optional chip, and the second line (`truncate text-footnote text-ink-muted`). At the end: the percent as `numeral text-title-3 text-score`. Add a row to the decision log of section 17.

- [ ] **Step 2: Build the list of leaderboards: `/leaderboard`** (spec 17.4)

- The list is below `<Suspense>` with a skeleton. It reads no session. The list component calls `await connection()` from `next/server` before `listLeaderboards()`: the query must run at request time, not while `next build` renders the static shell.
- A grouped list with one row for each exam: the title, and "12 students" ("1 student" for one) with a caret at the end. A row is a link to `/leaderboard/<slug>`.
- Empty state: the title "No results yet" and the text "The ranking shows here after the first exam."

- [ ] **Step 3: Build the leaderboard of an exam: `/leaderboard/[slug]`** (spec 17.3 and 17.4)

- The page renders one `<Suspense>` with a skeleton around an `async` content component. That component reads `params`, calls `getLeaderboard` (null gives `notFound()`), and renders, in this order: the page header, the card at the top below its own `<Suspense>` with a skeleton, and the rows.
- The page has no `generateMetadata` with the title of the exam.
- **The list** reads no session.
  - The page header: the title is "Leaderboard". The eyebrow is the title of the exam. If the leaderboard has no entry, the eyebrow is "Exam", because the title of an exam is public only when the exam has an entry (spec 17.5).
  - One row for each of the first 100 students, with the pattern of Step 1: the rank, the initials, the name, the second line `31:02 · attempt 2`, and the percent (`percentFloor`) with "%".
  - Empty state: the title "No results yet" and the text "Finish this exam and turn on the switch to show your best score here."
- **The "You" chip.** `you-chip.tsx` is an `async` Server Component with the props `slug` and `position`. It calls `getPageSession()`, and with a session `getLeaderboardViewer(userId, slug)`. It renders the chip "You" (tone `accent`) only if the position of the viewer is equal to `position`. Each row renders it below a `<Suspense>` with no fallback. Thus the list needs no session, and no user id goes to the browser. The key of a row is its position, never a user id.
- **The card at the top** (`viewer-card.tsx`) calls `getPageSession()`, and with a session `getLeaderboardViewer`. If that function returns null, the card renders nothing:
  - No session: a link "Sign in to show your score" to `/sign-in?next=/leaderboard/<slug>`. No switch and no rank.
  - A session and a finished attempt: the `LeaderboardSwitch`. With an entry, also the line "Your rank: 3 of 12".
  - A session and no finished attempt: the text "Finish this exam to show your score here."

- [ ] **Step 4: Run the checks, then check in a browser with no session**

Run: `pnpm test && pnpm lint && pnpm build`

Run `pnpm dev`, then `curl -s -o /dev/null -w '%{http_code}\n' http://localhost:3000/leaderboard`.
Expected: `200`, with no redirect.

- [ ] **Step 5: Commit**

```bash
git add -A -- ':!IDEAS.md'
git commit -m "feat: add the leaderboard pages"
```

---

### Task 4: The switch and the links on the exam page and on the results page

**Files:**
- Modify: `src/app/(app)/exams/[slug]/page.tsx`, `src/app/(app)/exams/[slug]/results/[attemptId]/page.tsx`

**Interfaces:**
- Consumes: `getLeaderboardViewer`, `LeaderboardSwitch`.

- [ ] **Step 1: Add the leaderboard parts** (spec 13.2 and 15.2)

- Exam page, below "Your attempts": a section title "Leaderboard" with a chevron, as a link to `/leaderboard/<slug>` (STYLE 11.5). Below it, one card with the `LeaderboardSwitch`. The card shows only if the student has a finished attempt of this exam.
- Results page, between the banner of a `timed_out` attempt and the "Try again" button: one card with the `LeaderboardSwitch` and a link "Show the leaderboard" to `/leaderboard/<slug>`.
- The two pages get `initialOn` and `hasFinishedAttempt` from `getLeaderboardViewer(userId, slug)`.

- [ ] **Step 2: Run the checks and commit**

Run: `pnpm test && pnpm lint && pnpm build`

```bash
git add -A -- ':!IDEAS.md'
git commit -m "feat: add the leaderboard switch to the exam page and the results page"
```

---

### Task 5: Check by hand

This task has no code. It is the check of spec 21.3 for part 4. Use a browser tool if one is available. If not, use `curl` with one cookie file for each student.

- [ ] **Step 1:** As student A with a finished attempt, turn the switch on, on the results page. Open `/leaderboard/<slug>` with no session. Expected: one row with the display name of student A, the percent, the duration, and the number of the attempt. `/leaderboard` shows the exam with "1 student".
- [ ] **Step 2:** In the HTML of the two pages with no session, search for the email address and the user id of student A. Expected: no result. The page has no switch, no rank line, and no "You" chip (Review Focus 3). Do the same search as student B, signed in, in the full HTML of `/leaderboard/<slug>` with its inline scripts. Expected: no result.
- [ ] **Step 3:** As student A, open `/leaderboard/<slug>`. Expected: the row has the "You" chip, and the card shows "Your rank: 1 of 1".
- [ ] **Step 4:** As student B with no finished attempt of the exam, open the exam page and `/leaderboard/<slug>`. Expected: no switch. Then make a direct call of the action: as student A, press the switch with the network tool open and copy the request as a `curl` command. Replace the cookie with the cookie of student B and send the request. Expected: the answer has `ok: false`, and `select count(*) from leaderboard_entry where user_id = '<id of B>'` gives 0 (Review Focus 1).
- [ ] **Step 5:** Create a second exam, exam Y, with two questions of 1 point. As student A, finish it with 1 of 2 points after a wait of 60 seconds or more, and turn the switch on. Call `replace_exam` with four questions of 1 point. As student B, finish it with 2 of 4 points in less than 30 seconds, and turn the switch on. Expected: the two rows show 50%, student B is rank 1, and student A is rank 2 (Review Focus 2).
- [ ] **Step 6:** As student A, turn the switch off for the first exam (the exam of Step 1). Expected: the row is gone from the page with no session, immediately.
- [ ] **Step 7:** As student A, open the leaderboard of exam Y, where the switch is on. Sign out in a second tab. In the first tab, press the switch. Expected: the switch goes back to on, the banner "The change is not saved" shows, and the entry still exists in the database (Review Focus 4).
- [ ] **Step 8:** Archive exam Y, which has two entries, with the MCP tool. Expected: `/leaderboard` does not show it, and `/leaderboard/<slug>` still shows its two rows. For a `draft` exam, the page `/leaderboard/<slug>` shows the text "Not found". Check the text of the page, not the HTTP status (Review Focus 5).
- [ ] **Step 9:** Call the MCP tool `list_exams`. Expected: the number of leaderboard entries of the exam is correct.
- [ ] **Step 10:** If a step fails, correct the code, run `pnpm test && pnpm lint && pnpm build`, and commit the correction.
