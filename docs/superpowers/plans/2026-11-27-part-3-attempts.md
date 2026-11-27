# Part 3: Attempts Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** A student does an exam in the runner, and sees the score and the review of each question.

**Architecture:** One row holds one attempt, with the answers as JSON. A Server Action starts an attempt. The runner is a Client Component that gets the public form of all questions, and talks to three Route Handlers: state, save, and submit. The database gives all times. One transaction with a row lock finishes an attempt and calculates the score with pure functions of `src/lib/exam`. The answer key gets to the browser only on a review page of a finished attempt.

**Tech Stack:** Next.js 16.4.6 (Cache Components), React 19.3, Drizzle with `pg`, `zod` 4.6.7, Vitest.

**Spec:** `docs/superpowers/specs/2026-11-27-examinatooooor-app-design.md`. This plan is part 3 of its section 22. "Spec 14.5" means section 14.5 of that file. "STYLE 13.3" means section 13.3 of `STYLE.md`.

**Needs:** Part 2 is complete (`docs/superpowers/plans/2026-11-27-part-2-exams-and-mcp.md`).

## Global Constraints

- Do the work on a branch named `feat/attempts`, made from the branch of part 2.
- Use `pnpm` only. This part adds no package.
- Before you write Next.js code, read the relevant guide in `node_modules/next/dist/docs/` (rule of `AGENTS.md`).
- Obey the layer rules of spec 7.4 and the Next.js rules of spec 7.5. A render never changes data: no page starts or finishes an attempt. A Client Component reads the clock only in an effect or in an event handler.
- `src/lib/exam` is pure. Each file in `src/lib/data/` starts with `import "server-only";`. A function for student data has `userId` as its first parameter, and the caller passes only the id of a session function.
- **The answer key.** `correct` flags and explanations leave the data access layer only in `getReviewQuestion`, and only for a finished attempt of the signed-in student. The runner page and the three endpoints never return a part of the answer key.
- **One clock.** The database gives all times of the time rules with `now()`. The server code does not use `Date.now()` for a deadline (spec 10.3).
- **Tolerance.** The server accepts a save and a submit until 10 seconds after the deadline. This is the only time limit of the server.
- No request from the browser contains a score.
- The percent and the pass mark use integers only (spec 15.1).
- The format of the three endpoints must stay compatible after it is in production (spec 14.4).
- The focus mode has no tab bar, no sidebar, no halo, and no toast. The runner shows no message for a successful save and no result of an answer (anti-goal 7 of spec 3.3).
- Use only the tokens, classes, and recipes of `STYLE.md`. Do not use an `outline` class for a state. Icons come from `@phosphor-icons/react` (`/ssr` in a Server Component).
- **Tests are minimal** (spec 21). This plan adds three test files: the score, the percent, and the Markdown text of the copy button. Do not add other tests.
- Do not add `IDEAS.md` to a commit.
- Checks before each commit: `pnpm test && pnpm lint && pnpm build`.

## Review Focus

1. Two start requests at the same moment (a fast double press, or two tabs): the student gets one attempt, and the two requests open the same runner. Code rule in Task 3, check by hand in Task 9.
2. A save or a submit that arrives more than 10 seconds after the deadline: the stored answers do not change, the state is `timed_out`, and the end time is the deadline. Check by hand in Task 9.
3. A `multiple_choice` answer with a part of the correct options, or with all correct options and one more: zero points. Test in Task 1.
4. The data of the runner page and the answers of the three endpoints: no `correct` flag and no explanation. Check in Task 9. The test of part 2 covers the function.
5. A second tab submits after the first tab finished the attempt: the result does not change, and the second tab opens the results page. Check by hand in Task 9.

---

### Task 1: Pure rules for the score, the order, and the copied text

**Files:**
- Create: `src/lib/exam/score.ts`, `src/lib/exam/order.ts`, `src/lib/exam/letters.ts`, `src/lib/exam/markdown-text.ts`
- Modify: `src/lib/exam/types/choice.ts`, `src/lib/exam/types/index.ts`
- Test: `src/lib/exam/score.test.ts`, `src/lib/exam/percent.test.ts`, `src/lib/exam/markdown-text.test.ts`

**Interfaces:**
- Consumes: `ExamDocument`, `Question`, `QUESTION_TYPES`, `parseExamDocument`, `EXAMPLE_EXAM` of part 2.
- Produces:

```ts
// src/lib/exam/types/index.ts: each entry of QUESTION_TYPES gets two more parts (spec 8.6, parts 4 and 5)
export const QUESTION_TYPES: Record<Question["type"], {
  instruction: string;
  isCorrect(question: Question, selected: string[]): boolean;          // the points rule of the type
  markdownAnswerLines(question: Question, selected: string[]): string; // the option list, "My answer", and "Correct answer" of spec 16.1
}>;

// src/lib/exam/score.ts
export type Answers = Record<string, string[]>; // question id gives the selected option ids
export type QuestionResult = "correct" | "incorrect" | "not_answered";
export function questionResult(question: Question, selected: string[] | undefined): QuestionResult;
export type ScoreResult = {
  scorePoints: number; maxPoints: number; correctCount: number; answeredCount: number;
  passed: boolean; results: QuestionResult[]; // one result for each question, in the order of the document
};
export function scoreAttempt(document: ExamDocument, answers: Answers): ScoreResult;
export function percentFloor(points: number, max: number): number;                       // Math.floor(points * 100 / max)
export function hasPassed(points: number, max: number, passMarkPercent: number): boolean; // points * 100 >= passMarkPercent * max

// src/lib/exam/order.ts
export type RankedResult = { scorePoints: number; maxPoints: number; durationSeconds: number; finishedAt: string };
export function compareResults(a: RankedResult, b: RankedResult): number; // negative if a is first (spec 17.2)
export function bestResult<T extends RankedResult>(results: readonly T[]): T | null;

// src/lib/exam/letters.ts
export function optionLetter(index: number): string; // 0 gives "A", 9 gives "J"

// src/lib/exam/markdown-text.ts
export function questionMarkdown(input: {
  examTitle: string; number: number; questionCount: number; question: Question; selected: string[];
}): string; // the text of spec 16.1, with no line break at the end
```

- [ ] **Step 1: Write the failing tests** (tests 3, 4, and 5 of spec 21.2)

All tests use `doc`, the parsed `EXAMPLE_EXAM` (pass mark 60, question 1 has 1 point, question 2 has 2 points).

`src/lib/exam/score.test.ts`:

| Test name | Assertion |
| --- | --- |
| a correct single_choice answer gives the points | `scoreAttempt(doc, { "atp-organelle": ["b"] })` has `scorePoints: 1`, `maxPoints: 3`, `correctCount: 1`, `answeredCount: 1`, `passed: false`, `results: ["correct", "not_answered"]` |
| an incorrect single_choice answer gives zero | `scoreAttempt(doc, { "atp-organelle": ["a"] })` has `scorePoints: 0` and `results[0]` is `"incorrect"` |
| a multiple_choice answer gives the points only for exactly the correct options | `["b", "a"]` for `nucleic-acids` gives `scorePoints: 2` and `passed: true`. `["a"]` gives 0. `["a", "b", "c"]` gives 0 |
| a question with no answer gives zero points | `scoreAttempt(doc, {})` and `scoreAttempt(doc, { "atp-organelle": [] })` have `scorePoints: 0` and `answeredCount: 0` |
| an id that is not in the exam has no effect | `scoreAttempt(doc, { "other": ["a"] })` equals `scoreAttempt(doc, {})` |
| the pass mark at its exact limit | `hasPassed(3, 5, 60)` is `true`. `hasPassed(59, 100, 60)` is `false`. `hasPassed(0, 10, 0)` is `true` |

`src/lib/exam/percent.test.ts`:

| Test name | Assertion |
| --- | --- |
| the percent rounds down | `percentFloor(599, 1000)` is `59`. `percentFloor(2, 3)` is `66`. `percentFloor(0, 3)` is `0` |
| only a full score gives 100 | `percentFloor(999, 1000)` is `99`. `percentFloor(1000, 1000)` is `100` |

`src/lib/exam/markdown-text.test.ts`:

| Test name | Assertion |
| --- | --- |
| the example of the spec | `questionMarkdown({ examTitle: "Biology · Unit 3", number: 7, questionCount: 30, question: doc.questions[0], selected: ["a"] })` is exactly the text of spec 16.1 (the content of the code block, with no line break at the end) |
| a question with no answer | With `selected: []`, the text contains the line `**My answer:** none (not answered)` |
| a multiple_choice question | For `doc.questions[1]` with `selected: ["a", "c"]`: the text contains `Choose all correct answers.`, `**My answer:** A, C (incorrect)`, and `**Correct answer:** A, B`, and it does not contain `**Explanation:**` |
| a correct answer | For `doc.questions[0]` with `selected: ["b"]`: the text contains `**My answer:** B (correct)` |
| an option with two lines stays one item | With the text of option A changed to `"line one\nline two"`: the text contains `- **A.** line one\n  line two` |

- [ ] **Step 2: Run the tests and make sure that they fail**

Run: `pnpm test`
Expected: FAIL. The modules do not exist.

- [ ] **Step 3: Implement the four modules**

- `types/choice.ts`: the two functions of the choice types. `score.ts` and `markdown-text.ts` call them through `QUESTION_TYPES[question.type]`, thus a new question type changes only its own module.
- `score.ts`: the rules of spec 15.1. An answer with zero options is "not answered". The order of the selected ids has no effect.
- `order.ts`: compare the scores with integers: `a.scorePoints * b.maxPoints` and `b.scorePoints * a.maxPoints`. Then the shorter duration, then the earlier end time. No division and no decimal number.
- `markdown-text.ts`: the rules of spec 16.2. The letters follow the order of the options. The prompt, the options, and the explanation keep their Markdown source.

- [ ] **Step 4: Run the tests and make sure that they pass**

Run: `pnpm test`
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add -A -- ':!IDEAS.md'
git commit -m "feat: add the rules for the score, the order, and the copied text"
```

---

### Task 2: Table `attempt`

**Files:**
- Modify: `src/lib/db/app-schema.ts`
- Create: `drizzle/*` (generated)

**Interfaces:**
- Produces: `export const attempt` with the columns of spec 10.2.

- [ ] **Step 1: Define the table** (spec 10.2 and 10.3)

- `user_id` refers to `user.id` with `ON DELETE CASCADE`. `exam_id` refers to `exam.id` with `ON DELETE CASCADE`. `exam_version_id` refers to `exam_version.id` with `ON DELETE NO ACTION`.
- Defaults: `id` is `gen_random_uuid()`, `status` is `'in_progress'`, `answers` is `'{}'`, `flags` is `'[]'`, `started_at` is `now()`.
- A check constraint for the three values of `status`.
- A check constraint: `status = 'in_progress'`, or each column from `finished_at` to `passed` is not null.
- A unique constraint on `(user_id, exam_id, attempt_number)`.
- A unique index on `(user_id, exam_id)` with the condition `status = 'in_progress'`.
- An index on `(exam_id, user_id)`.

- [ ] **Step 2: Make and apply the migrations**

Run `pnpm db:generate`. Add a custom migration (`pnpm drizzle-kit generate --custom --name enable-rls-attempt`) that enables Row Level Security on `attempt`. Run `pnpm db:migrate`.

Expected: `psql -h localhost -p 54329 -U postgres examinatooooor -c '\d attempt'` shows the two check constraints and the partial unique index.

- [ ] **Step 3: Run the checks and commit**

Run: `pnpm test && pnpm lint && pnpm build`

```bash
git add -A -- ':!IDEAS.md'
git commit -m "feat: add the attempt table"
```

---

### Task 3: Data access layer for attempts

**Files:**
- Create: `src/lib/attempt-api.ts`, `src/lib/data/attempts.ts`, `src/lib/data/results.ts`
- Modify: `src/lib/data/maintenance.ts`, `src/app/api/cron/maintenance/route.ts`, `src/lib/data/admin-exams.ts`

**Interfaces:**
- Consumes: `db`, `Tx`, `attempt`, `exam`, `examVersion`, `toPublicQuestion`, `scoreAttempt`, `questionResult`.
- Produces:

```ts
// src/lib/attempt-api.ts (shared by the server and the browser: only zod, types, and paths)
export type AnswerInput = { questionId: string; optionIds: string[]; flagged: boolean };
export const answerInputSchema: z.ZodType<AnswerInput>; // questionId 1 to 32 characters. optionIds: 0 to 10 ids of 1 to 16 characters, each one time
export const submitBodySchema: z.ZodType<{ answers: AnswerInput[] }>; // 0 to 200 answers
export type ApiErrorCode = "signed_out" | "not_found" | "finished" | "invalid";
export const ERROR_STATUS: Record<ApiErrorCode, number>; // 401, 404, 409, 422
export type ApiErrorBody = { code: ApiErrorCode; resultsUrl?: string; serverTime: string };
export type StateBody = { deadlineAt: string | null; answers: Record<string, string[]>; flags: string[]; serverTime: string };
export type SaveBody = { ok: true; serverTime: string };
export type SubmitBody = { resultsUrl: string; serverTime: string };
export function runnerPath(slug: string, attemptId: string): string;  // "/exams/<slug>/attempt/<attemptId>"
export function resultsPath(slug: string, attemptId: string): string; // "/exams/<slug>/results/<attemptId>"
export function isUuid(value: string): boolean;

// src/lib/data/attempts.ts (server-only). All times are ISO text from the clock of the database.
export function dbNow(): Promise<string>;
export function startAttempt(userId: string, slug: string):
  Promise<{ ok: true; attemptId: string } | { ok: false; reason: "not_found" | "closed" | "no_attempts_left" }>;
export type RunnerData = {
  attemptId: string; slug: string; title: string; language: string;
  timeLimitSeconds: number | null; deadlineAt: string | null;
  questions: PublicQuestion[]; answers: Record<string, string[]>; flags: string[];
};
export function getRunnerData(userId: string, slug: string, attemptId: string):
  Promise<{ kind: "runner"; data: RunnerData } | { kind: "finished" } | { kind: "not_found" }>;
export function getAttemptState(userId: string, attemptId: string):
  Promise<({ kind: "in_progress" } & StateBody) | { kind: "finished"; slug: string; serverTime: string } | { kind: "not_found"; serverTime: string }>;
export function saveAnswer(userId: string, attemptId: string, input: AnswerInput):
  Promise<{ kind: "saved" | "invalid" | "not_found"; serverTime: string } | { kind: "finished"; slug: string; serverTime: string }>;
export function finishAttempt(userId: string, attemptId: string, answers: AnswerInput[]):
  Promise<{ kind: "finished_now" | "already_finished"; slug: string; serverTime: string } | { kind: "invalid" | "not_found"; serverTime: string }>;
export function finishTimeEndedAttempts(): Promise<number>; // for the maintenance job

// src/lib/data/results.ts (server-only)
export type ResultsData = {
  attemptId: string; slug: string; title: string; language: string; examStatus: "published" | "archived";
  state: "submitted" | "timed_out"; attemptNumber: number; finishedAt: string;
  scorePoints: number; maxPoints: number; correctCount: number; answeredCount: number; questionCount: number;
  passed: boolean; passMarkPercent: number; durationSeconds: number; timeLimitSeconds: number | null;
  rows: { number: number; excerpt: string; result: QuestionResult; flagged: boolean }[];
  canRetry: boolean;
};
export function getResults(userId: string, slug: string, attemptId: string):
  Promise<{ kind: "results"; data: ResultsData } | { kind: "in_progress" } | { kind: "not_found" }>;
export type ReviewData = {
  slug: string; attemptId: string; title: string; language: string; number: number; questionCount: number;
  question: Question; selected: string[]; flagged: boolean; result: QuestionResult;
};
export function getReviewQuestion(userId: string, slug: string, attemptId: string, number: number): Promise<ReviewData | null>;
```

- [ ] **Step 1: Implement `attempt-api.ts`**

- [ ] **Step 2: Implement the finish transaction** (spec 14.8)

One internal function does the finish: `finishInTx(tx: Tx, attemptId: string, userId: string | null, answers: AnswerInput[] | null)`. It never opens a transaction, because a transaction must not wait for a second connection of the small pool (spec 10.3). `finishAttempt`, `saveAnswer`, and `finishTimeEndedAttempts` call it in `db.transaction`. `startAttempt` calls it with its own `tx`.

1. Read the attempt with `FOR UPDATE`, together with these values from the database: `now()`, `now() <= deadline_at`, and `now() <= deadline_at + interval '10 seconds'`. If `userId` is given, the query has the condition `user_id = <userId>`. No row: `not_found`. A finished attempt: `already_finished`, and nothing changes.
2. Select the row of the table of spec 14.8: no deadline or not later than the deadline gives `submitted` with the end time `now()`. Later gives `timed_out` with the end time `deadline_at`. The answers of the request are accepted only until the deadline plus 10 seconds.
3. Read `question_index`, `document`, and `pass_mark_percent` of the version of the attempt.
4. If the answers are accepted: check each answer with `question_index` (the question exists, each option is an option of that question, and a `single_choice` answer has zero options or one option). One incorrect answer gives `invalid`, and the transaction changes nothing. Then each answer replaces the stored answer and the flag of its question.
5. Calculate the score with `scoreAttempt`. The duration is the end time minus `started_at` in whole seconds, calculated in SQL.
6. Store the state, the end time, the duration, and the five result columns.

All queries use the client of the transaction.

- [ ] **Step 3: Implement the other functions of `attempts.ts`**

- `startAttempt` (spec 14.2), in one transaction:
  1. Find the exam. No exam or a `draft`: `not_found`.
  2. Find the attempt `in_progress` of this student for this exam. If it is not "Time ended", return its id. If it is "Time ended" (`now() > deadline_at + interval '10 seconds'`), finish it with the function of Step 2 and continue.
  3. If the exam is not `published`: `closed`.
  4. Count the attempts of this student for this exam, in each state. If the current version has a limit and the count is not below it: read the attempt `in_progress` again and return its id if one exists (a second request can make it between step 2 and this step). If none exists: `no_attempts_left`.
  5. Insert the attempt: the current version, `attempt_number` = the count plus 1, `started_at = now()`, and `deadline_at = now() + time_limit_seconds`, or null.
  6. If the insert fails with a unique violation (code `23505`, on the error or on its `cause`, because Drizzle can put the error of the driver in `cause`), a second request made the attempt at the same moment. Read the attempt `in_progress` in a new transaction and return its id. If that transaction finds no attempt in progress, run the start one more time.
- `getRunnerData`: `not_found` if the id is not a uuid, if the attempt is not an attempt of this student, or if the slug is not the slug of its exam. A finished attempt gives `finished`. If not, it reads the full document one time and returns `toPublicQuestion` of each question. An attempt that is "Time ended" also gives `runner`: the runner shows its dialog.
- `getAttemptState`: reads only the `attempt` row, the slug of its exam, and `now()`. It does not read a version. It never writes.
- "A question with an answer" has one meaning in all code of this part: its array in `answers` is not empty. A cleared answer is stored as `[]` and does not count (SQL: `jsonb_array_length(value) > 0` over `jsonb_each(answers)`).
- `saveAnswer`: the one statement of spec 10.4. It does not read the document. If the statement changes no row, a second query finds the reason: no row for this student gives `not_found`. A finished attempt gives `finished`. An attempt `in_progress` that is later than its deadline plus 10 seconds: finish it with the function of Step 2, with no answers, and return `finished`. All other cases give `invalid`.
- `finishTimeEndedAttempts`: selects a maximum of 200 ids of attempts that are "Time ended", and finishes each one in its own transaction with no answers. It returns the number of attempts that it finished. It is safe to run two times.

- [ ] **Step 4: Implement `results.ts`**

- `getResults`: `not_found` with the rules of `getRunnerData`. An attempt `in_progress` gives `in_progress`. It reads the full document of the version of the attempt one time, and makes `rows` with `questionResult`. `excerpt` is the first line of the prompt, with a maximum of 80 characters. The title, the pass mark, and the time limit come from the version of the attempt (spec 9.2).
- `canRetry`: the exam is `published`, and the current version has no limit of attempts or the student has fewer attempts than the limit.
- `getReviewQuestion`: returns null if the id is not a uuid, if the attempt is not a finished attempt of this student, if the slug does not agree, or if `number` is not from 1 to `question_count`. It reads only that question from the database: `document -> 'questions' -> <number - 1>` (spec 7.6).

- [ ] **Step 5: Add the attempts to the maintenance job and to the exam tools**

- `GET /api/cron/maintenance` also calls `finishTimeEndedAttempts()`. The answer becomes `{ attempts, sessions, verifications, rateLimits }`.
- `src/lib/data/admin-exams.ts`: replace only the body of `countAttempts(client, examIds)`. It now counts the rows of `attempt` for each exam id. Thus `list_exams` shows the number, and `delete_exam` needs `confirmAttemptCount`.

- [ ] **Step 6: Run the checks and commit**

Run: `pnpm test && pnpm lint && pnpm build`

```bash
git add -A -- ':!IDEAS.md'
git commit -m "feat: add the data access layer for attempts"
```

---

### Task 4: Endpoints of the runner

**Files:**
- Create: `src/app/api/attempts/[attemptId]/state/route.ts`, `src/app/api/attempts/[attemptId]/answers/route.ts`, `src/app/api/attempts/[attemptId]/submit/route.ts`, `src/lib/attempt-route.ts`

**Interfaces:**
- Consumes: `getMutationSession`, `originAllowed`, `env`, the functions and the types of Task 3.
- Produces: the three endpoints of spec 14.4 with the bodies `StateBody`, `SaveBody`, `SubmitBody`, and `ApiErrorBody`.

```ts
// src/lib/attempt-route.ts (server-only)
export function apiError(code: ApiErrorCode, serverTime: string, resultsUrl?: string): Response; // JSON with the status of ERROR_STATUS
```

- [ ] **Step 1: Implement the three Route Handlers**

Each file exports one method and no route segment config. Each handler is thin (spec 7.4) and does these steps in this order:

1. `POST` only: refuse a request whose `Origin` header is not allowed (`originAllowed(request, env.BETTER_AUTH_URL, false)`) or whose `Content-Type` is not `application/json` (a parameter such as `; charset=utf-8` is permitted). The answer is the code `invalid`.
2. Get the session with `getMutationSession()`. No session: the code `signed_out`. The handler does not redirect.
3. `attemptId` is not a uuid: the code `not_found`.
4. `POST` only: parse the body with `answerInputSchema` or `submitBodySchema`. An error: the code `invalid`.
5. Call one function of the data access layer and map its result:

| Endpoint | Result of the function | Answer |
| --- | --- | --- |
| `state` | `in_progress` | 200 with `StateBody` |
| `state`, `answers` | `finished` | 409 with the code `finished` and `resultsUrl` |
| `answers` | `saved` | 200 with `SaveBody` |
| `submit` | `finished_now` | 200 with `SubmitBody` |
| `submit` | `already_finished` | 409 with the code `finished` and `resultsUrl` |
| all | `not_found`, `invalid` | 404 or 422 with the code |

- Each answer contains `serverTime`. For each code of steps 1 to 4, use `dbNow()`.
- Each answer has the header `Cache-Control: no-store`.
- `resultsUrl` is the path of `resultsPath`.

- [ ] **Step 2: Check the endpoints by hand**

Run `pnpm dev`. With `BASE=http://localhost:3000` and a uuid that is not an attempt:

```bash
curl -s -w ' %{http_code}\n' $BASE/api/attempts/00000000-0000-4000-8000-000000000000/state
curl -s -w ' %{http_code}\n' -X POST $BASE/api/attempts/00000000-0000-4000-8000-000000000000/answers \
  -H 'content-type: application/json' -H 'origin: https://evil.example' -d '{"questionId":"a","optionIds":[],"flagged":false}'
```

Expected: a body with `"code":"signed_out"` and `401`. Then a body with `"code":"invalid"` and `422`. Each body has `serverTime`.

- [ ] **Step 3: Run the checks and commit**

Run: `pnpm test && pnpm lint && pnpm build`

```bash
git add -A -- ':!IDEAS.md'
git commit -m "feat: add the endpoints of the runner"
```

---

### Task 5: Start of an attempt, exam page, and exam list

**Files:**
- Create: `src/lib/actions/attempts.ts`, `src/components/exams/start-exam-button.tsx`, `src/components/exams/show-results-button.tsx`
- Modify: `src/lib/data/exams.ts`, `src/app/(app)/exams/page.tsx`, `src/app/(app)/exams/[slug]/page.tsx`, `src/components/exams/exam-item.tsx`, `STYLE.md`

**Interfaces:**
- Consumes: `startAttempt`, `getMutationSession`, `bestResult`, `runnerPath`, `resultsPath`, `Sheet`, `Button`, `Chip`, `LocalDate`, `percentFloor`.
- Produces:

```ts
// src/lib/actions/attempts.ts ("use server")
export function startAttemptAction(slug: string): Promise<{ ok: false; reason: "signed_out" | "not_found" | "closed" | "no_attempts_left" }>;
// On success it calls redirect(runnerPath(slug, attemptId)) and does not return.

// src/lib/data/exams.ts: additions
export type ExamPageAttempt = {
  id: string; number: number; state: "in_progress" | "time_ended" | "submitted" | "timed_out";
  startedAt: string; finishedAt: string | null; scorePoints: number | null; maxPoints: number | null; passed: boolean | null;
};
export type ExamPageData = /* the fields of part 2, and: */ {
  attempts: ExamPageAttempt[];                      // the newest attempt first
  action: "continue" | "show_results" | "start" | "used_all" | "closed";
  activeAttemptId: string | null;                   // the attempt of "continue" or of "show_results"
  nextAttemptNumber: number;
};

// src/components/exams/start-exam-button.tsx ("use client")
export function StartExamButton(props: {
  slug: string; label: "Start exam" | "Try again";
  confirm: { timeLimitSeconds: number | null; attemptNumber: number; maxAttempts: number | null } | null;
}): React.JSX.Element;

// src/components/exams/show-results-button.tsx ("use client")
export function ShowResultsButton(props: { attemptId: string }): React.JSX.Element;
```

- [ ] **Step 1: Add the status "Time ended" to `STYLE.md`** (spec 7.10)

In the table of section 13.1, add the row: `| Time ended | Time ended (neutral chip) | Progress has its value. Time is full. Score shows only its track |`. In a row, the word "Time ended" has no color.

- [ ] **Step 2: Add the attempts to `src/lib/data/exams.ts`**

- "Time ended" is a condition of the query: `status = 'in_progress' and now() > deadline_at + interval '10 seconds'`. The functions only read.
- `listExamsForStudent`: the status and the rings follow the table of spec 13.1 and the table of spec 15.1.
  - `in_progress`: Progress is the number of questions with an answer ÷ the questions of the version of the attempt. Time is the time that passed ÷ the time limit, from `now()` of the database, with a maximum of 1. Score is null.
  - `time_ended`: Progress of that attempt, Time is 1, Score is null.
  - `passed` or `failed`: from the best finished attempt (`bestResult`). Score is points ÷ maximum, Progress is `answered_count` ÷ the questions of its version, Time is the duration ÷ the time limit of its version.
  - A ring with no time limit has the value null.
  - `closed` has the `archived` exams of which the student has an attempt.
- `getExamPage`: `attemptsUsed` counts the attempts in each state. `action` follows the table of spec 13.2, in the order of its rows: an attempt in progress gives `continue`, an attempt that is "Time ended" gives `show_results`, a `published` exam with attempts left gives `start`, no attempts left gives `used_all`, and an `archived` exam gives `closed`.

- [ ] **Step 3: Implement the Server Action and the two buttons**

- `startAttemptAction`: validates the slug with Zod, gets the session with `getMutationSession()`, calls `startAttempt`, and redirects.
- `StartExamButton`: with `confirm` null, a press calls the action. With `confirm`, a press opens a `Sheet` first. The button is busy while the action runs, thus a second press does nothing. An error of the action shows in a `Banner`.
- `ShowResultsButton`: sends `POST /api/attempts/<id>/submit` with the body `{ "answers": [] }`. With the status 200 or the code `finished`, it opens `resultsUrl`. An error shows in a `Banner`.

Texts:

| Part | Text |
| --- | --- |
| Dialog of the start: title | "Start the exam?" |
| Dialog: line for a time limit | "Time limit: 60 min. The timer cannot stop." With no time limit, the dialog has no such line |
| Dialog: line for the attempt | "This is attempt 2 of 3." With no limit of attempts: "This is attempt 2." |
| Dialog: buttons | "Start exam", "Cancel" |
| Error `no_attempts_left` | "You used all attempts" |
| Error `closed` or `not_found` | "This exam is closed" |
| Error `signed_out`, in the two buttons | "You are signed out. Sign in again." with a link to `/sign-in` |
| `ShowResultsButton`: the code `not_found` | "This exam is not available" |
| `ShowResultsButton`: no answer from the server | "The results did not load. Try again." |

- [ ] **Step 4: Complete the exam page and the exam list** (spec 13.1 and 13.2)

- Main action, below the facts:

| `action` | Content |
| --- | --- |
| `continue` | A Large Primary link "Continue exam" to the runner |
| `show_results` | `ShowResultsButton` with the label "Show results" |
| `start` | `StartExamButton` with the label "Start exam". `confirm` is not null if the exam has a time limit or a limit of attempts |
| `used_all` | No button. The text "You used all attempts" |
| `closed` | No button. The banner "This exam is closed" of part 2 |

- The banner "This exam is closed" shows for each `archived` exam, also with the action `continue` or `show_results`.
- "Your attempts": a section with one row for each attempt: "Attempt 1", the `LocalDate` of the start, the percent (`percentFloor`), and a Passed or Failed chip. A row of a finished attempt is a link to its results page. A row of an attempt in progress shows the chip "In progress", and a "Time ended" row shows the neutral chip. The section does not show with no attempts.
- The exam list now shows the four statuses with their chips and rings.

- [ ] **Step 5: Run the checks and commit**

Run: `pnpm test && pnpm lint && pnpm build`

```bash
git add -A -- ':!IDEAS.md'
git commit -m "feat: add the start of an attempt and the attempt states of the exam pages"
```

---

### Task 6: Runner

**Files:**
- Create: `src/app/(focus)/layout.tsx`, `src/app/(focus)/exams/[slug]/attempt/[attemptId]/page.tsx`, `src/components/runner/runner.tsx`, `src/components/runner/use-attempt-sync.ts`, `src/components/runner/use-countdown.ts`, `src/components/runner/timer-capsule.tsx`, `src/components/runner/question-navigator.tsx`, `src/components/runner/answer-options.tsx`

**Interfaces:**
- Consumes: `requirePageUser`, `getRunnerData`, `Markdown`, `QUESTION_TYPES`, `optionLetter`, the types of `attempt-api.ts`, `Sheet`, `Button`, `Banner`, `Rings`, `formatDuration`.
- Produces:

```ts
// src/components/runner/runner.tsx ("use client")
export type RunnerQuestion = {
  id: string; type: "single_choice" | "multiple_choice"; instruction: string;
  points: number;                               // the eyebrow shows it: "Question 7 · 2 points" ("1 point" for one)
  prompt: React.ReactNode; longPrompt: boolean; // longPrompt: the source has more than 140 characters (STYLE 13.4)
  options: { id: string; letter: string; content: React.ReactNode }[];
};
export function Runner(props: {
  attemptId: string; slug: string; title: string; language: string; questions: RunnerQuestion[];
  initialAnswers: Record<string, string[]>; initialFlags: string[];
  deadlineAt: string | null; timeLimitSeconds: number | null;
}): React.JSX.Element;
```

- [ ] **Step 1: Implement the page**

- `(focus)/layout.tsx` renders only its children. It has no navigation and no halo.
- The page reads `params` below `<Suspense>` with a `Skeleton` of the question card as its fallback, and calls `requirePageUser()` and `getRunnerData`. `finished`: `redirect(resultsPath(slug, attemptId))`. `not_found`: `notFound()`.
- The page renders each prompt and each option with `<Markdown lang={language}>` and gives the elements to `Runner` as props (spec 7.9). The props contain no `correct` flag and no explanation.

- [ ] **Step 2: Implement the save logic `use-attempt-sync.ts`** (spec 14.5, 14.6, 14.11)

- The hook holds the answers, the flags, and the set of questions that the server did not confirm.
- A change of an answer or a flag: wait 500 ms after the last change of that question, then send `POST …/answers` for that question.
- A move to a different question sends the answer that is not saved immediately.
- When the page goes to the background (`visibilitychange`) or closes (`pagehide`): send each answer that is not saved with `fetch` and `keepalive: true`.
- A request with no answer after 10 seconds is stopped (`AbortController`). After a failure, try again after 1, 2, 4, and 8 seconds, and then each 30 seconds.
- A maximum of one save request runs for each question at the same time. A change while that request runs goes to the server after the request ends (success, failure, or stop). Reason: two requests for one question can get to the server in the opposite order, and the older answer would then stay.
- A question is confirmed only if a request for it was successful and the question did not change while that request ran. After a stopped request, the question stays not confirmed until a later request for it is successful.
- While an answer is not saved, a `beforeunload` handler makes the browser show its warning.
- At the start and each time the page shows again: call `GET …/state`, take the answers and the flags of the server, and put the answers that are not confirmed on top.
- From each answer of an endpoint, calculate the difference between `serverTime` and the clock of the device, and give it to the timer.
- Codes: `finished` opens `resultsUrl`. `not_found` stops the saves and sets a state that the runner shows. `signed_out` sets a state that the runner shows, and the saves wait. The next `state` call (when the page shows again) and a try each 30 seconds test the session. When a request is successful again, the state goes away and the hook sends all answers that are not confirmed.
- `flush(): void` sends each answer that is not saved immediately with `keepalive: true`. The hook also calls it when it unmounts.
- `submit(): Promise<"done" | "failed">` sends `POST …/submit` with only the answers that are not confirmed.

- [ ] **Step 3: Implement the timer** (spec 14.7, STYLE 13.7)

- `use-countdown.ts`: the remaining time is `deadlineAt` minus (the clock of the device plus the difference). It reads the clock only in an effect. It gives no value until the first answer of the `state` endpoint.
- The runner reads `localStorage` and the address (`?q=`) only in an effect or in an event handler, not while it renders. If not, the server render fails or the hydration does not agree.
- `timer-capsule.tsx`: the three states of STYLE 13.7. Warning: 10% of the time limit or less is left. Critical: 60 seconds or less are left. If the two limits are the same moment, the critical state shows.
- The capsule is a button that hides or shows the time. The choice is in `localStorage` with the key `runner-hide-time`. When the warning state starts, the time shows again.
- One element with `role="status"` and `sr-only` gets one message when a state starts: "<n> minutes left" at the warning limit, "1 minute left", and "Time is up".
- An exam with no time limit shows no capsule. The empty container stays.

- [ ] **Step 4: Implement the runner** (spec 14.3, 14.8, 14.10, STYLE 13.3 to 13.6)

- The shell of STYLE 13.3: the top bar with the close button, the title button, and the timer capsule; the progress bar; the question card; the action bar.
- The question card of STYLE 13.4 and the answer options of STYLE 13.5. `single_choice` uses radio buttons, and a press on the selected option removes the answer. `multiple_choice` uses checkboxes. The eyebrow is "Question 7 · 2 points". The instruction line is `instruction`.
- The progress bar and the navigator count a question as answered only if it has one or more selected options.
- All questions are in memory. A change of question makes no request. The number of the current question is in the address: `window.history.replaceState` with `?q=7`. At the start, the runner reads `q` from the address.
- The action bar: "Previous question" (disabled on question 1), the flag button, and "Next question". On the last question the main button is "Submit exam".
- The question navigator of STYLE 13.6: a sheet in the compact and medium modes, and a card at the right in the wide mode. It has the summary line and a "Submit exam" button.
- A banner shows above the question card only for a problem.
- The focus goes to the question card after a change of question.

Texts:

| Part | Text |
| --- | --- |
| Dialog of the submit: title | "Submit the exam?" |
| Dialog: lines | "3 questions have no answer." and "2 questions are flagged." A line with the number zero does not show. With the two numbers zero: "All questions have an answer." |
| Dialog: buttons | "Submit exam", "Go back" |
| Dialog of the close button | Title "Leave the exam?", text "Your answers are saved. The timer does not stop." For an exam with no time limit, the text is "Your answers are saved." Buttons "Leave", "Stay". "Leave" calls `flush()` first, and then sets `window.location.href` to `/exams/<slug>` |
| Banner: a save failed | Title "Your last answer is not saved", text "Check your connection. The app tries again." It goes away when all answers are saved |
| Banner: `signed_out` | Title "You are signed out", text "Sign in again in a new tab. Your answers stay here.", and a link "Sign in" to `/sign-in` with `target="_blank"` |
| State `not_found` | The runner shows "This exam is not available" and a link "Go to exams" |
| Dialog at time zero: title | "Time is up" |
| Dialog at time zero: after a successful submit | "Your answers are submitted." and the button "Show results" |
| Dialog at time zero: after the deadline plus 10 seconds with no successful submit | "The app uses the answers that it saved." and the button "Show results". The button sends the submit request again and opens the results page when the request is successful |

- When the timer gets to zero: lock the answers, open the "Time is up" dialog (a `Sheet` with `dismissible={false}`), and send the submit request. If it fails, try again until 10 seconds after the deadline.
- An attempt that is already "Time ended" when the runner starts shows the last state of the dialog immediately.

- [ ] **Step 5: Run the checks and commit**

Run: `pnpm test && pnpm lint && pnpm build`

```bash
git add -A -- ':!IDEAS.md'
git commit -m "feat: add the runner"
```

---

### Task 7: Results page

**Files:**
- Create: `src/app/(app)/exams/[slug]/results/[attemptId]/page.tsx`, `src/components/results/review-list.tsx`

**Interfaces:**
- Consumes: `requirePageUser`, `getResults`, `getExamPage`, `Rings`, `Chip`, `Banner`, `StartExamButton`, `percentFloor`, `formatDuration`, `runnerPath`.

- [ ] **Step 1: Build the page** (spec 15.2, STYLE 13.8)

- The content is below `<Suspense>` with a `Skeleton` as its fallback. It calls `requirePageUser()` and `getResults`. `in_progress`: `redirect(runnerPath(slug, attemptId))`. `not_found`: `notFound()`.
- From top to bottom:
  1. The page header: the eyebrow is the title of the exam, and the title is "Results".
  2. The hero card with a ring set of 208px (`size-52`), the percent in the center, and the line "Pass mark 60%". Ring values: the table of spec 15.1. `passMark` is `passMarkPercent / 100`. An exam with no time limit has no Time ring.
  3. A Passed or Failed chip below the rings.
  4. The numbers: Score ("86%", with "2 of 3 points" as its unit line), Progress ("24/30"), and Time (`formatDuration`). An exam with no time limit has the numbers Score and Progress only.
  5. For `timed_out`: an information banner with the title "The time ended. The app submitted your saved answers."
  6. If `canRetry`: `StartExamButton` with the label "Try again". Get `confirm` from `getExamPage` (the current version).
  7. The review list: one row for each question with the status badge, "Question 7", the excerpt as the second line, a flag icon for a flagged question, and the word of the result (STYLE 13.8). A row is a link to `…/questions/<number>`.
- Part 4 adds the leaderboard card between items 5 and 6.

- [ ] **Step 2: Run the checks and commit**

Run: `pnpm test && pnpm lint && pnpm build`

```bash
git add -A -- ':!IDEAS.md'
git commit -m "feat: add the results page"
```

---

### Task 8: Review of a question and the copy button

**Files:**
- Create: `src/app/(app)/exams/[slug]/results/[attemptId]/questions/[number]/page.tsx`, `src/components/results/review-card.tsx`, `src/components/results/copy-button.tsx`
- Modify: `STYLE.md`

**Interfaces:**
- Consumes: `requirePageUser`, `getReviewQuestion`, `questionMarkdown`, `Markdown`, `QUESTION_TYPES`, `optionLetter`, `Chip`, `resultsPath`.
- Produces:

```ts
// src/components/results/copy-button.tsx ("use client")
export function CopyButton(props: { text: string }): React.JSX.Element;
```

- [ ] **Step 1: Add the header of the review card to `STYLE.md`** (spec 7.10)

In section 13.9, replace the rule of the chip: the result chip is in the line of the eyebrow, immediately before the copy button. Add a row to the decision log of section 17.

- [ ] **Step 2: Build the page** (spec 15.3, STYLE 13.9 and 13.5)

- The content is below `<Suspense>` with a `Skeleton` as its fallback. It calls `requirePageUser()`, parses `number` as a whole number, and calls `getReviewQuestion`. Null gives `notFound()`.
- The question card: the eyebrow "Question 7 of 30", then at the end of that line the result chip (Correct, Incorrect, or Not answered) and the `CopyButton`. Then the prompt, the instruction line, the options with the review states of STYLE 13.5, and the explanation block if the question has an explanation.
- The options are not inputs. Each icon at the end has its text alternative.
- Links: "Previous question" (not on question 1), "Next question" (not on the last question), and "Back to results".
- All Markdown uses `<Markdown lang={language}>`.

- [ ] **Step 3: Implement `CopyButton`** (spec 16.2)

- The page makes the text on the server with `questionMarkdown` and gives it as the `text` prop.
- The button is the icon button of STYLE 13.4 with the `aria-label` "Copy the question as Markdown".
- A press calls `navigator.clipboard.writeText(text)`. Success: the icon changes to a check mark for 2 seconds, and an element with `role="status"` and `sr-only` gets the text "Copied". Failure: the button stays the same, and the element gets the text "Copy failed".

- [ ] **Step 4: Run the checks and commit**

Run: `pnpm test && pnpm lint && pnpm build`

```bash
git add -A -- ':!IDEAS.md'
git commit -m "feat: add the review of a question and the copy button"
```

---

### Task 9: Check by hand

This task has no code. It is the two checks of spec 21.3 for part 3. Use a browser tool if one is available. If not, use `curl` with one cookie file for each student. Create the exams through the MCP endpoint.

- [ ] **Step 1:** Create the example exam of spec 8.1 with a new slug (for example `biology-unit-3-timed`) and `timeLimitMinutes: 5`. As student A, start it, answer the two questions, and submit. Expected: the score on the results page agrees with the answer key. A correct `single_choice` answer and an incorrect `multiple_choice` answer give 1 of 3 points and 33%.
- [ ] **Step 2:** In the HTML of the runner page and in the answers of the three endpoints, search for `"correct"` (the JSON key, with its quotation marks) and for the explanation text. Expected: no result (Review Focus 4). The instruction "Choose all correct answers." is not a result.
- [ ] **Step 3:** As student B, open the address of the runner, of the results, and of a review of the attempt of student A. Expected: "Not found" for each one. The `state` endpoint gives the code `not_found`.
- [ ] **Step 4:** As student A, press "Start exam" for a new exam with the network tool open, and copy the request of the Server Action as a `curl` command (with its `Next-Action` header, its body, and its cookie). Leave the attempt in progress. Delete the row of that attempt with `psql`, and then run the command two times at the same moment (`cmd & cmd & wait`). Expected: one new row in `attempt`, and the two answers redirect to the same address of the runner (Review Focus 1). Do the same test on the last permitted attempt of an exam with `maxAttempts`. Expected: no answer is `no_attempts_left`.
- [ ] **Step 5:** Create an exam with `timeLimitMinutes: 1`. Start it, save one answer, and close the browser. After 75 seconds: the exam list and the exam page show "Time ended", and the main action is "Show results". Press "Show results". Expected: the results page with the banner of a `timed_out` attempt and the Time `1:00`. Then `psql … -c "select finished_at = deadline_at, answers from attempt where id = '<id>'"` gives `t` and the saved answer. Then send a save request for that attempt. Expected: the code `finished`, and the stored answers did not change (Review Focus 2).
- [ ] **Step 5b:** Start a second attempt of the same exam, and wait 75 seconds with no request. Send a save request. Expected: the code `finished`, the state `timed_out`, an end time that is equal to the deadline, and the answer of the request is not stored.
- [ ] **Step 6:** Start a new attempt in two tabs. Submit in the first tab. In the second tab, change an answer. Expected: the second tab opens the results page, and the result did not change (Review Focus 5).
- [ ] **Step 7:** In a review page, press the copy button and paste the text. Expected: the format of spec 16.1.
- [ ] **Step 8:** Call `GET /api/cron/maintenance` with the secret, with one attempt that is "Time ended". Expected: `attempts` is 1. A second call gives 0.
- [ ] **Step 9:** Call the MCP tool `delete_exam` for an exam with attempts, with no `confirmAttemptCount`. Expected: an error with the number of attempts. With the correct number, the exam and its attempts are deleted, and an open runner of that exam shows "This exam is not available" at its next save.
- [ ] **Step 10:** If a step fails, correct the code, run `pnpm test && pnpm lint && pnpm build`, and commit the correction.
