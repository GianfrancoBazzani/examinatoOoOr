import { expect, test } from "vitest";
import { EXAMPLE_EXAM } from "@/lib/exam/example";
import {
  buildQuestionIndex,
  examTotals,
  parseExamDocument,
  type ExamDocument,
  type ExamError,
} from "@/lib/exam/schema";

type Mutable = Record<string, any>; // eslint-disable-line @typescript-eslint/no-explicit-any

function copyOfExample(): Mutable {
  return structuredClone(EXAMPLE_EXAM) as Mutable;
}

function errorsOf(input: unknown): ExamError[] {
  const result = parseExamDocument(input);
  if (result.ok) throw new Error("the document was accepted");
  return result.errors;
}

function pathsOf(input: unknown): string[] {
  return errorsOf(input).map((error) => error.path);
}

function parsedExample(): ExamDocument {
  const result = parseExamDocument(EXAMPLE_EXAM);
  if (!result.ok) throw new Error(JSON.stringify(result.errors));
  return result.document;
}

test("it accepts the example of the spec", () => {
  const result = parseExamDocument(EXAMPLE_EXAM);
  expect(result.ok).toBe(true);
  const document = parsedExample();
  expect(document.questions[1].points).toBe(2);
  expect(document.questions[0].options[0].correct).toBe(false);
  expect(document.questions[1].explanation).toBeUndefined();
});

test("it applies the defaults", () => {
  const document = parseExamDocument({
    schemaVersion: 1,
    slug: "short-exam",
    title: "Short exam",
    questions: [
      {
        id: "q1",
        type: "single_choice",
        prompt: "Pick one.",
        options: [
          { id: "a", text: "Yes", correct: true },
          { id: "b", text: "No" },
        ],
      },
    ],
  });
  if (!document.ok) throw new Error(JSON.stringify(document.errors));
  expect(document.document.language).toBe("en");
  expect(document.document.timeLimitMinutes).toBeNull();
  expect(document.document.passMarkPercent).toBe(50);
  expect(document.document.maxAttempts).toBeNull();
  expect(document.document.questions[0].points).toBe(1);
});

test("it refuses a wrong field name of the exam", () => {
  const input = copyOfExample();
  input.timeLimit = 60;
  expect(pathsOf(input).filter((path) => path === "timeLimit")).toHaveLength(1);
});

test("it refuses a wrong field name of a question and of an option", () => {
  const input = copyOfExample();
  input.questions[0].hint = "Think of energy.";
  input.questions[0].options[1].isCorrect = true;
  const paths = pathsOf(input);
  expect(paths).toContain("questions[0].hint");
  expect(paths).toContain("questions[0].options[1].isCorrect");
});

test("it refuses a question with no correct option", () => {
  const input = copyOfExample();
  for (const option of input.questions[1].options) delete option.correct;
  expect(pathsOf(input).filter((path) => path === "questions[1].options")).toHaveLength(1);
});

test("it refuses a single_choice question with two correct options", () => {
  const input = copyOfExample();
  input.questions[0].options[0].correct = true;
  const errors = errorsOf(input).filter((error) => error.path === "questions[0].options");
  expect(errors).toHaveLength(1);
  expect(errors[0].message.endsWith("This question has 2.")).toBe(true);
});

test("it reports all errors in one result", () => {
  const input = copyOfExample();
  input.title = "";
  input.slug = "Bad Slug";
  input.timeLimit = 60;
  input.questions[0].options[1].isCorrect = true;
  input.questions[0].options[0].correct = true;
  const paths = pathsOf(input);
  for (const path of [
    "title",
    "slug",
    "timeLimit",
    "questions[0].options[1].isCorrect",
    "questions[0].options",
  ]) {
    expect(paths).toContain(path);
  }
});

test("it refuses an id that is used two times", () => {
  const input = copyOfExample();
  input.questions[1].id = "atp-organelle";
  expect(pathsOf(input).filter((path) => path === "questions[1].id")).toHaveLength(1);
});

test("it removes spaces before it applies the length rules", () => {
  const input = copyOfExample();
  input.title = "   ";
  expect(pathsOf(input).filter((path) => path === "title")).toHaveLength(1);
});

test("the question index has the ids of the options", () => {
  expect(buildQuestionIndex(parsedExample())["atp-organelle"]).toEqual({
    type: "single_choice",
    options: ["a", "b", "c", "d"],
  });
});

test("the totals are correct", () => {
  expect(examTotals(parsedExample())).toEqual({ questionCount: 2, totalPoints: 3 });
});
