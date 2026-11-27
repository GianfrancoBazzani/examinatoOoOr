import { z } from "zod";
import { fieldRule, isRecord, type RuleIssue } from "@/lib/exam/messages";
import type { PublicQuestion, Question } from "@/lib/exam/types";

// The two choice types (spec 8.3) are equal except for the rule of the correct
// options and the instruction for the student.

type ChoiceType = "single_choice" | "multiple_choice";

const QUESTION_ID = /^[a-z0-9][a-z0-9_-]{0,31}$/;
const OPTION_ID = /^[a-z0-9][a-z0-9_-]{0,15}$/;

const optionSchema = z.strictObject(
  {
    id: z
      .string(
        fieldRule(
          "use 1 to 16 lowercase letters, digits, hyphens, and underscores. Start with a letter or a digit.",
        ),
      )
      .regex(OPTION_ID),
    text: z
      .string(fieldRule("write 1 to 1,000 characters of Markdown."))
      .trim()
      .min(1)
      .max(1000),
    correct: z
      .boolean(fieldRule("use true for a correct option or false for a wrong option."))
      .default(false),
  },
  { error: "write each option as an object with an id, a text, and an optional correct flag." },
);

function choiceQuestionSchema<T extends ChoiceType>(type: T) {
  return z.strictObject(
    {
      id: z
        .string(
          fieldRule(
            "use 1 to 32 lowercase letters, digits, hyphens, and underscores. Start with a letter or a digit.",
          ),
        )
        .regex(QUESTION_ID),
      type: z.literal(type),
      prompt: z
        .string(fieldRule("write 1 to 4,000 characters of Markdown."))
        .trim()
        .min(1)
        .max(4000),
      options: z.array(optionSchema, fieldRule("give 2 to 10 options.")).min(2).max(10),
      points: z.int(fieldRule("use a whole number from 1 to 100.")).min(1).max(100).default(1),
      explanation: z
        .string(fieldRule("write at most 4,000 characters of Markdown, or remove the field."))
        .max(4000)
        .optional(),
    },
    { error: "write each question as an object." },
  );
}

// The rules that a field schema cannot express: the number of correct options
// and unique option ids. parseExamDocument runs them over the input in a second
// pass, thus they run also when other fields of the question have errors. (A
// Zod refinement with the "when" option does not: a non-integer number gives
// an issue that stops it.) They ignore values that do not have the correct form.
function choiceRules(correctRule: (correctCount: number) => string | null) {
  return (question: Record<string, unknown>): RuleIssue[] => {
    if (!Array.isArray(question.options)) return [];
    const issues: RuleIssue[] = [];

    // The schema already reports fewer than 2 options, an option that is not an object, and a
    // "correct" that is not a boolean. With one of them the count is not sure: no second error.
    const countKnown =
      question.options.length >= 2 &&
      question.options.every(
        (option) => isRecord(option) && (option.correct === undefined || typeof option.correct === "boolean"),
      );
    const correctCount = question.options.filter(
      (option) => isRecord(option) && option.correct === true,
    ).length;
    const message = countKnown ? correctRule(correctCount) : null;
    if (message) issues.push({ path: ["options"], message });

    const seen = new Set<string>();
    question.options.forEach((option, index) => {
      if (!isRecord(option) || typeof option.id !== "string") return;
      if (seen.has(option.id)) {
        issues.push({
          path: ["options", index, "id"],
          message: `the option id "${option.id}" is already used in this question. Give each option a different id.`,
        });
      }
      seen.add(option.id);
    });
    return issues;
  };
}

function toPublic(question: Question): PublicQuestion {
  return {
    id: question.id,
    type: question.type,
    prompt: question.prompt,
    options: question.options.map((option) => ({ id: option.id, text: option.text })),
    points: question.points,
  };
}

export const singleChoice = {
  type: "single_choice",
  instruction: "Choose one answer.",
  schema: choiceQuestionSchema("single_choice"),
  rules: choiceRules((count) =>
    count === 1
      ? null
      : `a single_choice question must have exactly one option with "correct": true. This question has ${count}.`,
  ),
  toPublic,
} as const;

export const multipleChoice = {
  type: "multiple_choice",
  instruction: "Choose all correct answers.",
  schema: choiceQuestionSchema("multiple_choice"),
  rules: choiceRules((count) =>
    count >= 1
      ? null
      : `a multiple_choice question must have one or more options with "correct": true. This question has 0.`,
  ),
  toPublic,
} as const;
