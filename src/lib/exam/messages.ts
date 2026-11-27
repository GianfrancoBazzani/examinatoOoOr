import type { z } from "zod";

// The error parameter of a field. Each issue of the field (wrong type, length,
// pattern, range) gets the rule of the field as its message, thus the agent
// reads how to correct it. A field that is missing gets the same rule with a
// short note in front. (A missing literal, for example "schemaVersion", gives
// the code "invalid_value", not "invalid_type".)
export function fieldRule(rule: string): { error: z.core.$ZodErrorMap } {
  return {
    error: (issue) =>
      (issue.code === "invalid_type" || issue.code === "invalid_value") && issue.input === undefined
        ? `this field is necessary: ${rule}`
        : rule,
  };
}

// An error of a rule that the second pass of parseExamDocument finds. The path
// is relative to the object that the rule checks.
export type RuleIssue = { path: (string | number)[]; message: string };

export function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}
