# Part 2: Exams and MCP Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** The agent of the owner creates an exam with one tool call. A student sees the exam in the list and on its page.

**Architecture:** One Zod schema in `src/lib/exam` defines the exam document and gives its JSON Schema. Two tables hold the exams and their versions, which never change. The MCP server is one Route Handler with a bearer token and seven exam tools. Its data functions are in their own file, and no page imports them. The pages read only the small columns of a version.

**Tech Stack:** Next.js 16.4.6, `zod` 4.6.7, `mcp-handler` 2.4.0, `@modelcontextprotocol/server` 2.4.0, `react-markdown` 10.1.0, `remark-gfm` 4.0.1, Drizzle, Vitest.

**Spec:** `docs/superpowers/specs/2026-11-27-examinatooooor-app-design.md`. This plan is part 2 of its section 22. "Spec 8.4" means section 8.4 of that file. "STYLE 13.1" means section 13.1 of `STYLE.md`.

**Needs:** Part 1 is complete (`docs/superpowers/plans/2026-11-27-part-1-accounts.md`).

## Global Constraints

- Do the work on a branch named `feat/exams-mcp`, made from the branch of part 1.
- Use `pnpm` only. Install each new package with its exact version (`pnpm add -E`). After the installation, `pnpm why zod` must show one version of `zod`.
- Before you write Next.js code, read the relevant guide in `node_modules/next/dist/docs/` (rule of `AGENTS.md`). For the MCP endpoint, read `01-app/03-api-reference/03-file-conventions/route.md`, the page of `maxDuration` in the route segment config reference, and the README of the installed `mcp-handler` first. The guide `02-guides/mcp.md` is about the endpoint of the development server and does not apply. If an API name of this plan is different in the installed version, use the installed name and keep the behavior of the spec.
- Obey the layer rules of spec 7.4 and the Next.js rules of spec 7.5.
- `src/lib/exam` is pure: it imports no database code, no Next.js code, and no `server-only`.
- Each file in `src/lib/data/` starts with `import "server-only";`. The file `src/lib/data/admin-exams.ts` is only for the MCP tools: no page, no Server Action, and no runner endpoint imports it.
- The answer key (the `correct` flags and the explanations) never goes to a page in this part.
- No page reads `exam_version.document` in this part (spec 7.6).
- Each new pattern goes into `STYLE.md` first (spec 22).
- Use only the tokens, classes, and recipes of `STYLE.md`. Icons come from `@phosphor-icons/react` (`/ssr` in a Server Component).
- **Tests are minimal** (spec 21). This plan adds two test files: the schema of the exam document and the public form of a question. Do not add other tests.
- Do not add `IDEAS.md` to a commit.
- Checks before each commit: `pnpm test && pnpm lint && pnpm build`.

## Review Focus

1. A document with many errors at the same time: the tool returns all of them in one result, each with its path, and it stores nothing. Test in Task 1 and check by hand in Task 7.
2. A wrong field name at each level (exam, question, option): each one is an error with its path. Test in Task 1.
3. `replace_exam` with a document that is equal to the current document but has its keys in a different order: the tool makes no new version. Check by hand in Task 7.
4. A request to `/api/mcp` with no token, an incorrect token, or with `MCP_ADMIN_TOKEN` not set: the status is 401, and the log does not contain the token. Check by hand in Task 4. The test of part 1 covers the comparison.
5. Markdown content with `<script>alert(1)</script>`, a `javascript:` link, and an `http:` image: the page shows the HTML source as text, and it renders no link and no image for the two addresses. Check in the browser in Task 6.

---

### Task 1: Schema of the exam document

**Files:**
- Create: `src/lib/exam/schema.ts`, `src/lib/exam/types/choice.ts`, `src/lib/exam/types/index.ts`, `src/lib/exam/example.ts`
- Test: `src/lib/exam/schema.test.ts`, `src/lib/exam/public.test.ts`

**Interfaces:**
- Produces:

```ts
// src/lib/exam/types/index.ts
export type Option = { id: string; text: string; correct: boolean };
export type Question = {
  id: string; type: "single_choice" | "multiple_choice"; prompt: string;
  options: Option[]; points: number; explanation?: string;
};
export type PublicOption = { id: string; text: string };
export type PublicQuestion = { id: string; type: Question["type"]; prompt: string; options: PublicOption[]; points: number };
export const questionSchema: z.ZodType<Question>;          // a discriminated union on "type"
export function toPublicQuestion(question: Question): PublicQuestion; // no "correct" flag and no explanation
export const QUESTION_TYPES: Record<Question["type"], { instruction: string }>;
// instruction: "Choose one answer." and "Choose all correct answers."

// src/lib/exam/schema.ts
export type ExamDocument = {
  schemaVersion: 1; slug: string; title: string; description?: string; language: string;
  timeLimitMinutes: number | null; passMarkPercent: number; maxAttempts: number | null; questions: Question[];
};
export type ExamError = { path: string; message: string };
export function parseExamDocument(input: unknown): { ok: true; document: ExamDocument } | { ok: false; errors: ExamError[] };
export function examJsonSchema(): object;                     // z.toJSONSchema(schema, { io: "input" }): a field with a default is not necessary.
                                                              // The schema uses no .transform and no z.preprocess (trim with z.string().trim())
export const EXAM_RULES_TEXT: string;                         // the rules of spec 8.4 and 8.5 as text for the agent
export type QuestionIndex = Record<string, { type: Question["type"]; options: string[] }>;
export function buildQuestionIndex(document: ExamDocument): QuestionIndex;
export function examTotals(document: ExamDocument): { questionCount: number; totalPoints: number };

// src/lib/exam/example.ts
export const EXAMPLE_EXAM: unknown; // the JSON of spec 8.1, with no change
```

- [ ] **Step 1: Write the failing tests** (tests 1 and 2 of spec 21.2)

`src/lib/exam/schema.test.ts`. Each "refuse" test makes a deep copy of `EXAMPLE_EXAM`, changes it, and reads `result.errors`:

| Test name | Assertion |
| --- | --- |
| it accepts the example of the spec | `parseExamDocument(EXAMPLE_EXAM).ok` is `true`. The document has `questions[1].points: 2`, `questions[0].options[0].correct: false`, and `questions[1].explanation` is `undefined` |
| it applies the defaults | A document with only `schemaVersion`, `slug`, `title`, and one question with no `points` gives `language: "en"`, `timeLimitMinutes: null`, `passMarkPercent: 50`, `maxAttempts: null`, and `points: 1` |
| it refuses a wrong field name of the exam | With `timeLimit: 60` added: one error has the path `timeLimit` |
| it refuses a wrong field name of a question and of an option | With `questions[0].hint` and `questions[0].options[1].isCorrect` added: the paths `questions[0].hint` and `questions[0].options[1].isCorrect` are in the errors |
| it refuses a question with no correct option | With all `correct` flags of `questions[1]` removed: one error has the path `questions[1].options` |
| it refuses a single_choice question with two correct options | With `questions[0].options[0].correct = true`: one error has the path `questions[0].options`, and its message ends with `This question has 2.` |
| it reports all errors in one result | With `title: ""`, `slug: "Bad Slug"`, `timeLimit: 60`, `questions[0].options[1].isCorrect = true`, and `questions[0].options[0].correct = true`: the errors contain the paths `title`, `slug`, `timeLimit`, `questions[0].options[1].isCorrect`, and `questions[0].options` |
| it refuses an id that is used two times | With `questions[1].id = "atp-organelle"`: one error has the path `questions[1].id` |
| it removes spaces before it applies the length rules | With `title: "   "`: one error has the path `title` |
| the question index has the ids of the options | `buildQuestionIndex(document)["atp-organelle"]` equals `{ type: "single_choice", options: ["a", "b", "c", "d"] }` |
| the totals are correct | `examTotals(document)` equals `{ questionCount: 2, totalPoints: 3 }` |

`src/lib/exam/public.test.ts`:

| Test name | Assertion |
| --- | --- |
| the public form has no answer key | For each question of the parsed example: `JSON.stringify(toPublicQuestion(q))` contains neither `"correct"` nor `"explanation"`, nor the explanation text of the question |
| the public form keeps the content | `toPublicQuestion(questions[0])` equals `{ id: "atp-organelle", type: "single_choice", prompt: <the prompt>, options: [{ id: "a", text: "The nucleus" }, …], points: 1 }` |

- [ ] **Step 2: Run the tests and make sure that they fail**

Run: `pnpm test`
Expected: FAIL. The modules do not exist.

- [ ] **Step 3: Implement the question types** (spec 8.3 and 8.6)

- `types/choice.ts`: one function makes the schema of a choice question for a given `type`. The two types are equal except for the rule of the correct options and the instruction.
- All objects are strict (`z.strictObject`): a field that is not in the tables of spec 8.2 and 8.3 is an error.
- `prompt` and `text` are trimmed before the length rules.
- Rule of the correct options, with the path `options` of the question. Messages: `a single_choice question must have exactly one option with "correct": true. This question has <n>.` and `a multiple_choice question must have one or more options with "correct": true. This question has 0.`
- Option ids are unique in the question. The error has the path of the second `id`.
- The rule of the correct options and the two rules of unique ids must also run when other fields of the same object have errors (for example an unknown field). In Zod 4, a refinement does not run after such an error of its object. Thus give these rules the `when` option of Zod 4, or run them in a second pass of `parseExamDocument` over the input. They ignore values that do not have the correct form.
- `types/index.ts` builds the discriminated union from the list of types. A new type needs one module and one entry in this list (spec 8.6).

- [ ] **Step 4: Implement `schema.ts`** (spec 8.2 and 8.4)

- The fields, the limits, the patterns, and the defaults of the table of spec 8.2. `title` is trimmed before the length rule.
- Question ids are unique in the exam. The error has the path of the second `id`.
- `parseExamDocument` first measures the JSON text of the input (`JSON.stringify`, UTF-8 bytes). More than 512 KB (524,288 bytes) gives one error with the path `(document)`.
- `parseExamDocument` reports all errors. It makes each path from the path of the Zod issue in the form `questions[3].options[1].text`. An error at the root has the path `(document)`. An unknown key gives one error for each key, with the path of the key and the message `this field is not permitted. Remove it or correct its name.`
- Each message is a sentence that tells the agent how to correct the field. Use custom messages for the rules of the tables, for example `slug: use 3 to 64 lowercase letters, digits, and single hyphens.`
- `EXAM_RULES_TEXT`: the rules of spec 8.4 and the table of spec 8.5, as plain text.

- [ ] **Step 5: Run the tests and make sure that they pass**

Run: `pnpm test`
Expected: PASS.

- [ ] **Step 6: Commit**

```bash
git add -A -- ':!IDEAS.md'
git commit -m "feat: add the schema of the exam document"
```

---

### Task 2: Tables `exam` and `exam_version`

**Files:**
- Create: `src/lib/db/app-schema.ts`, `src/lib/exam/status.ts`, `drizzle/*` (generated)
- Modify: `src/lib/db/schema.ts`

**Interfaces:**
- Produces:

```ts
// src/lib/db/app-schema.ts
export const exam;        // columns of spec 10.2
export const examVersion; // columns of spec 10.2. unique (exam_id, version). exam_id has ON DELETE CASCADE

// src/lib/exam/status.ts (pure)
export type ExamStatus = "draft" | "published" | "archived";
export const EXAM_STATUSES: readonly ExamStatus[];
export function canChangeStatus(from: ExamStatus, to: ExamStatus): boolean;
// true only for draft→published, published→archived, archived→published
```

- [ ] **Step 1: Define the two tables**

- The columns, the types, and the notes of spec 10.2. Each `id` has the default `gen_random_uuid()`. `created_at` and `updated_at` have the default `now()`.
- `exam.status` is `text` with a check constraint for the three values.
- `exam_version.question_index` and `exam_version.document` are `jsonb` with the types `QuestionIndex` and `ExamDocument`.
- `exam_version.description` can be null. It is null when the document has no description.
- `exam_version.language` is `text not null`, a copy of the field of the document, as `title` is. Spec 10.2 has this column since the review of this plan. Reason: the pages must not read `document` (spec 7.6), and they need the language for the `lang` attribute.
- `src/lib/db/schema.ts`: add `export * from "./app-schema";`

- [ ] **Step 2: Make and apply the migrations**

Run `pnpm db:generate`. Add a custom migration (`pnpm drizzle-kit generate --custom --name enable-rls-exams`) that enables Row Level Security on `exam` and `exam_version`. Run `pnpm db:migrate`.

Expected: `psql -h localhost -p 54329 -U postgres examinatooooor -c '\d exam_version'` shows the columns and the unique constraint.

- [ ] **Step 3: Implement `canChangeStatus`, run the checks, and commit**

Run: `pnpm test && pnpm lint && pnpm build`

```bash
git add -A -- ':!IDEAS.md'
git commit -m "feat: add the exam tables"
```

---

### Task 3: Data functions for the MCP tools

**Files:**
- Create: `src/lib/data/admin-exams.ts`

**Interfaces:**
- Consumes: `db`, `Tx`, `exam`, `examVersion`, `ExamDocument`, `buildQuestionIndex`, `examTotals`, `canChangeStatus`.
- Produces:

```ts
// src/lib/data/admin-exams.ts (server-only; only src/lib/mcp imports it)
export type AdminExamSummary = {
  slug: string; title: string; status: ExamStatus; version: number; questionCount: number;
  timeLimitMinutes: number | null; attemptCount: number; leaderboardEntryCount: number; updatedAt: string;
};
export function adminListExams(status?: ExamStatus): Promise<{ exams: AdminExamSummary[]; complete: boolean }>; // a maximum of 200
export function adminGetExam(slug: string): Promise<{ status: ExamStatus; version: number; document: ExamDocument } | null>;
export function adminCreateExam(document: ExamDocument, status: "published" | "draft"):
  Promise<{ ok: true; version: 1; status: ExamStatus } | { ok: false; reason: "slug_exists" }>;
export function adminReplaceExam(slug: string, document: ExamDocument):
  Promise<{ ok: true; version: number; changed: boolean } | { ok: false; reason: "not_found" }>;
export function adminSetExamStatus(slug: string, status: ExamStatus):
  Promise<{ ok: true; status: ExamStatus } | { ok: false; reason: "not_found" } | { ok: false; reason: "not_permitted"; from: ExamStatus }>;
export function adminDeleteExam(slug: string, confirmAttemptCount?: number):
  Promise<{ ok: true; versions: number; attempts: number; leaderboardEntries: number }
        | { ok: false; reason: "not_found" } | { ok: false; reason: "confirm"; attemptCount: number }>;
```

- [ ] **Step 1: Implement the six functions**

- Each function that writes uses one transaction, and all its queries use the client of the transaction (spec 10.3). It locks the `exam` row with `FOR UPDATE` before it changes it.
- `adminCreateExam`: inserts the exam and version 1 with the small columns (`title`, `description`, `time_limit_seconds` = minutes × 60, `pass_mark_percent`, `max_attempts`, `question_count`, `total_points`, `question_index`, `document`). The status `published` sets `published_at = now()`. A unique violation of the slug gives `slug_exists`. Find the code `23505` on the error or on its `cause`: Drizzle can put the error of the driver in `cause`. Make sure in the installed version.
- `adminReplaceExam`: compares the new document with the stored document of the current version with `isDeepStrictEqual` from `node:util` (the order of the keys of `jsonb` is different, thus do not compare JSON text). If they are equal: `changed: false` and no new version. If not: a new version with the next number, and `exam.current_version` and `updated_at` change.
- `adminSetExamStatus`: applies `canChangeStatus`. Each change sets `exam.updated_at = now()`. A change to `published` sets `published_at = now()`. A change of status makes no new version. A change to the status that the exam already has gives `not_permitted`.
- `adminDeleteExam`: counts the versions, the attempts, and the leaderboard entries in the transaction. If the number of attempts is more than zero and `confirmAttemptCount` is not equal to it: `confirm` with the number, and no deletion. If not: one `DELETE` of the exam row. The database deletes the other rows.
- In this part, the tables `attempt` and `leaderboard_entry` do not exist. Put the two counts in two internal functions: `countAttempts(client: DbClient, examIds: string[]): Promise<Map<string, number>>` and `countLeaderboardEntries(client: DbClient, examIds: string[]): Promise<Map<string, number>>`, with `type DbClient = typeof db | Tx`. In this part they give 0 for each id. `adminListExams` and `adminDeleteExam` call them for their numbers. Part 3 and part 4 replace only the bodies of the two functions.

- [ ] **Step 2: Run the checks and commit**

Run: `pnpm test && pnpm lint && pnpm build`

```bash
git add -A -- ':!IDEAS.md'
git commit -m "feat: add the data functions for the exam tools"
```

---

### Task 4: MCP endpoint with the seven exam tools

**Files:**
- Create: `src/lib/origin.ts`, `src/lib/mcp/result.ts`, `src/lib/mcp/exam-tools.ts`, `src/app/api/mcp/route.ts`
- Modify: `README.md`, `package.json`

**Interfaces:**
- Consumes: `bearerMatches` and `env` of part 1, the functions of Task 3, `parseExamDocument`, `examJsonSchema`, `EXAM_RULES_TEXT`, `EXAMPLE_EXAM`.
- Produces:

```ts
// src/lib/origin.ts (no server-only: it reads only the request and one string)
export function appOrigin(request: Request, configuredUrl: string | undefined): string;
// The origin of configuredUrl (BETTER_AUTH_URL) if it is set. If not, the origin of request.url.
export function originAllowed(request: Request, configuredUrl: string | undefined, allowMissing: boolean): boolean;
// With an Origin header: true only if it is equal to the origin of request.url or to the origin of configuredUrl.
// With no Origin header: the value of allowMissing.

// src/lib/mcp/result.ts
export function toolResult(data: Record<string, unknown>): { structuredContent: Record<string, unknown>; content: [{ type: "text"; text: string }] };
export function toolError(message: string, data?: Record<string, unknown>): ReturnType<typeof toolResult> & { isError: true };
// structuredContent is { error: message, ...data }. The text block is the message, then an empty line, then the same data as JSON.
export function logToolCall(entry: { tool: string; slug?: string; ok: boolean; ms: number }): void; // one console.log line of JSON

// src/lib/mcp/exam-tools.ts
export function registerExamTools(server: McpServer, context: { origin: string }): void;
```

- [ ] **Step 1: Install the packages**

```bash
pnpm add -E mcp-handler@2.4.0 @modelcontextprotocol/server@2.4.0
pnpm why zod
```

Expected: one version of `zod`.

- [ ] **Step 2: Implement the Route Handler** (spec 12.1 and 12.2)

- The file exports only `POST` and `maxDuration = 60`.
- `mcp-handler` finds its endpoint from a base path: set `basePath: "/api"`, thus the endpoint is `/api/mcp`. Turn its SSE transport off (`disableSse: true`). Make sure of the two option names in the README of the installed version.
- Make the handler in `POST` for each request, thus `registerExamTools(server, { origin: appOrigin(request, env.BETTER_AUTH_URL) })` gets the origin of that request.
- Order of the checks: first the `Origin` header (`originAllowed(request, env.BETTER_AUTH_URL, true)`; if not allowed, the status 403), then the token.
- Token: `withMcpAuth(handler, verifyToken, { required: true })`. `verifyToken` uses `bearerMatches(header, env.MCP_ADMIN_TOKEN, 32)`. It returns `undefined` for a token that does not pass. It never throws. A refused request gets the status 401 with a `WWW-Authenticate: Bearer` header.
- Options of the server: `capabilities: { tools: { listChanged: false } }` and `maxSubscriptions: 0`. No Redis and no SSE route. Do not set the `verboseLogs` option of `mcp-handler`: with it, the package writes requests and results to the log.
- The code never writes the token to a log.

- [ ] **Step 3: Implement the seven tools** (spec 12.3 and 12.4)

Each tool has a `title`, a `description` (what it does, what it returns, and the related tool), an `inputSchema` (`z.object`), and an `outputSchema`. Each result uses `toolResult` or `toolError`. Each call ends with `logToolCall`. The log line has no exam document. The URL of an exam is `<origin>/exams/<slug>`.

| Tool | Annotations | Input | Behavior |
| --- | --- | --- | --- |
| `get_exam_schema` | `readOnlyHint: true` | none | Returns `{ schema: examJsonSchema(), rules: EXAM_RULES_TEXT, example: EXAMPLE_EXAM }` |
| `list_exams` | `readOnlyHint: true` | `status` (optional, one of the three statuses) | Returns the exams with their URL, and `complete` |
| `get_exam` | `readOnlyHint: true` | `slug` | Returns the status, the version, the URL, and the document with the answer key. Unknown slug: an error that names `list_exams` |
| `create_exam` | – | `exam` (an open object: `z.record(z.string(), z.unknown())`), `status` (`"published"` or `"draft"`, default `"published"`) | Validates with `parseExamDocument`. Errors: `toolError` with the list of errors, and nothing is stored. `slug_exists`: an error that tells the agent to use `replace_exam` or a different slug. With `"draft"`, the result says that students cannot see the exam until its status is `published` |
| `replace_exam` | – | `slug`, `exam` (open object) | Validates. The `slug` of the document must be equal to the `slug` argument: if not, an error. With `changed: false`, the result says that the document is equal and that no new version was made |
| `set_exam_status` | – | `slug`, `status` | `not_permitted`: an error that gives the permitted changes: `draft` to `published`, `published` to `archived`, `archived` to `published` |
| `delete_exam` | `destructiveHint: true` | `slug`, `confirmAttemptCount` (optional integer) | `confirm`: an error with the number of attempts, the instruction to call the tool again with `confirmAttemptCount: <n>`, and the note that `set_exam_status` with `archived` hides the exam and keeps the results |

The text of each error of an exam document is one line for each error: `<path>: <message>`.

An unknown slug in `get_exam`, `replace_exam`, `set_exam_status`, and `delete_exam` gives the error `No exam has the slug <slug>. Call list_exams to see the slugs.`

- [ ] **Step 4: Add the setup of the token to `README.md`**

Add steps 8 and 9 of spec 20.3 and the commands of spec 12.5. Add `MCP_ADMIN_TOKEN=<output of: openssl rand -hex 32>` to `.env.local`.

- [ ] **Step 5: Check the endpoint by hand**

Run `pnpm dev`. Then, with `URL=http://localhost:3000/api/mcp`:

```bash
set -a; source .env.local; set +a
curl -s -o /dev/null -w '%{http_code}\n' -X POST $URL -H 'content-type: application/json' -d '{}'
curl -s -o /dev/null -w '%{http_code}\n' -X POST $URL -H 'content-type: application/json' -H 'Authorization: Bearer wrong' -d '{}'
curl -s -o /dev/null -w '%{http_code}\n' -X POST $URL -H 'content-type: application/json' -H "Authorization: Bearer $MCP_ADMIN_TOKEN" -H 'Origin: https://evil.example' -d '{}'
curl -s -o /dev/null -w '%{http_code}\n' $URL
curl -s -X POST $URL -H 'content-type: application/json' -H 'accept: application/json, text/event-stream' \
  -H "Authorization: Bearer $MCP_ADMIN_TOKEN" -d '{"jsonrpc":"2.0","id":1,"method":"tools/list"}'
```

Expected: `401`, `401`, `403`, `405`, and a list with the seven tool names. If the installed protocol revision needs an `initialize` request first, send it first. The terminal of `pnpm dev` shows no token.

Then start `pnpm dev` again with an empty variable (`MCP_ADMIN_TOKEN= pnpm dev`) and send the fifth request again. Expected: `401`.

- [ ] **Step 6: Run the checks and commit**

Run: `pnpm test && pnpm lint && pnpm build`

```bash
git add -A -- ':!IDEAS.md'
git commit -m "feat: add the MCP server with the exam tools"
```

---

### Task 5: Markdown component

**Files:**
- Create: `src/components/markdown.tsx`
- Modify: `package.json`

**Interfaces:**
- Produces:

```ts
// src/components/markdown.tsx (Server Component; it starts with import "server-only")
export function Markdown(props: { source: string; lang?: string; className?: string }): React.JSX.Element;
```

- [ ] **Step 1: Add the Markdown styles to `STYLE.md`, then install and implement** (spec 7.9 and 8.5)

Add a section "13.12 Markdown content" to `STYLE.md` with the table of this step, and a row to the decision log of section 17.

```bash
pnpm add -E react-markdown@10.1.0 remark-gfm@4.0.1
```

- `react-markdown` with `remark-gfm`. No `rehype-raw` and no `dangerouslySetInnerHTML`: HTML source shows as text.
- The wrapper is a `<div>` with the `lang` attribute, if `lang` is given.
- Map each element to the classes of `STYLE.md`:

| Element | Render |
| --- | --- |
| Paragraph, bold, italic, list, block quote | The element with the text classes of the guide. A block quote has `border-l-2 border-separator pl-4 text-ink-muted` |
| Heading (all levels) | A paragraph with `font-semibold` |
| Inline code | `font-mono text-footnote rounded-badge bg-surface-inset px-1.5 py-0.5`. Only for `code` that is not in a `pre`: `react-markdown` 10 does not tell the `code` component if the code is inline, thus find the block in the `pre` component |
| Code block | The `pre` element gets `overflow-x-auto rounded-field bg-surface-inset p-4 font-mono text-footnote` (STYLE 13.4). No color for the syntax |
| Table | The table in a `<div class="overflow-x-auto">` |
| Link | Only for an address that starts with `https://`: `<a target="_blank" rel="noopener noreferrer" class="text-accent underline">`. All other addresses: the text of the link with no `<a>` |
| Image | Only for an address that starts with `https://`: `<img>` with `alt`, `loading="lazy"`, `referrerPolicy="no-referrer"`, and `rounded-block max-w-full`. All other addresses: the text alternative |

- The component must not put a block element in a `<p>`.

- [ ] **Step 2: Run the checks and commit**

Run: `pnpm test && pnpm lint && pnpm build`

```bash
git add -A -- ':!IDEAS.md'
git commit -m "feat: add the Markdown component"
```

---

### Task 6: Exam list and exam page

**Files:**
- Create: `src/lib/data/exams.ts`, `src/lib/format.ts`, `src/components/exams/exam-item.tsx`, `src/app/(app)/exams/[slug]/page.tsx`
- Modify: `src/app/(app)/exams/page.tsx`, `src/app/(app)/layout.tsx`

**Interfaces:**
- Consumes: `requirePageUser`, `db`, `Markdown`, `Rings`, `PageHeader`, `EmptyState`, `Chip`, `Banner`, `Skeleton`.
- Produces:

```ts
// src/lib/format.ts (pure)
export function formatMinutes(seconds: number): string;   // 3600 gives "60 min"
export function formatDuration(seconds: number): string;  // "42:10" below one hour, "1:02:05" for one hour and more
export function examMeta(questionCount: number, timeLimitSeconds: number | null): string; // "30 questions · 60 min", "1 question", or "30 questions"

// src/lib/data/exams.ts (server-only)
export type ExamStudentStatus = "not_started" | "in_progress" | "time_ended" | "passed" | "failed";
export type ExamListItem = {
  slug: string; title: string; language: string; questionCount: number; timeLimitSeconds: number | null; passMarkPercent: number;
  status: ExamStudentStatus;
  rings: { score: number | null; progress: number | null; time: number | null }; // each value from 0 to 1, or null for only the track
};
export function listExamsForStudent(userId: string): Promise<{ open: ExamListItem[]; closed: ExamListItem[] }>;
export type ExamPageData = {
  slug: string; title: string; description: string | null; language: string; examStatus: "published" | "archived";
  questionCount: number; timeLimitSeconds: number | null; passMarkPercent: number; maxAttempts: number | null;
  attemptsUsed: number;
};
export function getExamPage(userId: string, slug: string): Promise<ExamPageData | null>; // null for an unknown slug and for a draft

// src/components/exams/exam-item.tsx
export function ExamItem(props: { item: ExamListItem }): React.JSX.Element;
// A ring value of null goes to Rings as 0 (only the track). The label of the rings gives the status and the values (STYLE 12.8).
```

- [ ] **Step 1: Implement the data functions**

- The two functions read only the small columns of the current version. They do not select `document` (spec 7.6). `language` comes from the column `exam_version.language`.
- `listExamsForStudent`: `open` has the `published` exams, the exam that was published last first (`published_at desc`). In this part, `closed` is an empty list, each `status` is `"not_started"`, and each ring value is `null`. Part 3 adds the attempts.
- `getExamPage`: in this part, `attemptsUsed` is `0`.

- [ ] **Step 2: Put the navigation below a `<Suspense>` boundary**

In `src/app/(app)/layout.tsx`, put `<Sidebar />` and `<TabBar />` in `<Suspense>` (spec 7.5: they use `usePathname`, and this task adds the first route with a parameter). The fallback of each boundary is the same navigation with no selected item, thus the layout does not move. The layout reads no session.

- [ ] **Step 3: Build the exam list** (spec 13.1, STYLE 13.1)

- `ExamItem` renders one exam as a link to `/exams/<slug>`: a row in a grouped list in the compact mode, and a card in the medium and wide modes. It shows the title (with the `lang` attribute of the exam), the status, `examMeta`, and the `Rings`.
- The status word and the chip follow the tables of STYLE 13.1 and spec 13.1. The status "Time ended" uses the neutral chip. This part shows only "Not started".
- The list is below `<Suspense>` with a skeleton, and starts with `requirePageUser()`.
- If `closed` has items, a section with the title "Closed" shows them below the list.
- If the two lists are empty: the empty state with the title "No exams yet" and the text "Your exams show here."

- [ ] **Step 4: Build the exam page** (spec 13.2)

- `params` is a promise. Read it below `<Suspense>` with a `Skeleton` as its fallback. The content starts with `requirePageUser()`. If `getExamPage` returns null, call `notFound()`.
- Content, from top to bottom: the eyebrow "Exam", the title (with the `lang` attribute of the exam), the description with `<Markdown source lang={language} />`, and one card with the facts.
- Facts: the number of questions ("30 questions"), the time limit (`formatMinutes`, or "No time limit"), "Pass mark 60%", and the attempts: "1 of 3 attempts" with a limit, "2 attempts" with no limit ("1 attempt" for one).
- An `archived` exam shows a `Banner` with the tone `info` and the title "This exam is closed".
- This part has no start button, no list of attempts, and no leaderboard link. Part 3 and part 4 add them.

- [ ] **Step 5: Run the checks, then check in the browser**

Run: `pnpm test && pnpm lint && pnpm build`
Expected: the build completes. `/exams/[slug]` is a route with a static shell.

Create an exam with this description through the MCP endpoint (use `curl` with a `tools/call` request for `create_exam`, or an MCP client):

```
Read <script>alert(1)</script> and [bad](javascript:alert(1)) and ![x](http://example.com/a.png) and [good](https://example.com).
```

Expected on `/exams/<slug>`: the text `<script>alert(1)</script>` shows as text. "bad" is not a link. The image does not load and its text alternative shows. "good" is a link that opens in a new tab. No script runs.

- [ ] **Step 6: Commit**

```bash
git add -A -- ':!IDEAS.md'
git commit -m "feat: add the exam list and the exam page"
```

---

### Task 7: Check by hand

This task has no code. It is the check of spec 21.3 for part 2. Use an MCP client, or `curl` with `tools/call` requests.

- [ ] **Step 1:** Call `get_exam_schema`. Expected: a JSON Schema, the rules, and the example of spec 8.1.
- [ ] **Step 2:** Call `create_exam` with the example. Expected: version 1, the status `published`, and a URL. The exam shows on `/exams` for a signed-in student, and its page opens.
- [ ] **Step 3:** Call `create_exam` with a document that has three errors (an empty title, the field `timeLimit`, and two correct options in a `single_choice` question) and a new slug. Expected: one result with `isError` and three lines. `list_exams` does not show the slug.
- [ ] **Step 4:** Call `create_exam` with the example again. Expected: an error that names `replace_exam`.
- [ ] **Step 5:** Call `get_exam`, and send its document to `replace_exam` with the keys of the root object in the opposite order. Expected: no new version (Review Focus 3). Change the title and call `replace_exam` again. Expected: version 2, and `/exams` shows the new title.
- [ ] **Step 6:** Call `create_exam` with a new slug and `status: "draft"`. Expected: `/exams` does not show it, and `/exams/<slug>` is "Not found". Call `set_exam_status` with `archived`. Expected: an error with the permitted changes. Call it with `published`. Expected: the exam shows.
- [ ] **Step 7:** Call `set_exam_status` with `archived` for the first exam. Expected: `/exams` does not show it. Its URL shows "This exam is closed".
- [ ] **Step 8:** Call `delete_exam` for the draft exam of Step 6. Expected: the numbers of deleted rows, and `list_exams` does not show it.
- [ ] **Step 9:** In the HTML of `/exams` and of `/exams/<slug>`, search for `"correct"` and for the explanation text of the example. Expected: no result.
- [ ] **Step 10:** If a step fails, correct the code, run `pnpm test && pnpm lint && pnpm build`, and commit the correction.
