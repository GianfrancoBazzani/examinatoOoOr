import { expect, test } from "vitest";
import { EXAMPLE_EXAM } from "@/lib/exam/example";
import { parseExamDocument } from "@/lib/exam/schema";
import { hasPassed, scoreAttempt, type Answers } from "@/lib/exam/score";

function parsedExample() {
  const result = parseExamDocument(EXAMPLE_EXAM);
  if (!result.ok) throw new Error(JSON.stringify(result.errors));
  return result.document;
}

const doc = parsedExample();

test("a correct single_choice answer gives the points", () => {
  expect(scoreAttempt(doc, { "atp-organelle": ["b"] })).toEqual({
    scorePoints: 1,
    maxPoints: 3,
    correctCount: 1,
    answeredCount: 1,
    passed: false,
    results: ["correct", "not_answered"],
  });
});

test("an incorrect single_choice answer gives zero", () => {
  const score = scoreAttempt(doc, { "atp-organelle": ["a"] });
  expect(score.scorePoints).toBe(0);
  expect(score.results[0]).toBe("incorrect");
});

test("a multiple_choice answer gives the points only for exactly the correct options", () => {
  const exact = scoreAttempt(doc, { "nucleic-acids": ["b", "a"] });
  expect(exact.scorePoints).toBe(2);
  expect(exact.passed).toBe(true);
  expect(scoreAttempt(doc, { "nucleic-acids": ["a"] }).scorePoints).toBe(0);
  expect(scoreAttempt(doc, { "nucleic-acids": ["a", "b", "c"] }).scorePoints).toBe(0);
});

test("a question with no answer gives zero points", () => {
  const cases: Answers[] = [{}, { "atp-organelle": [] }];
  for (const answers of cases) {
    const score = scoreAttempt(doc, answers);
    expect(score.scorePoints).toBe(0);
    expect(score.answeredCount).toBe(0);
  }
});

test("an id that is not in the exam has no effect", () => {
  expect(scoreAttempt(doc, { other: ["a"] })).toEqual(scoreAttempt(doc, {}));
});

test("the pass mark at its exact limit", () => {
  expect(hasPassed(3, 5, 60)).toBe(true);
  expect(hasPassed(59, 100, 60)).toBe(false);
  expect(hasPassed(0, 10, 0)).toBe(true);
});
