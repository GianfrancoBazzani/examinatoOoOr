import { z } from "zod";
import { fieldRule, isRecord, type RuleIssue } from "@/lib/exam/messages";
import { mathIssues } from "@/lib/exam/math";
import { questionRuleIssues, questionSchema, type Question } from "@/lib/exam/types";

// The schema of the exam document (spec 8.2 and 8.4). It validates the fields
// and gives the JSON Schema of the tool get_exam_schema. It uses no transform,
// thus the JSON Schema stays exact. The rules that JSON Schema cannot express
// (correct options, unique ids) run in a second pass of parseExamDocument.

export type ExamDocument = {
  schemaVersion: 1;
  slug: string;
  title: string;
  description?: string;
  language: string;
  timeLimitMinutes: number | null;
  passMarkPercent: number;
  maxAttempts: number | null;
  questions: Question[];
};

export type ExamError = { path: string; message: string };

const MAX_DOCUMENT_BYTES = 524_288; // 512 KB
const ROOT_PATH = "(document)";
const UNKNOWN_FIELD_MESSAGE = "this field is not permitted. Remove it or correct its name.";

/** The slug of an exam (spec 8.2): 3 to 64 lowercase letters, digits, and single hyphens. */
export const examSlugSchema = z
  .string(fieldRule("use 3 to 64 lowercase letters, digits, and single hyphens."))
  .min(3)
  .max(64)
  .regex(/^[a-z0-9]+(-[a-z0-9]+)*$/);

const examSchema = z
  .strictObject(
    {
      schemaVersion: z.literal(1, fieldRule("use 1. It is the only version of the format.")),
      slug: examSlugSchema,
      title: z.string(fieldRule("write 1 to 120 characters.")).trim().min(1).max(120),
      description: z
        .string(fieldRule("write at most 2,000 characters of Markdown, or remove the field."))
        .max(2000)
        .optional(),
      language: z
        .string(fieldRule('use the language tag of the content, for example "en" or "es".'))
        .max(35)
        .regex(/^[A-Za-z]{2,3}(-[A-Za-z0-9]{1,8})*$/)
        .default("en"),
      timeLimitMinutes: z
        .int(fieldRule("use a whole number of minutes from 1 to 600, or null for no time limit."))
        .min(1)
        .max(600)
        .nullable()
        .default(null),
      passMarkPercent: z
        .int(fieldRule("use a whole number from 0 to 100."))
        .min(0)
        .max(100)
        .default(50),
      maxAttempts: z
        .int(fieldRule("use a whole number from 1 to 100, or null for no limit."))
        .min(1)
        .max(100)
        .nullable()
        .default(null),
      questions: z.array(questionSchema, fieldRule("give 1 to 200 questions.")).min(1).max(200),
    },
    { error: "send the exam as one JSON object." },
  );

// An image with an empty text alternative: "![](" or "![ ][". A simple
// pattern, not a parser: it also finds the text in inline code and in a code
// block (the rules text says so).
const IMAGE_WITHOUT_ALT = /!\[\s*\][([]/;
const IMAGE_ALT_MESSAGE = "an image must have a text alternative: ![text](https://…).";

// The Markdown fields of the document (spec 8.5) with their paths.
// "trim" is true when the schema trims the stored value (prompt and option text).
type MarkdownField = { path: (string | number)[]; value: unknown; trim: boolean };

function markdownFields(input: Record<string, unknown>): MarkdownField[] {
  const fields: MarkdownField[] = [
    { path: ["description"], value: input.description, trim: false },
  ];
  if (!Array.isArray(input.questions)) return fields;
  input.questions.forEach((question, index) => {
    if (!isRecord(question)) return;
    fields.push({ path: ["questions", index, "prompt"], value: question.prompt, trim: true });
    if (Array.isArray(question.options)) {
      question.options.forEach((option, optionIndex) => {
        if (isRecord(option)) {
          fields.push({ path: ["questions", index, "options", optionIndex, "text"], value: option.text, trim: true });
        }
      });
    }
    fields.push({ path: ["questions", index, "explanation"], value: question.explanation, trim: false });
  });
  return fields;
}

// The second pass over the input: the rules of each question type, unique
// question ids, and the text alternative of each image (spec 8.5). It runs
// also when the schema finds other errors, thus it ignores values that do not
// have the correct form.
function documentRuleIssues(input: unknown): RuleIssue[] {
  if (!isRecord(input)) return [];
  const issues: RuleIssue[] = [];
  for (const field of markdownFields(input)) {
    if (typeof field.value !== "string") continue;
    if (IMAGE_WITHOUT_ALT.test(field.value)) {
      issues.push({ path: field.path, message: IMAGE_ALT_MESSAGE });
    }
    // The rules read the value that the server stores.
    const source = field.trim ? field.value.trim() : field.value;
    for (const issue of mathIssues(source)) {
      issues.push({ path: field.path, message: issue.message });
    }
  }
  if (!Array.isArray(input.questions)) return issues;
  const seen = new Set<string>();
  input.questions.forEach((question, index) => {
    for (const issue of questionRuleIssues(question)) {
      issues.push({ path: ["questions", index, ...issue.path], message: issue.message });
    }
    if (!isRecord(question) || typeof question.id !== "string") return;
    if (seen.has(question.id)) {
      issues.push({
        path: ["questions", index, "id"],
        message: `the question id "${question.id}" is already used in this exam. Give each question a different id.`,
      });
    }
    seen.add(question.id);
  });
  return issues;
}

function formatPath(path: readonly PropertyKey[]): string {
  if (path.length === 0) return ROOT_PATH;
  let text = "";
  for (const key of path) {
    if (typeof key === "number") text += `[${key}]`;
    // A key with the empty name, for example in {"": 1}, is written as [""].
    else if (key === "") text += '[""]';
    else text += text ? `.${String(key)}` : String(key);
  }
  return text;
}

function jsonByteLength(input: unknown): number | null {
  let json: string | undefined;
  try {
    json = JSON.stringify(input);
  } catch {
    return null;
  }
  return json === undefined ? 0 : new TextEncoder().encode(json).length;
}

export function parseExamDocument(
  input: unknown,
): { ok: true; document: ExamDocument } | { ok: false; errors: ExamError[] } {
  const bytes = jsonByteLength(input);
  if (bytes === null) {
    return { ok: false, errors: [{ path: ROOT_PATH, message: "send the exam as one JSON object." }] };
  }
  if (bytes > MAX_DOCUMENT_BYTES) {
    return {
      ok: false,
      errors: [
        {
          path: ROOT_PATH,
          message: `the JSON text of the document has ${bytes.toLocaleString("en-US")} bytes. Make it 524,288 bytes (512 KB) or less.`,
        },
      ],
    };
  }

  const result = examSchema.safeParse(input);
  const errors: ExamError[] = [];
  for (const issue of result.error?.issues ?? []) {
    if (issue.code === "unrecognized_keys") {
      for (const key of issue.keys) {
        errors.push({ path: formatPath([...issue.path, key]), message: UNKNOWN_FIELD_MESSAGE });
      }
    } else {
      errors.push({ path: formatPath(issue.path), message: issue.message });
    }
  }
  for (const issue of documentRuleIssues(input)) {
    errors.push({ path: formatPath(issue.path), message: issue.message });
  }

  if (!result.success || errors.length > 0) return { ok: false, errors };
  const document: ExamDocument = result.data;
  return { ok: true, document };
}

// The JSON Schema of the document as the agent writes it: a field with a
// default is not necessary.
export function examJsonSchema(): object {
  return z.toJSONSchema(examSchema, { io: "input" });
}

export const EXAM_RULES_TEXT = `Rules of the exam document:
- A single_choice question has exactly one option with "correct": true.
- A multiple_choice question has one or more options with "correct": true.
- Each question id is unique in the exam. Each option id is unique in its question.
- A field that is not in the schema is an error. This rule finds a wrong field name, for example "timeLimit".
- The JSON text of the document has a maximum size of 512 KB.
- The server removes the spaces at the start and the end of "title", "prompt", and "text" before it applies the length rules.
- The server reports all errors of a document in one result. Each error has the path of the field and a sentence that tells how to correct it.

Markdown in a document: "description", "prompt", "text", and "explanation" are Markdown.
- Paragraphs, bold, italic, inline code, lists, block quotes: supported.
- Code blocks with fences: supported. The app shows them with no color for the syntax.
- Tables: supported. A table scrolls in its own container.
- Links: supported for https URLs only. A link opens in a new tab.
- Images: supported for https URLs only. Write a text alternative for each image: ![text](https://…). An image with an empty text alternative is an error. The check also finds "![](" in inline code and in a code block: there, write the example in another form, for example with a word between the brackets. The app does not store image files.
- Headings: the app shows a heading as bold text. The question is already the heading of the page.
- HTML: not supported. The app shows HTML source as text.

Math in a document: "description", "prompt", "text", and "explanation" can contain LaTeX formulas. KaTeX 0.16 renders them. "title" is plain text: write no formula there.
- Inline formula: $…$ on one line, with no space next to each $. Example: The rate is $r = 5\\%$.
- Display formula, form 1: $$…$$ on one line. Example: $$E = mc^2$$
- Display formula, form 2: a line with only $$, then the lines of the formula, then a line with only $$. Use it for a formula of more than one line. All other forms are errors, for example "$$\\begin{aligned}" with the formula on the next lines.
- JSON: write each backslash of LaTeX two times. "$\\\\frac{1}{2}$" is correct. With one backslash, JSON changes "\\frac", "\\beta", "\\theta", "\\rho", and "\\nu" to control characters.
- Dollar sign: each $ is a delimiter. Write a dollar sign as \\$ (in JSON: "\\\\$"). In inline code and in a code block, $ is text. A formula cannot contain \\$: put the currency out of the formula, write \\text{USD}, or write \\text{\\textdollar} for the sign.
- In a formula, Markdown does not change a backslash. Write \\,, \\{, \\}, \\_, and \\\\ as in LaTeX. In JSON, write two backslashes for each backslash of LaTeX: \\, is "\\\\," and \\\\ is "\\\\\\\\". Four backslashes for \\, are an error.
- In a formula, _, *, <, >, and & need no escape. Letters with accents and € are correct in \\text{…}.
- After the last $ of an inline formula, the next character is not a digit.
- A $$…$$ formula of form 1 in a line of text shows as a block between the two parts of the text. In a list item or a block quote, each line of form 2 keeps the indent or the > of the block.
- Percent: in a formula, write \\% (in JSON: "\\\\%"). A % with no backslash starts a comment.
- After \\\\ (the line break of LaTeX), put a space or a line break, not a letter.
- In a table, a formula cannot contain | or \\|. Write \\mid, \\vert, or \\Vert.
- Not supported: \\( … \\) and \\[ … \\] as delimiters, a code block with the language "math", the commands that KaTeX does not know (https://katex.org/docs/supported), and the commands \\href, \\url, \\includegraphics, \\htmlClass, \\htmlId, \\htmlStyle, and \\htmlData.
- The server refuses a document with a formula that it cannot render. The error gives the path and the correction.
- The server cannot find a command that starts with \\n (for example \\neq or \\nu) that JSON changed to a line break in a display formula of form 2. Make sure that each backslash is written two times.
- The third question of the example has formulas.`;

export type QuestionIndex = Record<string, { type: Question["type"]; options: string[] }>;

// The ids of the questions and of their options. It has no prototype, thus an
// id from a request (for example "constructor") finds only a real question.
export function buildQuestionIndex(document: ExamDocument): QuestionIndex {
  const index: QuestionIndex = Object.create(null);
  for (const question of document.questions) {
    index[question.id] = {
      type: question.type,
      options: question.options.map((option) => option.id),
    };
  }
  return index;
}

export function examTotals(document: ExamDocument): { questionCount: number; totalPoints: number } {
  return {
    questionCount: document.questions.length,
    totalPoints: document.questions.reduce((sum, question) => sum + question.points, 0),
  };
}
