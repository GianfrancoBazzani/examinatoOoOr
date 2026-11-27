import { z } from "zod";
import { isRecord, type RuleIssue } from "@/lib/exam/messages";
import { multipleChoice, singleChoice } from "@/lib/exam/types/choice";

export type Option = { id: string; text: string; correct: boolean };
export type Question = {
  id: string;
  type: "single_choice" | "multiple_choice";
  prompt: string;
  options: Option[];
  points: number;
  explanation?: string;
};
export type PublicOption = { id: string; text: string };
export type PublicQuestion = {
  id: string;
  type: Question["type"];
  prompt: string;
  options: PublicOption[];
  points: number;
};

// The list of question types (spec 8.6). A new type needs one module and one
// entry in this list.
const TYPE_MODULES = [singleChoice, multipleChoice] as const;

type TypeModule = (typeof TYPE_MODULES)[number];

const TYPE_NAMES = TYPE_MODULES.map((typeModule) => `"${typeModule.type}"`).join(" or ");

const [firstSchema, ...otherSchemas] = TYPE_MODULES.map((typeModule) => typeModule.schema);

// The fields of a question. The rules of the correct options and of unique
// option ids are in questionRuleIssues: parseExamDocument runs both.
export const questionSchema: z.ZodType<Question> = z.discriminatedUnion(
  "type",
  [firstSchema, ...otherSchemas],
  {
    error: (issue) =>
      issue.code === "invalid_union"
        ? `use ${TYPE_NAMES}.`
        : "write each question as an object.",
  },
);

const MODULE_BY_TYPE = Object.fromEntries(
  TYPE_MODULES.map((typeModule) => [typeModule.type, typeModule]),
) as Record<Question["type"], TypeModule>;

// The parts of a type that the other code uses (spec 8.6): the instruction for
// the student, the points rule (part 4), and the Markdown text of the copy
// button (part 5).
export type QuestionTypeParts = {
  instruction: string;
  isCorrect(question: Question, selected: string[]): boolean;
  markdownAnswerLines(question: Question, selected: string[]): string;
};

export const QUESTION_TYPES = Object.fromEntries(
  TYPE_MODULES.map((typeModule): [Question["type"], QuestionTypeParts] => [
    typeModule.type,
    {
      instruction: typeModule.instruction,
      isCorrect: typeModule.isCorrect,
      markdownAnswerLines: typeModule.markdownAnswerLines,
    },
  ]),
) as Record<Question["type"], QuestionTypeParts>;

// The rules of the type of the question over the input. A question with no
// known type has no rules here: its "type" field already has an error.
export function questionRuleIssues(question: unknown): RuleIssue[] {
  if (!isRecord(question)) return [];
  const typeModule = TYPE_MODULES.find((candidate) => candidate.type === question.type);
  return typeModule ? typeModule.rules(question) : [];
}

// The form of a question that the student gets: no "correct" flag and no
// explanation.
export function toPublicQuestion(question: Question): PublicQuestion {
  return MODULE_BY_TYPE[question.type].toPublic(question);
}
