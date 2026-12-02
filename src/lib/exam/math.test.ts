import { expect, test } from "vitest";
import { EXAMPLE_EXAM, SCHEMA_EXAMPLE_EXAM } from "@/lib/exam/example";
import { promptExcerpt } from "@/lib/exam/excerpt";
import { mathIssues } from "@/lib/exam/math";
import { EXAM_RULES_TEXT, parseExamDocument } from "@/lib/exam/schema";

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
  ["money with a backslash in an image alt", "![cost \\$5](https://a.b/c.png)"],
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
  ["a dollar sign in an image alt", "![cost $5](https://a.b/c.png)", ["dollar-in-text"]],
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
  expect(EXAM_RULES_TEXT).toContain("Markdown does not change a backslash");
  expect(EXAM_RULES_TEXT).not.toContain("Math notation: not supported");
});

// The excerpt of the review list (design 9.1). "{…}" is a math part.
test.each([
  ["an inline formula", "What is $\\frac{1}{2}$?", "What is {\\frac{1}{2}}?"],
  ["a display formula after text", "Thus $$E = mc^2$$ holds.", "Thus…"],
  ["a display block first", "$$\nx = 1\n$$\n\nWhat is **x**?", "What is x?"],
  ["a formula past the limit", `${"a".repeat(75)} $x + y + z$`, `${"a".repeat(75)}…`],
  ["a first formula longer than the limit", `$${"x".repeat(85)}$ text`, `{${"x".repeat(85)}}…`],
  ["text past the limit", "word ".repeat(20), `${"word ".repeat(16).trimEnd()}…`],
])("the excerpt of %s", (_name, prompt, expected) => {
  const shown = promptExcerpt(prompt)
    .map((part) => (part.kind === "math" ? `{${part.value}}` : part.value))
    .join("");
  expect(shown).toBe(expected);
});
