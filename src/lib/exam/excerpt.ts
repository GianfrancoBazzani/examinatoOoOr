// The excerpt of a prompt in the review list of the results page (spec 15.2):
// plain text of the first line that has text, not the Markdown source.

const EXCERPT_LENGTH = 80;

/** A line that opens or closes a code block: three backticks or three tildes. */
const FENCE = /^ {0,3}(`{3,}|~{3,})/;

/** A thematic break (---, ***, ___): a line with no text. */
const BREAK = /^ {0,3}([-*_])(\s*\1){2,}\s*$/;

// An escaped character (`\*`) shows as the character. It is kept out of the
// steps below with a character of the private use area, and put back at the end.
const ESCAPE_BASE = 0xe000;
const ESCAPABLE = "!\"#$%&'()*+,-./:;<=>?@[\\]^_`{|}~";

/** The plain text of one line of Markdown. */
function plainLine(line: string): string {
  let text = line.replace(/\\([!-/:-@[-`{-~])/g, (_, char: string) =>
    String.fromCharCode(ESCAPE_BASE + ESCAPABLE.indexOf(char)),
  );
  text = text
    .trim()
    .replace(/^(>\s*)+/, "") // quote markers
    .replace(/^([-*+]|\d{1,9}[.)])\s+/, "") // a list marker
    .replace(/^#{1,6}(\s+|$)/, "") // a heading marker
    .replace(/\s+#+\s*$/, "") // the closing marker of a heading
    .replace(/!\[([^\]]*)\]\([^)]*\)/g, "$1") // an image: its text alternative
    .replace(/\[([^\]]*)\]\([^)]*\)/g, "$1") // a link: its text
    .replace(/`+/g, "") // code spans
    .replace(/~~/g, "") // strikethrough
    // Emphasis: a run of `*` or `_`. A run with a space on each side (2 * 3) and a `_`
    // inside a word (snake_case) are not emphasis, thus they stay.
    .replace(/(^|.)([*_]+)(?=(.|$))/g, (match, before: string, run: string, after: string) => {
      if (/\s/.test(before) && /\s/.test(after)) return match;
      if (run[0] === "_" && /[\p{L}\p{N}]/u.test(before) && /[\p{L}\p{N}]/u.test(after)) return match;
      return before;
    })
    .replace(/\s+/g, " ")
    .trim();
  text = text.replace(/[\uE000-\uE01F]/g, (char) => ESCAPABLE[char.charCodeAt(0) - ESCAPE_BASE]);
  return text;
}

/**
 * The plain text of the first line of the prompt that has text, with a
 * maximum of 80 code points (a cut ends with "…"). Lines of a code fence are
 * skipped. Markers of headings, lists, and quotes are removed; a link gives
 * its text and an image its text alternative; `*`, `_`, backticks, and `~~`
 * of the Markdown are removed.
 */
export function promptExcerpt(prompt: string): string {
  let text = "";
  for (const line of prompt.split(/\r?\n/)) {
    if (FENCE.test(line) || BREAK.test(line)) continue;
    text = plainLine(line);
    if (text) break;
  }
  const characters = Array.from(text); // code points: a cut never splits a character
  if (characters.length <= EXCERPT_LENGTH) return text;
  return `${characters.slice(0, EXCERPT_LENGTH - 1).join("").trimEnd()}…`;
}
