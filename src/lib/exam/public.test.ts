import { expect, test } from "vitest";
import { EXAMPLE_EXAM } from "@/lib/exam/example";
import { parseExamDocument } from "@/lib/exam/schema";
import { toPublicQuestion } from "@/lib/exam/types";

function parsedQuestions() {
  const result = parseExamDocument(EXAMPLE_EXAM);
  if (!result.ok) throw new Error(JSON.stringify(result.errors));
  return result.document.questions;
}

test("the public form has no answer key", () => {
  for (const question of parsedQuestions()) {
    const json = JSON.stringify(toPublicQuestion(question));
    expect(json).not.toContain('"correct"');
    expect(json).not.toContain('"explanation"');
    if (question.explanation) expect(json).not.toContain(question.explanation);
  }
});

test("the public form keeps the content", () => {
  expect(toPublicQuestion(parsedQuestions()[0])).toEqual({
    id: "atp-organelle",
    type: "single_choice",
    prompt: "Which organelle makes most of the ATP in a eukaryotic cell?",
    options: [
      { id: "a", text: "The nucleus" },
      { id: "b", text: "The mitochondrion" },
      { id: "c", text: "The Golgi apparatus" },
      { id: "d", text: "The ribosome" },
    ],
    points: 1,
  });
});
