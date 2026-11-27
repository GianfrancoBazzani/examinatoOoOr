import { z } from "zod";

// The format of the three endpoints of the runner (spec 14.4), shared by the
// server and the browser: only Zod, types, and paths. The format must stay
// compatible: an open runner of the previous deployment still calls the
// endpoints. Thus an unknown field of a body is ignored, not an error.

export type AnswerInput = { questionId: string; optionIds: string[]; flagged: boolean };

export const answerInputSchema: z.ZodType<AnswerInput> = z.object({
  questionId: z.string().min(1).max(32),
  optionIds: z
    .array(z.string().min(1).max(16))
    .max(10)
    .refine((ids) => new Set(ids).size === ids.length, "each option id one time"),
  flagged: z.boolean(),
});

export const submitBodySchema: z.ZodType<{ answers: AnswerInput[] }> = z.object({
  answers: z.array(answerInputSchema).max(200),
});

export type ApiErrorCode = "signed_out" | "not_found" | "finished" | "invalid";

export const ERROR_STATUS: Record<ApiErrorCode, number> = {
  signed_out: 401,
  not_found: 404,
  finished: 409,
  invalid: 422,
};

export type ApiErrorBody = { code: ApiErrorCode; resultsUrl?: string; serverTime: string };
export type StateBody = {
  deadlineAt: string | null;
  answers: Record<string, string[]>;
  flags: string[];
  serverTime: string;
};
export type SaveBody = { ok: true; serverTime: string };
export type SubmitBody = { resultsUrl: string; serverTime: string };

export function runnerPath(slug: string, attemptId: string): string {
  return `/exams/${slug}/attempt/${attemptId}`;
}

export function resultsPath(slug: string, attemptId: string): string {
  return `/exams/${slug}/results/${attemptId}`;
}

/** The review of one question; `number` is its position in the document, from 1. */
export function reviewPath(slug: string, attemptId: string, number: number): string {
  return `${resultsPath(slug, attemptId)}/questions/${number}`;
}

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** True for a uuid in its usual form. A query with another text would fail in Postgres. */
export function isUuid(value: string): boolean {
  return UUID.test(value);
}
