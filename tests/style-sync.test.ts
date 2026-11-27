import { readFileSync } from "node:fs";
import { expect, test } from "vitest";

const guide = readFileSync("STYLE.md", "utf8");

function block(heading: string, lang: string): string {
  const match = guide.slice(guide.indexOf(heading)).match(new RegExp("```" + lang + "\\n([\\s\\S]*?)\\n```"));
  if (!match) throw new Error(`No ${lang} block after ${heading}`);
  return match[1] + "\n";
}

test("globals.css is equal to the CSS block of STYLE.md section 15.1", () => {
  expect(readFileSync("src/app/globals.css", "utf8")).toBe(block("### 15.1", "css"));
});
