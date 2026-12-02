import katex, { type KatexOptions } from "katex";
import remarkGfm from "remark-gfm";
import remarkMath from "remark-math";
import remarkParse from "remark-parse";
import { unified, type PluggableList } from "unified";

// Math notation in the Markdown fields (design 6 and 7). The validation and
// the render use the same parser plugins, thus they read a source in the same
// way. The module has only pure functions and no "server-only".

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

// The source text of a node. A node with no position has no source.
function sourceOf(node: MarkdownNode, source: string): string {
  return source.slice(node.position?.start.offset ?? 0, node.position?.end.offset ?? 0);
}

// Calls visit for each node of the tree, in the order of the source.
function walk(node: MarkdownNode, visit: (node: MarkdownNode) => void): void {
  visit(node);
  for (const child of node.children ?? []) walk(child, visit);
}

/** True for a `math` node, and for an `inlineMath` node whose source starts with `$$`. */
export function isDisplayFormula(node: MarkdownNode, source: string): boolean {
  if (node.type === "math") return true;
  return node.type === "inlineMath" && sourceOf(node, source).startsWith("$$");
}

// remark-math makes a one-line $$…$$ formula an inline formula. This plugin
// gives it the class of a display formula, thus rehype-katex renders it in
// display mode (design 6.3, form 1).
function remarkDisplayFormulas() {
  return (tree: MarkdownNode, file: { value: unknown }) => {
    const source = String(file.value);
    walk(tree, (node) => {
      if (node.type !== "inlineMath" || !isDisplayFormula(node, source)) return;
      const mathNode = node as MarkdownNode & { data?: { hProperties?: Record<string, unknown> } };
      mathNode.data ??= {};
      mathNode.data.hProperties ??= {};
      mathNode.data.hProperties.className = ["language-math", "math-display"];
    });
  };
}

// rehype-katex renders a code block with the language "math" as a formula.
// That form is not permitted (design 6.3), thus this plugin makes it a code
// block of plain text.
function remarkMathCodeAsText() {
  return (tree: MarkdownNode) => {
    walk(tree, (node) => {
      if (node.type === "code" && node.lang?.toLowerCase() === "math") node.lang = "text";
    });
  };
}

/** The parser plugins for math, in order. Use them after remark-gfm.
 *  1. remark-math.
 *  2. A plugin that marks an `inlineMath` node as a display formula if its source starts with `$$`:
 *     it sets `data.hProperties.className` to ["language-math", "math-display"].
 *  3. A plugin that changes the `lang` of a `code` node from "math" (each letter case) to "text". */
export const MATH_REMARK_PLUGINS: PluggableList = [remarkMath, remarkDisplayFormulas, remarkMathCodeAsText];

/** The KaTeX settings of the render (design 7.3 and 8.1). */
export const KATEX_RENDER_SETTINGS: KatexOptions = {
  strict: "ignore",
  maxSize: 50,
  throwOnError: false,
  trust: false,
  errorColor: "var(--danger)",
};

/** The tree of a source: remark-parse, remark-gfm, remark-math. It runs no plugin that changes the tree. */
export function parseMarkdown(source: string): MarkdownNode {
  return unified().use(remarkParse).use(remarkGfm).use(remarkMath).parse(source) as MarkdownNode;
}

export type MathRule =
  | "control-character"
  | "tab-in-formula"
  | "line-break"
  | "block-opening-text"
  | "block-not-closed"
  | "empty"
  | "space-next-to-dollar"
  | "digit-after-dollar"
  | "percent"
  | "double-backslash-letter"
  | "bar-in-table"
  | "katex"
  | "command-not-permitted"
  | "dollar-in-text"
  | "bracket-delimiter"
  | "math-code-block";

export type MathIssue = { rule: MathRule; message: string };

// U+0000 to U+001F and U+007F, but not a tab, a line break, or a carriage return.
const CONTROL_CHARACTER = /[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/;
// A tab, or a carriage return with no line break after it.
const TAB_OR_RETURN = /\t|\r(?!\n)/;
// The end of a $$ block: a line break, the indent or the ">" of the
// container, two or more $, and optional spaces or tabs.
const BLOCK_END = /(?:\r\n|\n|\r)[ \t>]*\${2,}[ \t]*$/;
const SPACE_NEXT_TO_DOLLAR = /^\$\s|\s\$$/;
// The character after the backslashes is not escaped if the number of
// backslashes is even (zero included).
const PERCENT_WITHOUT_BACKSLASH = /(?<!\\)(?:\\\\)*%/;
const DOLLAR_WITHOUT_BACKSLASH = /(?<!\\)(?:\\\\)*\$/;
const DOUBLE_BACKSLASH_LETTER = /(?<!\\)(?:\\\\)+[A-Za-z]/;
const BRACKET_DELIMITER = /(?<!\\)(?:\\\\)*\\[([]/;
const MAX_SOURCE_LENGTH = 60;

// The start of the source of a node for a message: each run of white space
// becomes one space, and a maximum of 60 code points shows.
function excerpt(node: MarkdownNode, source: string): string {
  const points = Array.from(sourceOf(node, source).replace(/\s+/g, " "));
  if (points.length <= MAX_SOURCE_LENGTH) return points.join("");
  return `${points.slice(0, MAX_SOURCE_LENGTH).join("")}…`;
}

const MESSAGES = {
  controlCharacter: (code: string) =>
    String.raw`the text has a control character (U+${code}). JSON changed a LaTeX command to that character. In JSON, write each backslash two times: "\\frac", "\\beta".`,
  "tab-in-formula": (src: string) =>
    String.raw`the formula "${src}" has a tab or a carriage return. JSON changed a LaTeX command, for example "\theta" or "\rho". In JSON, write each backslash two times: "\\theta", "\\rho".`,
  "line-break": (src: string) =>
    String.raw`the formula "${src}" has a line break. Write an inline formula and a one-line $$…$$ formula on one line. For a formula of more than one line, put $$ alone on the line before and on the line after. If the line break comes from a command such as "\nu", write each backslash two times in JSON: "\\nu".`,
  "block-opening-text": (src: string) =>
    String.raw`the line of the first $$ has more text: "${src}". Put $$ alone on its line, the formula on the next lines, and $$ alone on the last line. Or write the full formula on one line: $$…$$.`,
  "block-not-closed": (src: string) =>
    String.raw`the $$ block "${src}" has no last line with only $$. Put the last $$ alone on its line.`,
  empty: (src: string) =>
    String.raw`the formula "${src}" is empty. Remove the $ signs. For a dollar sign, write \$ (in JSON: "\\$").`,
  "space-next-to-dollar": (src: string) =>
    String.raw`the formula "${src}" has a space next to a $. If the $ is money, write \$ (in JSON: "\\$"). If it is a formula, remove the space.`,
  "digit-after-dollar": (src: string) =>
    String.raw`a digit comes directly after the formula "${src}". If the $ is money, write \$ (in JSON: "\\$"). If it is a formula, put a space after it.`,
  percent: (src: string) =>
    String.raw`the formula "${src}" has a % with no backslash. In LaTeX, % starts a comment, and the text after it does not show. Write \% (in JSON: "\\%").`,
  "double-backslash-letter": (src: string) =>
    String.raw`the formula "${src}" has \\ directly before a letter. For a command, write one backslash in the text (two in JSON: "\\frac"). For a line break of the formula, put a space after \\.`,
  "bar-in-table": (src: string) =>
    String.raw`the formula "${src}" is in a table and has \|. In a table, write \mid, \vert, or \Vert.`,
  katex: (src: string, reason: string) =>
    `KaTeX cannot read the formula "${src}": ${reason}. Correct the formula. The supported commands are at https://katex.org/docs/supported.`,
  "command-not-permitted": (src: string, commands: string) =>
    `the formula "${src}" uses ${commands}, which is not permitted. Remove the command.`,
  "dollar-in-text": (src: string) =>
    String.raw`the text "${src}" has a $ that is not a part of a formula. For a dollar sign, write \$ (in JSON: "\\$"). In a table, a formula cannot contain |: write \vert or \mid.`,
  "bracket-delimiter": (src: string) =>
    String.raw`the text "${src}" has \( or \[. The delimiters of a formula are $…$ and $$…$$. For a normal bracket, remove the backslash.`,
  "math-code-block":
    'a code block has the language "math". For a formula, use a $$ block: $$ alone on a line, the formula, $$ alone on a line. For code, use a different language.',
};

// The rules of the formula that do not need KaTeX (design 7.2, rules 2 to
// 11), in order. Each gives true if the formula breaks it.
type FormulaRule = Extract<
  MathRule,
  | "tab-in-formula"
  | "line-break"
  | "block-opening-text"
  | "block-not-closed"
  | "empty"
  | "space-next-to-dollar"
  | "digit-after-dollar"
  | "percent"
  | "double-backslash-letter"
  | "bar-in-table"
>;
// "next" is the character of the source directly after the formula.
type FormulaFacts = { node: MarkdownNode; src: string; value: string; display: boolean; inTable: boolean; next: string };
const FORMULA_RULES: [FormulaRule, (facts: FormulaFacts) => boolean][] = [
  ["tab-in-formula", (f) => TAB_OR_RETURN.test(f.value)],
  ["line-break", (f) => f.node.type === "inlineMath" && /[\n\r]/.test(f.src)],
  ["block-opening-text", (f) => f.node.type === "math" && Boolean(f.node.meta)],
  ["block-not-closed", (f) => f.node.type === "math" && !BLOCK_END.test(f.src)],
  ["empty", (f) => f.value.trim() === ""],
  ["space-next-to-dollar", (f) => !f.display && SPACE_NEXT_TO_DOLLAR.test(f.src)],
  ["digit-after-dollar", (f) => !f.display && /[0-9]/.test(f.next)],
  ["percent", (f) => PERCENT_WITHOUT_BACKSLASH.test(f.value)],
  ["double-backslash-letter", (f) => DOUBLE_BACKSLASH_LETTER.test(f.value)],
  ["bar-in-table", (f) => f.inTable && f.value.includes("\\|")],
];

// The KaTeX error message with no "KaTeX parse error: " at its start, and
// with no U+0332 (the line under the bad part of the formula).
function katexReason(error: unknown): string {
  const message = error instanceof Error ? error.message : String(error);
  return message.replace(/^KaTeX parse error: /, "").replace(/\u0332/g, "");
}

// The source of the alt text of an image or an image reference: the text between "![" and its
// "]". The "alt" field of the node has no "$" of a formula, thus the rule reads the source.
function altSource(node: MarkdownNode, source: string): string {
  const src = sourceOf(node, source);
  const end = node.type === "image" ? src.lastIndexOf("](") : src.lastIndexOf("][");
  return src.slice(2, end === -1 ? src.length - 1 : end);
}

// The first rule that a formula breaks (design 7.2, rules 2 to 13), or null.
function formulaIssue(node: MarkdownNode, source: string, inTable: boolean): MathIssue | null {
  const src = sourceOf(node, source);
  const facts: FormulaFacts = {
    node,
    src,
    // A $$ block of a document with Windows line ends keeps "\r\n" in its value.
    value: (node.value ?? "").replace(/\r\n/g, "\n"),
    display: isDisplayFormula(node, source),
    inTable,
    next: source.charAt(node.position?.end.offset ?? 0),
  };
  const shown = excerpt(node, source);
  for (const [rule, breaks] of FORMULA_RULES) {
    if (breaks(facts)) return { rule, message: MESSAGES[rule](shown) };
  }

  // With strict "ignore", each command of design 6.7 calls the trust
  // function. The function records the command and refuses it.
  const commands = new Set<string>();
  try {
    katex.renderToString(facts.value, {
      ...KATEX_RENDER_SETTINGS,
      displayMode: facts.display,
      throwOnError: true,
      errorColor: undefined,
      trust: (context) => {
        commands.add(context.command);
        return false;
      },
    });
  } catch (error) {
    return { rule: "katex", message: MESSAGES.katex(shown, katexReason(error)) };
  }
  if (commands.size > 0) {
    return { rule: "command-not-permitted", message: MESSAGES["command-not-permitted"](shown, [...commands].join(", ")) };
  }
  return null;
}

/** The math errors of one Markdown field, in the order of the source (design 7.2). */
export function mathIssues(source: string): MathIssue[] {
  // A control character comes from JSON, and the tree of the field is then
  // not useful. Thus this is the only error.
  const control = CONTROL_CHARACTER.exec(source);
  if (control) {
    const code = control[0].charCodeAt(0).toString(16).toUpperCase().padStart(4, "0");
    return [{ rule: "control-character", message: MESSAGES.controlCharacter(code) }];
  }

  const issues: MathIssue[] = [];
  // These rules give a maximum of one error for each field.
  const fieldRules = new Set<MathRule>();
  function addFieldIssue(rule: MathRule, message: string) {
    if (fieldRules.has(rule)) return;
    fieldRules.add(rule);
    issues.push({ rule, message });
  }

  function visit(node: MarkdownNode, inTable: boolean) {
    if (node.type === "math" || node.type === "inlineMath") {
      const issue = formulaIssue(node, source, inTable);
      if (issue) issues.push(issue);
    } else if (node.type === "text" || ((node.type === "image" || node.type === "imageReference") && node.alt)) {
      const src = node.type === "text" ? sourceOf(node, source) : altSource(node, source);
      if (DOLLAR_WITHOUT_BACKSLASH.test(src)) {
        addFieldIssue("dollar-in-text", MESSAGES["dollar-in-text"](excerpt(node, source)));
      }
      if (node.type === "text" && BRACKET_DELIMITER.test(src)) {
        addFieldIssue("bracket-delimiter", MESSAGES["bracket-delimiter"](excerpt(node, source)));
      }
    } else if (node.type === "code" && node.lang?.toLowerCase() === "math") {
      addFieldIssue("math-code-block", MESSAGES["math-code-block"]);
    }
    for (const child of node.children ?? []) visit(child, inTable || node.type === "tableCell");
  }
  visit(parseMarkdown(source), false);
  return issues;
}
