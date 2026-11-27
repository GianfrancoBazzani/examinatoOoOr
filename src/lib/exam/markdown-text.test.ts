import { expect, test } from "vitest";
import { EXAMPLE_EXAM } from "@/lib/exam/example";
import { questionMarkdown } from "@/lib/exam/markdown-text";
import { parseExamDocument } from "@/lib/exam/schema";
import type { Question } from "@/lib/exam/types";

function parsedExample() {
  const result = parseExamDocument(EXAMPLE_EXAM);
  if (!result.ok) throw new Error(JSON.stringify(result.errors));
  return result.document;
}

const doc = parsedExample();

// The text of spec 16.1.
const SPEC_EXAMPLE = `# Biology · Unit 3: question 7 of 30

Which organelle makes most of the ATP in a eukaryotic cell?

Choose one answer.

- **A.** The nucleus
- **B.** The mitochondrion
- **C.** The Golgi apparatus
- **D.** The ribosome

**My answer:** A (incorrect)

**Correct answer:** B

**Explanation:** The inner membrane of the mitochondrion makes ATP by oxidative phosphorylation.`;

function markdown(question: Question, selected: string[]) {
  return questionMarkdown({
    examTitle: "Biology · Unit 3",
    number: 7,
    questionCount: 30,
    question,
    selected,
  });
}

test("the example of the spec", () => {
  expect(markdown(doc.questions[0], ["a"])).toBe(SPEC_EXAMPLE);
});

test("a question with no answer", () => {
  expect(markdown(doc.questions[0], []).split("\n")).toContain("**My answer:** none (not answered)");
});

test("a multiple_choice question", () => {
  const text = markdown(doc.questions[1], ["a", "c"]);
  expect(text).toContain("Choose all correct answers.");
  expect(text).toContain("**My answer:** A, C (incorrect)");
  expect(text).toContain("**Correct answer:** A, B");
  expect(text).not.toContain("**Explanation:**");
});

test("a correct answer", () => {
  expect(markdown(doc.questions[0], ["b"])).toContain("**My answer:** B (correct)");
});

test("an option with two lines stays one item", () => {
  const question = structuredClone(doc.questions[0]);
  question.options[0].text = "line one\nline two";
  expect(markdown(question, ["a"])).toContain("- **A.** line one\n  line two");
});
