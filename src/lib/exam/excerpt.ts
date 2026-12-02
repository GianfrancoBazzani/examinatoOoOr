import { isDisplayFormula, parseMarkdown, type MarkdownNode } from "@/lib/exam/math";

// The excerpt of a prompt in the review list of the results page (spec 15.2,
// design 9.1): the plain text and the inline formulas of the first source line,
// not the Markdown source. The code reads the tree of the parser.

const EXCERPT_LENGTH = 80;

/** A part of an excerpt: plain text, or the content of an inline formula with no `$`. */
export type ExcerptPart = { kind: "text" | "math"; value: string };

// An item of a line. A display formula is never a part of the excerpt, but it
// stops the excerpt.
type Item = { kind: "text" | "math" | "display"; value: string };

// The nodes that hold one line of text. Each ends its line.
const LINE_NODES = new Set(["paragraph", "heading", "tableCell"]);

const LINE_END = /\r\n|\r|\n/;

// The lines of a prompt, in the order of the tree.
function linesOf(prompt: string): Item[][] {
  const lines: Item[][] = [];
  let line: Item[] = [];
  function endLine() {
    lines.push(line);
    line = [];
  }
  // A value with line breaks: each line break ends the line.
  function addText(value: string) {
    value.split(LINE_END).forEach((part, index) => {
      if (index > 0) endLine();
      line.push({ kind: "text", value: part });
    });
  }

  // A node in a paragraph, a heading, or a table cell.
  function inline(node: MarkdownNode) {
    if (node.type === "text" || node.type === "inlineCode" || node.type === "html") {
      addText(node.value ?? "");
    } else if (node.type === "image") {
      addText(node.alt ?? "");
    } else if (node.type === "break") {
      endLine();
    } else if (node.type === "inlineMath") {
      line.push({ kind: isDisplayFormula(node, prompt) ? "display" : "math", value: node.value ?? "" });
    } else {
      (node.children ?? []).forEach(inline);
    }
  }

  // A node that is not in a paragraph, a heading, or a table cell.
  function block(node: MarkdownNode) {
    if (LINE_NODES.has(node.type)) {
      (node.children ?? []).forEach(inline);
      endLine();
    } else if (node.type === "code" || node.type === "html") {
      // Its last line does not join the next paragraph.
      addText(node.value ?? "");
      endLine();
    } else if (node.type !== "math") {
      (node.children ?? []).forEach(block);
    }
  }

  block(parseMarkdown(prompt));
  endLine();
  return lines;
}

// Joins text items that touch, makes each run of white space one space,
// removes the white space at the two ends of the line, and removes an empty
// text item.
function tidy(line: Item[]): Item[] {
  const joined: Item[] = [];
  for (const item of line) {
    const last = joined.at(-1);
    if (item.kind === "text" && last?.kind === "text") last.value += item.value;
    else joined.push({ ...item });
  }
  for (const item of joined) {
    if (item.kind === "text") item.value = item.value.replace(/\s+/g, " ");
  }
  const first = joined.at(0);
  if (first?.kind === "text") first.value = first.value.trimStart();
  const last = joined.at(-1);
  if (last?.kind === "text") last.value = last.value.trimEnd();
  return joined.filter((item) => item.kind !== "text" || item.value !== "");
}

/**
 * The excerpt of a prompt for the review list (design 9.1): the parts of its
 * first source line. A source line has an item, and its first item is not a
 * display formula. The excerpt has a maximum of 80 code points of text and of
 * formula content. A cut never divides a formula, stops at a display formula,
 * and ends with "…". A first formula stays complete. A prompt with no source
 * line gives no part.
 */
export function promptExcerpt(prompt: string): ExcerptPart[] {
  const source = linesOf(prompt)
    .map(tidy)
    .find((line) => line.length > 0 && line[0].kind !== "display");
  if (!source) return [];

  const parts: ExcerptPart[] = [];
  let count = 0; // code points: a cut never splits a character
  let cut = false;
  for (const item of source) {
    const length = Array.from(item.value).length;
    if (item.kind === "display") {
      cut = true;
      break;
    }
    if (item.kind === "math") {
      if (parts.length > 0 && count + length > EXCERPT_LENGTH) {
        cut = true;
        break;
      }
      parts.push({ kind: "math", value: item.value });
    } else if (count + length <= EXCERPT_LENGTH) {
      parts.push({ kind: "text", value: item.value });
    } else {
      // After a first formula that is longer than the limit, no text fits.
      const room = EXCERPT_LENGTH - count - 1;
      if (room > 0) parts.push({ kind: "text", value: Array.from(item.value).slice(0, room).join("") });
      cut = true;
      break;
    }
    count += length;
  }

  if (cut) {
    const last = parts.at(-1);
    if (last?.kind === "text") last.value = `${last.value.trimEnd()}…`;
    else parts.push({ kind: "text", value: "…" });
  }
  return parts;
}
