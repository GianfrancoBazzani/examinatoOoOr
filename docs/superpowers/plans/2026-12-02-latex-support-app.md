# Math Notation (LaTeX) in the App Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** An exam document can contain `$…$` and `$$…$$` formulas. The app renders them, and the server refuses a document with a formula that it cannot render correctly.

**Architecture:** One new module of pure functions (`src/lib/exam/math.ts`) holds the parser plugins for math, the KaTeX settings, and the rules of the validation. `parseExamDocument` calls the rules for each Markdown field. The `Markdown` component uses the same plugins and `rehype-katex`, thus the validation and the render read a source in the same way. The browser gets the style sheet and the fonts of KaTeX, and no JavaScript.

**Tech Stack:** Next.js 16.4.6, React 19.3, `react-markdown` 10.1.0, `remark-gfm` 4.0.1, `remark-math` 6.0.0, `rehype-katex` 7.0.1, `katex` 0.16.47, `unified` 11.0.5, `remark-parse` 11.0.0, Tailwind CSS 4.3.3, Vitest 5.1.2.

**Spec:** `docs/superpowers/specs/2026-12-02-latex-support-design.md`. "Design 7.2" means section 7.2 of that file. "STYLE 13.12" means section 13.12 of `STYLE.md`.

**Fixture:** `docs/superpowers/plans/2026-12-02-latex-support-fixture.json` is an exam document with 10 questions for the checks by hand. The rules of design 7.2 accept each of its fields (verified with a prototype on 2026-12-02).

**Related plan:** `docs/superpowers/plans/2026-12-02-latex-skill-pull-request.md` starts after Task 6 of this plan.

## Global Constraints

- Do the work on a branch named `feat/latex-support`, in a work tree of git made from `main` (`superpowers:using-git-worktrees`).
- The work tree of the owner has changes that are not part of this work: `STYLE.md`, `src/components/ui/sheet.tsx`, and deleted files in `docs/superpowers/`. Do not stage them, do not restore them, and do not change them.
- The design, the two plans, and the fixture are files with no commit in the work tree of the owner. Move them (do not copy them) to the same paths in the new work tree. Make them the first commit of the branch.
- `.env.local` is not in git. Copy it from the work tree of the owner to the new work tree. Do not print its values.
- Each write to a database in this plan goes to the local database. All environments of the owner use one Supabase database, thus a write with the Supabase addresses changes the data of the students. Before each step that writes (Task 3, Step 7, and Task 5, Steps 2 to 5), run the database check of Task 3, Step 6. If the check does not print `local database`, stop.
- Use `pnpm` only. Add packages with `pnpm add -E` and these exact versions: `katex@0.16.47`, `rehype-katex@7.0.1`, `remark-math@6.0.0`, `remark-parse@11.0.0`, `unified@11.0.5`.
- The app has one version of `katex`. `rehype-katex` 7.0.1 needs `katex` `^0.16.0`. Do not install `katex` 0.17 or later.
- Before you write Next.js code, read the relevant guide in `node_modules/next/dist/docs/` (rule of `AGENTS.md`). For Task 3, read `01-app/01-getting-started/11-css.md`: "External stylesheets" and "Ordering and Merging".
- Change `STYLE.md` first, then the code. `src/app/globals.css` is equal to the CSS block of STYLE 15.1. The test `tests/style-sync.test.ts` makes sure.
- No `dangerouslySetInnerHTML`. No `rehype-raw`.
- Give KaTeX no `macros` object. `trust` is never `true`.
- Do not put the style sheet of KaTeX in a cascade layer (design 8.3).
- KaTeX writes the line "No character metrics" to the console for a character such as `€`. The line is not an error, and this plan does not stop it (design 3.2, call 17).
- Write the documents and the code comments in Simplified Technical English, as the files that exist.
- **Tests are minimal.** This plan adds one test file: `src/lib/exam/math.test.ts`. No test needs a browser, a database, or the network. Each other behavior has a check by hand.
- Checks before each commit: `pnpm test && pnpm lint && pnpm build`.
- This plan has no migration of the database.
- Task 6 has the steps that need an order of the owner (design 13.1). Stop and ask before each one.

## Review Focus

1. A prompt or an option that starts with spaces and then has a bad formula: the server refuses it. The schema removes those spaces before it stores the text, thus the rules must read the stored value. Test in Task 2.
2. A document with Windows line ends (`\r\n`) and a `$$` block of form 2: the server accepts it. Test in Task 1.
3. A display formula that is wider than the screen of a phone, in a prompt and in an option: the formula scrolls in its block, the page does not scroll to the side, and the option stays selectable. Check by hand in Task 3.
4. The runner is a Client Component that gets the rendered questions as props: the console has no hydration error, and a formula stays correct after a change of question and after a reload. Check by hand in Task 3.
5. A stored version that breaks a rule: each page renders, and the bad part shows in the danger color. No page fails. Check by hand in Task 5.
6. A review row whose prompt starts with a display formula, or whose formula goes past the limit of 80 characters: the row shows the text of the fixture table of Task 4. Check by hand in Task 4.

---

### Task 1: The math module

**Files:**
- Create: `src/lib/exam/math.ts`
- Test: `src/lib/exam/math.test.ts`
- Modify: `package.json`, `pnpm-lock.yaml`

**Interfaces:**
- Consumes: `unified`, `remark-parse`, `remark-gfm`, `remark-math`, `katex`.
- Produces:

```ts
// src/lib/exam/math.ts (pure functions, no "server-only")
import type { KatexOptions } from "katex";
import type { PluggableList } from "unified";

/** A node of the Markdown tree, with only the fields that this code reads. */
export type MarkdownNode = {
  type: string;
  value?: string;
  lang?: string | null;
  meta?: string | null;
  alt?: string | null;
  children?: MarkdownNode[];
  position?: { start: { offset?: number }; end: { offset?: number } };
};

/** The parser plugins for math, in order. Use them after remark-gfm.
 *  1. remark-math.
 *  2. A plugin that marks an `inlineMath` node as a display formula if its source starts with `$$`:
 *     it sets `data.hProperties.className` to ["language-math", "math-display"].
 *  3. A plugin that changes the `lang` of a `code` node from "math" (each letter case) to "text". */
export const MATH_REMARK_PLUGINS: PluggableList;

/** The KaTeX settings of the render (design 7.3 and 8.1). */
export const KATEX_RENDER_SETTINGS: KatexOptions;
// { strict: "ignore", maxSize: 50, throwOnError: false, trust: false, errorColor: "var(--danger)" }

/** The tree of a source: remark-parse, remark-gfm, remark-math. It runs no plugin that changes the tree. */
export function parseMarkdown(source: string): MarkdownNode;

/** True for a `math` node, and for an `inlineMath` node whose source starts with `$$`. */
export function isDisplayFormula(node: MarkdownNode, source: string): boolean;

export type MathRule =
  | "control-character" | "tab-in-formula" | "line-break" | "block-opening-text"
  | "block-not-closed" | "empty" | "space-next-to-dollar" | "digit-after-dollar"
  | "percent" | "double-backslash-letter" | "bar-in-table" | "katex"
  | "command-not-permitted" | "dollar-in-text" | "bracket-delimiter" | "math-code-block";

export type MathIssue = { rule: MathRule; message: string };

/** The math errors of one Markdown field, in the order of the source (design 7.2). */
export function mathIssues(source: string): MathIssue[];
```

- [ ] **Step 1: Add the packages**

Run: `pnpm add -E katex@0.16.47 rehype-katex@7.0.1 remark-math@6.0.0 remark-parse@11.0.0 unified@11.0.5`
Then run: `pnpm why katex`
Expected: one version of `katex`, 0.16.47.
If the command shows two versions, run `pnpm dedupe` and run `pnpm why katex` again. If two versions stay, stop and report.

- [ ] **Step 2: Write the failing test**

Create `src/lib/exam/math.test.ts`:

```ts
import { expect, test } from "vitest";
import { mathIssues } from "@/lib/exam/math";

const BACKSPACE = String.fromCharCode(8);
const TAB = String.fromCharCode(9);
const FORM_FEED = String.fromCharCode(12);
const RETURN = String.fromCharCode(13);
const FENCE = "`".repeat(3);

function rulesOf(source: string): string[] {
  return mathIssues(source).map((issue) => issue.rule);
}

test.each([
  ["an inline formula", "The value is $x^2 + \\frac{1}{2}$ here."],
  ["a display formula on one line", "$$E = mc^2$$"],
  ["a display formula in a line of text", "Thus $$E = mc^2$$ holds."],
  ["a display block", "Thus:\n\n$$\n\\begin{aligned}\na &= b \\\\\nc &= d\n\\end{aligned}\n$$\n\nEnd."],
  [
    "a display block with Windows line ends",
    "Thus:\r\n\r\n$$\r\n\\begin{aligned}\r\na &= b \\\\\r\nc &= d\r\n\\end{aligned}\r\n$$\r\n\r\nEnd.",
  ],
  ["a display block in a list item", "- item\n\n  $$\n  x = 1\n  $$"],
  ["money with a backslash", "It costs \\$5 and \\$10."],
  ["a dollar sign in code", "`=$G29*AA$25` and\n\n" + FENCE + "\n$5 and $10\n" + FENCE],
  ["Spanish text in a formula", "$100\\text{ €}$ y $\\text{año}$ y $3{,}74 \\%$"],
  ["LaTeX characters that Markdown also uses", "$a\\,b_1 * c_2$ and $\\{1,2\\}$ and $a \\\\ b$"],
  ["a line break of LaTeX before a command", "$$\na \\\\\\alpha\n$$"],
  ["text with no formula", "Which organelle makes most of the ATP? 50% of *cells* [1] (a)."],
])("it accepts %s", (_name, source) => {
  expect(rulesOf(source)).toEqual([]);
});

test.each([
  ["two money signs", "It costs $5 and $10.", ["space-next-to-dollar"]],
  ["two money signs with no space", "$5/$10", ["digit-after-dollar"]],
  ["one dollar sign", "It costs $5.", ["dollar-in-text"]],
  ["a percent sign in a formula", "$r = 5%$", ["percent"]],
  ["a form feed (JSON \\frac)", "$" + FORM_FEED + "rac{1}{2}$", ["control-character"]],
  ["a backspace (JSON \\beta)", "$" + BACKSPACE + "eta$", ["control-character"]],
  ["a tab (JSON \\theta)", "$" + TAB + "heta$", ["tab-in-formula"]],
  ["a carriage return (JSON \\rho)", "$" + RETURN + "ho$", ["tab-in-formula"]],
  ["a line break in an inline formula (JSON \\nu)", "$\nu$", ["line-break"]],
  ["a Windows line end in an inline formula", "$a\r\nb$", ["line-break"]],
  ["a line break in a one-line display formula", "Thus: $$a = b\nc = d$$ end", ["line-break"]],
  ["the notes form of a display block", "$$\\begin{aligned}\na &= b\n\\end{aligned}$$", ["block-opening-text"]],
  ["a formula on the line of the first $$", "$$a = b\n$$", ["block-opening-text"]],
  ["a block with $$ at the end of the last line", "$$\na = b$$", ["block-not-closed"]],
  ["a block with no last $$", "Text\n\n$$\na = b\n\nMore text", ["block-not-closed"]],
  ["an empty formula", "$ $", ["empty"]],
  ["too many backslashes", "$\\\\frac{1}{2}$", ["double-backslash-letter"]],
  ["a bar with a backslash in a table", "| a |\n|---|\n| $P(A \\| B)$ |", ["bar-in-table"]],
  ["a bar in a table", "| a |\n|---|\n| $|x|$ |", ["dollar-in-text"]],
  ["an unknown command", "$\\mathds{1}_A$", ["katex"]],
  ["a missing brace", "$\\frac{1}{2$", ["katex"]],
  ["an environment that needs a display formula", "$\\begin{align}a&=b\\end{align}$", ["katex"]],
  ["a link command", "$\\href{https://a.b}{x}$", ["command-not-permitted"]],
  ["an HTML command", "$\\htmlClass{a}{x}$", ["command-not-permitted"]],
  ["bracket delimiters", "\\(x^2\\) and more", ["bracket-delimiter"]],
  ["a code block with the language math", "~~~Math\nx^2\n~~~", ["math-code-block"]],
])("it refuses %s", (_name, source, rules) => {
  expect(rulesOf(source)).toEqual(rules);
});

test("a message shows the formula and tells the correction", () => {
  const [issue] = mathIssues("It costs $5 and $10.");
  expect(issue.message).toContain('"$5 and $"');
  expect(issue.message).toContain("\\$");
});

test("a message shows a maximum of 60 characters of the formula", () => {
  const [issue] = mathIssues(`$\\mathds{1} + ${"x + ".repeat(40)}y$`);
  expect(issue.message).toContain(`"${`$\\mathds{1} + ${"x + ".repeat(40)}`.slice(0, 60)}…"`);
});
```

- [ ] **Step 3: Run the test to make sure that it fails**

Run: `pnpm vitest run src/lib/exam/math.test.ts`
Expected: FAIL. The module `@/lib/exam/math` does not exist.

- [ ] **Step 4: Write `src/lib/exam/math.ts`**

Write the module with the interfaces above. These points are not free:

- `mathIssues` reads the tree of `parseMarkdown`. The source of a node is `source.slice(start.offset, end.offset)`.
- If the source has a control character, `mathIssues` returns only the `control-character` issue. The control characters are U+0000 to U+0008, U+000B, U+000C, U+000E to U+001F, and U+007F.
- A field gives a maximum of one issue for each of the rules `dollar-in-text`, `bracket-delimiter`, and `math-code-block`.
- A formula gives a maximum of one issue: the first rule of this table that it breaks.

| Order | Rule | The formula breaks the rule if |
| --- | --- | --- |
| 1 | `tab-in-formula` | Its `value` has a tab, or a carriage return that is not part of a Windows line end. Make each `\r\n` of the `value` one `\n` before you examine it: a `$$` block of a document with Windows line ends keeps `\r\n` in its `value` |
| 2 | `line-break` | It is an `inlineMath` node and its source has a line break (`\n` or `\r`) |
| 3 | `block-opening-text` | It is a `math` node and its `meta` is not empty |
| 4 | `block-not-closed` | It is a `math` node and its source does not end with a line break, optional spaces, tabs, or `>` characters, two or more `$`, and optional spaces or tabs. Accept `\r\n` as a line break |
| 5 | `empty` | Its `value` has only white space |
| 6 | `space-next-to-dollar` | It is not a display formula, and its source has white space after its first `$` or before its last `$` |
| 7 | `digit-after-dollar` | It is not a display formula, and the character of the source directly after the node is a digit |
| 8 | `percent` | Its `value` has a `%` that does not come after an odd number of backslashes |
| 9 | `double-backslash-letter` | Its `value` has an even number of backslashes, two or more, directly before a letter. Three backslashes before a letter are correct |
| 10 | `bar-in-table` | A `tableCell` node is above it in the tree, and its `value` has a backslash and then a bar |
| 11 | `katex` | `katex.renderToString` throws, with `displayMode` from `isDisplayFormula`, `throwOnError: true`, `strict: "ignore"`, `maxSize: 50`, and the `trust` function of rule 12 |
| 12 | `command-not-permitted` | The `trust` function was called. The function records `context.command` and returns `false` |

| Rule for other nodes | The node breaks the rule if |
| --- | --- |
| `dollar-in-text` | It is a `text` node, and its source has a `$` that does not come after an odd number of backslashes |
| `bracket-delimiter` | It is a `text` node, and its source has a backslash that Markdown reads as an escape, directly before `(` or `[` |
| `math-code-block` | It is a `code` node, and its `lang` in lowercase is `math` |

The messages are exact. `{src}` is the first 60 code points of the source of the node, with each run of white space as one space, and then `…` if the source is longer. `{code}` is the code of the control character with four hexadecimal digits. `{reason}` is the message of KaTeX without its start `KaTeX parse error: ` and without the characters U+0332. `{commands}` is the list of the recorded commands with commas. The block shows the text that the agent reads: in a TypeScript string, write each backslash two times.

```text
control-character:       the text has a control character (U+{code}). JSON changed a LaTeX command to that character. In JSON, write each backslash two times: "\\frac", "\\beta".
tab-in-formula:          the formula "{src}" has a tab or a carriage return. JSON changed a LaTeX command, for example "\theta" or "\rho". In JSON, write each backslash two times: "\\theta", "\\rho".
line-break:              the formula "{src}" has a line break. Write an inline formula and a one-line $$…$$ formula on one line. For a formula of more than one line, put $$ alone on the line before and on the line after. If the line break comes from a command such as "\nu", write each backslash two times in JSON: "\\nu".
block-opening-text:      the line of the first $$ has more text: "{src}". Put $$ alone on its line, the formula on the next lines, and $$ alone on the last line. Or write the full formula on one line: $$…$$.
block-not-closed:        the $$ block "{src}" has no last line with only $$. Put the last $$ alone on its line.
empty:                   the formula "{src}" is empty. Remove the $ signs. For a dollar sign, write \$ (in JSON: "\\$").
space-next-to-dollar:    the formula "{src}" has a space next to a $. If the $ is money, write \$ (in JSON: "\\$"). If it is a formula, remove the space.
digit-after-dollar:      a digit comes directly after the formula "{src}". If the $ is money, write \$ (in JSON: "\\$"). If it is a formula, put a space after it.
percent:                 the formula "{src}" has a % with no backslash. In LaTeX, % starts a comment, and the text after it does not show. Write \% (in JSON: "\\%").
double-backslash-letter: the formula "{src}" has \\ directly before a letter. For a command, write one backslash in the text (two in JSON: "\\frac"). For a line break of the formula, put a space after \\.
bar-in-table:            the formula "{src}" is in a table and has \|. In a table, write \mid, \vert, or \Vert.
katex:                   KaTeX cannot read the formula "{src}": {reason}. Correct the formula. The supported commands are at https://katex.org/docs/supported.
command-not-permitted:   the formula "{src}" uses {commands}, which is not permitted. Remove the command.
dollar-in-text:          the text "{src}" has a $ that is not a part of a formula. For a dollar sign, write \$ (in JSON: "\\$"). In a table, a formula cannot contain |: write \vert or \mid.
bracket-delimiter:       the text "{src}" has \( or \[. The delimiters of a formula are $…$ and $$…$$. For a normal bracket, remove the backslash.
math-code-block:         a code block has the language "math". For a formula, use a $$ block: $$ alone on a line, the formula, $$ alone on a line. For code, use a different language.
```

- [ ] **Step 5: Run the test to make sure that it passes**

Run: `pnpm vitest run src/lib/exam/math.test.ts`
Expected: PASS, 40 tests. KaTeX writes "No character metrics for '€'" to the console: that line is not an error.

- [ ] **Step 6: Commit**

Run: `pnpm test && pnpm lint && pnpm build`
Expected: all pass.

```bash
git add package.json pnpm-lock.yaml src/lib/exam/math.ts src/lib/exam/math.test.ts
git commit -m "feat: add the rules for math notation in an exam document"
```

---

### Task 2: The server refuses a document with a bad formula

**Files:**
- Modify: `src/lib/exam/schema.ts:78-110` (`markdownFields`, `documentRuleIssues`) and `:196-213` (`EXAM_RULES_TEXT`)
- Modify: `src/lib/exam/example.ts`
- Modify: `src/lib/mcp/exam-tools.ts:12` and `:82`
- Test: `src/lib/exam/math.test.ts` (add tests)

**Interfaces:**
- Consumes: `mathIssues(source: string): MathIssue[]` of Task 1.
- Produces:

```ts
// src/lib/exam/example.ts
/** The example that get_exam_schema gives: EXAMPLE_EXAM and one question with formulas. Frozen. */
export const SCHEMA_EXAMPLE_EXAM: unknown;
```

`EXAMPLE_EXAM` does not change. The tests of the score, the public form, and the copy text use it.

- [ ] **Step 1: Write the failing tests**

Add to `src/lib/exam/math.test.ts`:

```ts
import { EXAMPLE_EXAM, SCHEMA_EXAMPLE_EXAM } from "@/lib/exam/example";
import { EXAM_RULES_TEXT, parseExamDocument } from "@/lib/exam/schema";

type Mutable = Record<string, any>; // eslint-disable-line @typescript-eslint/no-explicit-any

function errorsWith(change: (document: Mutable) => void) {
  const document = structuredClone(EXAMPLE_EXAM) as Mutable;
  change(document);
  const result = parseExamDocument(document);
  return result.ok ? [] : result.errors;
}

test("a bad formula gives an error with the path of its field", () => {
  const errors = errorsWith((document) => {
    document.description = "It costs $5.";
    document.questions[1].options[2].text = "$\\mathds{1}$";
    document.questions[0].explanation = "$r = 5%$";
  });
  expect(errors.map((error) => error.path)).toEqual([
    "description",
    "questions[0].explanation",
    "questions[1].options[2].text",
  ]);
  expect(errors[2].message).toContain("KaTeX cannot read the formula");
});

test("the rules read the value that the server stores", () => {
  const errors = errorsWith((document) => {
    document.questions[0].prompt = "    $\\mathds{1}$";
    document.questions[0].options[0].text = "\t$\\mathds{1}$";
  });
  expect(errors.map((error) => error.path)).toEqual(["questions[0].prompt", "questions[0].options[0].text"]);
});

test("the example of get_exam_schema is a correct document with formulas", () => {
  const result = parseExamDocument(SCHEMA_EXAMPLE_EXAM);
  if (!result.ok) throw new Error(JSON.stringify(result.errors));
  expect(result.document.questions).toHaveLength(3);
  expect(result.document.questions[2].explanation).toContain("\\times");
});

test("the rules text tells the format of a formula", () => {
  expect(EXAM_RULES_TEXT).toContain('"$\\\\frac{1}{2}$"');
  expect(EXAM_RULES_TEXT).not.toContain("Math notation: not supported");
});
```

- [ ] **Step 2: Run the tests to make sure that they fail**

Run: `pnpm vitest run src/lib/exam/math.test.ts`
Expected: FAIL. `SCHEMA_EXAMPLE_EXAM` does not exist.

- [ ] **Step 3: Call the rules in the second pass of `parseExamDocument`**

In `src/lib/exam/schema.ts`:

- `markdownFields` also tells if the schema trims the field: true for `prompt` and for the `text` of an option, false for `description` and `explanation`.
- In `documentRuleIssues`, for each Markdown field with a string value: call `mathIssues` with the value, trimmed if the schema trims the field. Push `{ path, message }` for each issue.
- The image rule that exists stays as it is.

- [ ] **Step 4: Add `SCHEMA_EXAMPLE_EXAM` and give it to the tool**

In `src/lib/exam/example.ts`, export `SCHEMA_EXAMPLE_EXAM`: the fields of `EXAMPLE_EXAM`, its two questions, and this third question. Freeze it at each level.

```ts
{
  id: "allele-frequency",
  type: "single_choice",
  prompt:
    "A population is in Hardy-Weinberg equilibrium:\n\n$$\np^2 + 2pq + q^2 = 1\n$$\n\nThe frequency of the allele $a$ is $q = 0.3$. What is the frequency of the genotype $Aa$?",
  options: [
    { id: "a", text: "$2pq = 0.42$", correct: true },
    { id: "b", text: "$q^2 = 0.09$" },
    { id: "c", text: "$p^2 = 0.49$" },
  ],
  points: 1,
  explanation: "$p = 1 - q = 0.7$, thus $2pq = 2 \\times 0.7 \\times 0.3 = 0.42$.",
}
```

In `src/lib/mcp/exam-tools.ts`, `get_exam_schema` returns `SCHEMA_EXAMPLE_EXAM` as its `example`.

- [ ] **Step 5: Change `EXAM_RULES_TEXT`**

Replace the line `- Math notation: not supported.` with this block. The block shows the text that the agent reads. `EXAM_RULES_TEXT` is a template literal: write each backslash two times, and do not write `${`.

```text
Math in a document: "description", "prompt", "text", and "explanation" can contain LaTeX formulas. KaTeX 0.16 renders them. "title" is plain text: write no formula there.
- Inline formula: $…$ on one line, with no space next to each $. Example: The rate is $r = 5\%$.
- Display formula, form 1: $$…$$ on one line. Example: $$E = mc^2$$
- Display formula, form 2: a line with only $$, then the lines of the formula, then a line with only $$. Use it for a formula of more than one line. All other forms are errors, for example "$$\begin{aligned}" with the formula on the next lines.
- JSON: write each backslash of LaTeX two times. "$\\frac{1}{2}$" is correct. With one backslash, JSON changes "\frac", "\beta", "\theta", "\rho", and "\nu" to control characters.
- Dollar sign: each $ is a delimiter. Write a dollar sign as \$ (in JSON: "\\$"). In inline code and in a code block, $ is text. A formula cannot contain \$: put the currency out of the formula, or write \text{USD}.
- Percent: in a formula, write \% (in JSON: "\\%"). A % with no backslash starts a comment.
- After \\ (the line break of LaTeX), put a space or a line break, not a letter.
- In a table, a formula cannot contain | or \|. Write \mid, \vert, or \Vert.
- Not supported: \( … \) and \[ … \] as delimiters, a code block with the language "math", the commands that KaTeX does not know (https://katex.org/docs/supported), and the commands \href, \url, \includegraphics, \htmlClass, \htmlId, \htmlStyle, and \htmlData.
- The server refuses a document with a formula that it cannot render. The error gives the path and the correction.
- The server cannot find a command that starts with \n (for example \neq or \nu) that JSON changed to a line break in a display formula of form 2. Make sure that each backslash is written two times.
- The third question of the example has formulas.
```

Change the description of the tool `get_exam_schema` in `exam-tools.ts`: "the rules of the document and of its Markdown" becomes "the rules of the document, of its Markdown, and of its math".

- [ ] **Step 6: Run the tests to make sure that they pass**

Run: `pnpm test`
Expected: PASS. The tests of `schema.test.ts`, `score.test.ts`, `public.test.ts`, and `markdown-text.test.ts` pass with no change.

- [ ] **Step 7: Commit**

Run: `pnpm lint && pnpm build`
Expected: all pass.

```bash
git add src/lib/exam/schema.ts src/lib/exam/example.ts src/lib/mcp/exam-tools.ts src/lib/exam/math.test.ts
git commit -m "feat: refuse an exam document with a bad formula"
```

---

### Task 3: The app renders the formulas

**Files:**
- Modify: `STYLE.md` (sections 13.12, 15.1, 15.2, 15.4)
- Modify: `src/app/globals.css`
- Modify: `src/app/layout.tsx:4`
- Modify: `src/components/markdown.tsx:67` (the `p` component) and `:164-166` (the plugins)

**Interfaces:**
- Consumes: `MATH_REMARK_PLUGINS` and `KATEX_RENDER_SETTINGS` of Task 1.
- Produces: the `Markdown` component renders formulas. Its props do not change.

- [ ] **Step 1: Read the guide of Next.js for CSS**

Read `node_modules/next/dist/docs/01-app/01-getting-started/11-css.md`: "External stylesheets" and "Ordering and Merging".

- [ ] **Step 2: Change `STYLE.md`**

In the table of section 13.12, add these rows after the row "Code block":

```markdown
| Inline formula | The output of KaTeX in the line of text. The color is the color of the text. KaTeX sets the font and the size |
| Display formula | A block in the center. The space above and below is the space between blocks. A formula that is wider than the container scrolls in its own block. A display formula in a line of text is a block between the two parts of the text, with `0.5rem` above and below |
```

In the list of section 13.12, add these items:

```markdown
- A formula uses `$…$` (inline) and `$$…$$` (display). `remark-math` and `rehype-katex` render it on the server with KaTeX. The browser gets the style sheet and the fonts of KaTeX, and no JavaScript.
- The style sheet of KaTeX has no cascade layer. Do not put it in a layer below `base`: the reset of Tailwind is in `base`, and it then removes the margins, the padding, and the borders that KaTeX uses for fractions, indexes, roots, and boxes.
- The three rules of section 15.1 for the display formula are also out of a layer, and each one has the class two times. Thus they win against the style sheet of KaTeX in each order of the files.
- A formula with an error shows its source, or the name of the unknown command, in `--danger`.
- A code block with the language `math` stays a code block.
```

At the end of the CSS block of section 15.1, add these rules. They are in no `@layer` block.

```css
/* MATH (section 13.12) -----------------------------------------------------
   These rules are out of a layer, because the style sheet of KaTeX is out of a layer.
   Each selector has the class two times, thus the rule wins against KaTeX in each order of the files.
   A formula that is wider than the container scrolls in its own block. */
.katex-display.katex-display {
  margin: 0;
  overflow-x: auto;
  overflow-y: hidden;
  padding-block: 0.25rem;
}
/* A display formula in a line of text. */
p > .katex-display.katex-display {
  margin-block: 0.5rem;
}
/* The space between blocks (space-y-3). The first rule also wins against the space class of the container. */
:not(p) > .katex-display.katex-display:not(:last-child) {
  margin-block-end: 0.75rem;
}
```

In the code of section 15.2, add the line `import "katex/dist/katex.min.css";` before the line `import "./globals.css";`.

In section 15.4, add the command of Task 1, Step 1, with one sentence: "`katex` stays at 0.16, because `rehype-katex` 7 needs it. The style sheet and the HTML must come from the same version."

- [ ] **Step 3: Make `globals.css` equal to section 15.1**

Add the CSS rules of Step 2 at the end of `src/app/globals.css`.

Run: `pnpm vitest run tests/style-sync.test.ts`
Expected: PASS.

- [ ] **Step 4: Add the style sheet of KaTeX**

In `src/app/layout.tsx`, add `import "katex/dist/katex.min.css";` on the line before `import "./globals.css";`.
No file of the app puts this style sheet in a layer.

- [ ] **Step 5: Change the `Markdown` component**

In `src/components/markdown.tsx`:

- `remarkPlugins` becomes `[remarkGfm, ...MATH_REMARK_PLUGINS, remarkHtmlBlockAsParagraph]`.
- Add `rehypePlugins={[[rehypeKatex, KATEX_RENDER_SETTINGS]]}`.
- The `p` component: if the only child of the paragraph is a `span` element with the class `katex-display`, render the children with no `<p>`. Thus a `$$…$$` formula that is alone in its paragraph is a block of the container, as a formula of form 2.
- Add the math facts to the comment at the top of the file: design 8.1 and STYLE 13.12.

- [ ] **Step 6: Start the app with the local database**

Run the database check first. It prints no value of `.env.local`.

```bash
node --env-file=.env.local -e 'const local = ["POSTGRES_URL", "POSTGRES_URL_NON_POOLING"].every((name) => ["localhost", "127.0.0.1"].includes(new URL(process.env[name]).hostname)); console.log(local ? "local database" : "STOP: .env.local does not point to the local database");'
```

Expected: `local database`.
If the command prints `STOP` or an error: stop. `vercel env pull` writes the Supabase addresses to `.env.local` (`README.md`, step 6). Do not start the app, and do not create an exam, until the owner puts the local values back.

Start the local database (`README.md`, "Local database") and run `pnpm db:migrate` if the database is new. Run `pnpm dev`. Sign up a test account at `http://localhost:3000/sign-up`.

- [ ] **Step 7: Create the fixture exam through the local MCP server**

Run these commands in the work tree. The request file is in the temporary folder of the system, not in the repository.

```bash
MCP_ADMIN_TOKEN="$(grep '^MCP_ADMIN_TOKEN=' .env.local | cut -d= -f2-)"
node -e 'const exam = require("./docs/superpowers/plans/2026-12-02-latex-support-fixture.json"); process.stdout.write(JSON.stringify({ jsonrpc: "2.0", id: 1, method: "tools/call", params: { name: "create_exam", arguments: { exam, status: "published" } } }));' > "$TMPDIR/math-fixture-request.json"
curl -s -X POST http://localhost:3000/api/mcp \
  -H 'content-type: application/json' -H 'accept: application/json, text/event-stream' \
  -H "Authorization: Bearer $MCP_ADMIN_TOKEN" \
  -d @"$TMPDIR/math-fixture-request.json"
```

Expected: the answer contains `"slug":"math-fixture"` and `"version":1`, and no `"isError":true`.

- [ ] **Step 8: Examine the pages in the browser**

Open `http://localhost:3000/exams/math-fixture`, start an attempt, answer each question, submit, and open the review of each question. Use Chrome, with the light theme and the dark theme, at a width of 390 pixels and at a desktop width.

| Check | Expected |
| --- | --- |
| The description of the exam page | The formula and "$5" show. No backslash shows |
| Each of the 10 questions in the runner and in the review | Each formula renders. No `$` shows, except in questions 3 and 9, which have a dollar sign as text |
| Question 1 (`inline`) | Each fraction has its line. In option d, the index 3 of the root is at the top left of the root sign, and it does not touch the 1 |
| Question 2 (`display-one-line`) | The formula is a block in the center, between the two parts of the sentence, with space above and below |
| Question 3 (`display-block`) | Two aligned lines. The space between the block and the paragraphs is equal to the space between two paragraphs |
| Question 5 (`wide`) at 390 pixels | The formula scrolls in its block. The page does not scroll to the side. No vertical scroll bar shows in the block |
| Question 6 (`option-display`) | Each option shows its formula. A press and the keyboard select and clear an option as before |
| Question 6, option d, at 390 pixels | The formula scrolls in the option. The page does not scroll to the side. A press on the option selects it |
| Question 7 (`table`) | The table shows four formulas |
| Dark theme | Each formula has the color of the text |
| Console of the browser, in the runner | No hydration error. After a change of question and after a reload, the formulas are equal |
| Network tool | The fonts of KaTeX (`KaTeX_*.woff2`) come from `localhost:3000` with status 200 |
| Computed style of the display block of question 3 | `margin-top` is `0px`, and `margin-bottom` is `12px` |
| Computed style of the display formula of question 2 | `margin-top` is `8px` |
| Computed style of an element with the class `vlist-t2`, in a fraction of question 1 | `margin-right` is `-2px`. This value comes from KaTeX: `0px` tells you that a rule of the app or of Tailwind wins against the style sheet of KaTeX |

If the build fails on the import of the style sheet, or the fonts do not load: stop, and find the cause (`superpowers:systematic-debugging`). Report the cause to the owner before you change the approach. Do not copy the style sheet or the fonts into the repository, and do not put the style sheet in a cascade layer.

- [ ] **Step 9: Commit**

Run: `pnpm test && pnpm lint && pnpm build`
Expected: all pass.

```bash
git add STYLE.md src/app/globals.css src/app/layout.tsx src/components/markdown.tsx
git commit -m "feat: render math notation with KaTeX on the server"
```

---

### Task 4: The review list renders the formulas of the excerpt

**Files:**
- Modify: `src/lib/exam/excerpt.ts` (new body of `promptExcerpt`)
- Modify: `src/lib/data/results.ts:35` (type of `excerpt`)
- Modify: `src/components/results/review-list.tsx:58-60`
- Modify: `src/components/markdown.tsx` (new export `InlineFormula`)

**Interfaces:**
- Consumes: `parseMarkdown`, `isDisplayFormula`, `KATEX_RENDER_SETTINGS` of Task 1.
- Produces:

```ts
// src/lib/exam/excerpt.ts
export type ExcerptPart = { kind: "text" | "math"; value: string };
/** The excerpt of a prompt for the review list (design 9.1): the parts of its first source line. */
export function promptExcerpt(prompt: string): ExcerptPart[];

// src/lib/data/results.ts
// rows: { number: number; excerpt: ExcerptPart[]; result: QuestionResult; flagged: boolean }[]

// src/components/markdown.tsx
/** One inline formula, for a line of plain text. `tex` is the content of the formula, with no `$`. */
export function InlineFormula({ tex }: { tex: string }): React.JSX.Element;
```

- [ ] **Step 1: Write the new `promptExcerpt`**

The function reads the tree of `parseMarkdown(prompt)`. The pattern code of today goes away.

1. Make the lines of the prompt, in the order of the tree. A line is a list of items: text, inline formula, or display formula.
   - A `paragraph`, a `heading`, and a `tableCell` give the items of their children. The node ends its line.
   - In those nodes: `text`, `inlineCode`, and `html` give their `value` as text. A line break in the value ends the line. An `image` gives its `alt`. A `break` node ends the line.
   - `inlineMath` gives an inline formula with its `value`, or a display formula if `isDisplayFormula` is true.
   - A `code` node, and an `html` node that is not in one of those nodes, give the lines of their `value` as text. The node ends its line, thus its last line does not join the next paragraph.
   - A `math` node gives nothing.
   - Each other node gives the lines of its children.
2. Tidy each line: join text items that touch, make each run of white space one space, and remove the white space at the two ends of the line. Remove an empty text item.
3. The source line is the first line that has an item and whose first item is not a display formula. If no line is a source, return `[]`.
4. Take the items of the source line in order, with a count of code points that starts at 0:
   - A display formula: stop, and mark the excerpt as cut.
   - An inline formula: if it is the first part, or the count plus its length is 80 or less, add it. If not, stop, and mark the excerpt as cut.
   - Text: if the count plus its length is 80 or less, add it. If not, add its first `80 - count - 1` code points, stop, and mark the excerpt as cut. If that number is 0 or less, add no text: this occurs after a first formula that is longer than the limit.
5. If the excerpt is cut: if the last part is text, remove the white space at its end and add `…` to it. If not, add a text part `…`.

- [ ] **Step 2: Add `InlineFormula` and render the parts**

- `InlineFormula` renders `tex` with KaTeX as an inline formula, with `KATEX_RENDER_SETTINGS`, and with no `<p>` and no `dangerouslySetInnerHTML`. One way: `ReactMarkdown` with the source `` `$${tex}$` ``, `remark-math`, `rehype-katex`, and a `p` component that renders only its children.
- In `results.ts`, the type of `excerpt` becomes `ExcerptPart[]`.
- In `review-list.tsx`, the excerpt span renders each part in order: a text part as text, a math part as `<InlineFormula>`. The classes of the span do not change.

- [ ] **Step 3: Examine the review list of the fixture**

Run `pnpm dev`. Open the results page of the attempt of Task 3. In this table, `{…}` is a rendered formula.

| Row | Expected excerpt |
| --- | --- |
| 1 | ¿Cuál es el valor de {1/2 + 1/3 as two fractions}? |
| 2 | La paridad put-call dice que… |
| 3 | Un bono paga un cupón de $5 cada año. Su precio es: |
| 4 | ¿Cómo se llama la función {bold 1 with index A}? |
| 5 | Esta fórmula es más ancha que la pantalla de un teléfono: |
| 6 | ¿Cuáles son fórmulas de la varianza de {X}? |
| 7 | Mira la tabla: |
| 8 | Una empresa recibe {N = 15 000 000} € y paga un tipo fijo {K = 3,74 %} cada s… |
| 9 | En Excel, la fórmula =$G29*AA$25 usa referencias absolutas. ¿Qué símbolo fija u… |
| 10 | ¿Qué es un bono? |

- Each row stays one line. At 390 pixels, the CSS cuts a long row at its end, as before.
- The fraction of row 1 is not cut at its top or its bottom.
- Open the results of an exam that has no formula (create one from `EXAMPLE_EXAM` if the database has none): each row shows the same text as before this task.

- [ ] **Step 4: Commit**

Run: `pnpm test && pnpm lint && pnpm build`
Expected: all pass.

```bash
git add src/lib/exam/excerpt.ts src/lib/data/results.ts src/components/results/review-list.tsx src/components/markdown.tsx
git commit -m "feat: render the formulas of the excerpt in the review list"
```

---

### Task 5: Final checks

**Files:**
- Modify: `STYLE.md` (section 15.5)

**Interfaces:**
- Consumes: the fixture exam of Task 3 in the local database.
- Produces: a report for the owner with the results of each step.

- [ ] **Step 1: Examine the production build**

Run: `pnpm build && pnpm start`

Do the checks of Task 3, Step 8, and Task 4, Step 3, again in Chrome and in Safari.
Expected: the same results. The console has no error of the security policy. The fonts of KaTeX come from `localhost:3000`.

Then run: `grep -rl "KaTeX parse error" .next/static`
Expected: no file. The JavaScript of KaTeX is not in the files for the browser (design 2.1, goal 3).
If the command finds a file, a Client Component imports `katex` or `src/lib/exam/math.ts`. Find the import and remove it.

- [ ] **Step 2: Send bad documents through the MCP server**

The tests of Task 1 cover each rule. This step makes sure that the errors get to the agent through the MCP server, with three of the rules.

Change the fixture in a temporary copy and send it with `create_exam` and the slug `math-fixture-bad`, as in Task 3, Step 7. Send three documents:

| Change | Expected error |
| --- | --- |
| The prompt of question 1 becomes `Cuesta $5 y $10.` | `questions[0].prompt`, "has a space next to a $" |
| In the JSON text, the first `\\frac` of the prompt of question 1 becomes `\frac` | `questions[0].prompt`, "has a control character (U+000C)" |
| The block of question 3 starts with `$$\begin{aligned}` on one line | `questions[2].prompt`, "the line of the first $$ has more text" |

Expected for each: `"isError":true`, the text "Nothing is stored", and the error of the table. Then call `list_exams`: no exam has the slug `math-fixture-bad`.

- [ ] **Step 3: Examine a stored version that breaks a rule**

This step changes the local database only. Never run it on the database of production.

```bash
psql postgres://postgres@localhost:54329/examinatooooor -c "update exam_version set document = replace(document::text, '\\\\mathbf', '\\\\mathds')::jsonb where exam_id = (select id from exam where slug = 'math-fixture');"
```

Expected: `UPDATE 1`. Then open question 4 in a new attempt, in the review, and in the review list.
Expected: each page renders. `\mathds` shows in the danger color, and the other parts of the formula render. No page fails.

- [ ] **Step 4: Measure a large exam**

Make a document with 60 questions: the 10 questions of the fixture six times, with a number at the end of each question id, and the slug `math-fixture-large`. Create it through the local MCP server. Start an attempt.

In the network tool, read the size of the document of the attempt page, compressed and not compressed. Write the two numbers in the report.
If the size that is not compressed is more than 1.5 MB, or the page is slow to show, tell the owner. Design 15 gives one solution.

In the terminal of the server, count the lines "No character metrics" that one load of the attempt page writes. Write the number in the report. This exam has 18 formulas with `€`.

- [ ] **Step 5: Record the tests in `STYLE.md` and remove the local test data**

In the table of section 15.5, add one row: the math render with KaTeX 0.16.47, the browsers of Step 1, and the date.

Delete the local fixtures (`math-fixture`, `math-fixture-large`) with the tool `delete_exam` of the local MCP server. Use the curl command of Task 3, Step 7, with `"name":"delete_exam"` and `"arguments":{"slug":"<slug>"}`. If an exam has attempts, the tool gives the number for `confirmAttemptCount`.

- [ ] **Step 6: Commit**

Run: `pnpm test && pnpm lint && pnpm build`
Expected: all pass.

```bash
git add STYLE.md
git commit -m "docs: record the checks of math notation"
```

---

### Task 6: Steps that need an order of the owner

Do not do a step of this task without an order of the owner for that step. Give the owner the report of Task 5 first.

**Files:** none.

- [ ] **Step 1: Ask for the order to merge**

Tell the owner: the branch, the commits, the results of the checks, and the numbers of Task 5, Step 4.

The branch changes `STYLE.md`. On 2026-12-02, the work tree of the owner had a change in `STYLE.md` with no commit (section 11.12). If that change is there, git refuses the merge: "Your local changes to the following files would be overwritten by merge". The two changes are in different sections, thus the merge is clean after the owner commits.

- Run `git status --short` in the work tree of the owner. If `STYLE.md` shows a change, tell the owner, and ask the owner to commit it or to decide about it.
- Do not use `git stash`, `git checkout --`, `git restore`, or `git reset` on the files of the owner.

After the order, merge `feat/latex-support` to `main` as the owner tells you.
Then run `pnpm install` in the work tree of `main`. The plan of the skill starts `pnpm dev` there, and it needs the new packages.

- [ ] **Step 2: Ask the owner to examine the stored exams of production**

A stored version with a `$` can show a formula after the deployment (design 10). The owner runs this read-only query in the SQL editor of the Supabase dashboard:

```sql
select e.slug, e.status, v.version, v.created_at
from exam_version v
join exam e on e.id = v.exam_id
where v.document::text like '%$%'
order by e.slug, v.version;
```

Expected: no rows.
If the query gives rows: stop. Show the rows to the owner. For each row, read the fields that have a `$`. Design 10 gives one solution: math only for versions made after the deployment.

- [ ] **Step 3: Ask for the order to deploy**

`vercel deploy --prod` sends the files of the work tree, not the last commit. Run `git status --short` in the work tree of `main`. Show the owner each file that has a change with no commit: those files go into the deployment.
After the order, run `vercel deploy --prod` from `main`. This change needs no migration.

- [ ] **Step 4: Examine production**

1. `get_exam_schema` on the production MCP server. Expected: the rules contain "Math in a document", and the example has three questions.
   - This repository has no configuration for that server, and the call uses the token of production. Ask the owner who makes the call.
   - The owner can make it in a session of the vault (`~/GitHub/mscquantdata`), which has the tools of the production server.
   - If the owner orders you to make it: use the curl command of `README.md`, section 11, with the data `{"jsonrpc":"2.0","id":1,"method":"tools/call","params":{"name":"get_exam_schema","arguments":{}}}`. The token is in the environment variable `EXAMINATOOOOOR_MCP_TOKEN`. Do not print it. If the variable is empty, ask the owner.
2. Ask the owner how to examine the render in production. Two ways:
   - The first real exam with formulas. The owner opens it immediately after publication.
   - The fixture with the status `published`, examined and then deleted with `delete_exam`. The students can see the exam "Math fixture" in the list for those minutes.

- [ ] **Step 5: Start the plan of the skill**

After Step 4, start `docs/superpowers/plans/2026-12-02-latex-skill-pull-request.md`.
