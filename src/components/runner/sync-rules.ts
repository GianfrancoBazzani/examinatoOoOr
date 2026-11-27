import type { AnswerInput } from "@/lib/attempt-api";

// The pure rules of the save logic of the runner (spec 14.5, 14.6, 14.11). No
// timers, no requests, no clock: use-attempt-sync.ts holds the state and calls
// these functions.

/** The wait after the last change of a question before its save (spec 14.5). */
export const SAVE_DELAY_MS = 500;
/** A request with no answer after this time is stopped (spec 14.6). */
export const REQUEST_TIMEOUT_MS = 10_000;
/** The server accepts a save and a submit until this time after the deadline (spec 14.7). */
export const TOLERANCE_MS = 10_000;
/** The wait between two tries of the submit when the time is up (spec 14.7, step 4). */
export const TIME_UP_RETRY_MS = 1_000;
/** The wait between two session tests while the student is signed out (spec 14.6). */
export const SIGNED_OUT_PROBE_MS = 30_000;

export type QuestionValue = { optionIds: string[]; flagged: boolean };

/** The save state of one question. */
export type SyncEntry = {
  /** The local value: what the student sees. */
  value: QuestionValue;
  /** +1 at each local change. */
  version: number;
  /** The version that a successful request carried. Never higher than `version`. */
  confirmed: number;
  /** The version of the one save request that runs for this question, or null. */
  inFlight: number | null;
  /** The sequence number of the last local change or confirmation. */
  touched: number;
};

/** A question is confirmed if a request for it was successful and it did not change after that. */
export function isConfirmed(entry: SyncEntry): boolean {
  return entry.confirmed === entry.version;
}

/** The wait before try number `failures + 1`: 1, 2, 4, 8, then each 30 seconds (spec 14.6). */
export function backoffDelayMs(failures: number): number {
  if (failures <= 0) return 0;
  return failures <= 4 ? 1000 * 2 ** (failures - 1) : 30_000;
}

/** The value of a question in a state answer of the server. A question with no entry is not answered. */
export function serverValueOf(
  server: { answers: Record<string, string[]>; flags: string[] },
  questionId: string,
): QuestionValue {
  const optionIds = Object.hasOwn(server.answers, questionId) ? server.answers[questionId] : [];
  return {
    optionIds: Array.isArray(optionIds) ? optionIds : [],
    flagged: server.flags.includes(questionId),
  };
}

/**
 * The merge of a state answer with the local answers (spec 14.11): the values
 * of the server, with the local values that are not confirmed on top.
 * `requestSeq` is the sequence number when the state request started: a
 * question that changed or got its confirmation after it keeps its local
 * value, because the answer of the server can be older than that. Returns
 * only the questions whose value changes.
 */
export function valuesToTake(
  entries: Record<string, SyncEntry>,
  server: { answers: Record<string, string[]>; flags: string[] },
  requestSeq: number,
): Record<string, QuestionValue> {
  const result: Record<string, QuestionValue> = {};
  for (const [questionId, entry] of Object.entries(entries)) {
    if (!isConfirmed(entry) || entry.inFlight !== null || entry.touched > requestSeq) continue;
    const next = serverValueOf(server, questionId);
    if (!sameValue(entry.value, next)) result[questionId] = next;
  }
  return result;
}

export function sameValue(a: QuestionValue, b: QuestionValue): boolean {
  if (a.flagged !== b.flagged || a.optionIds.length !== b.optionIds.length) return false;
  const set = new Set(a.optionIds);
  return b.optionIds.every((id) => set.has(id));
}

/** The body of a submit: only the answers that the server did not confirm (spec 14.8). */
export function unconfirmedAnswers(entries: Record<string, SyncEntry>): AnswerInput[] {
  return Object.entries(entries)
    .filter(([, entry]) => !isConfirmed(entry))
    .map(([questionId, entry]) => ({
      questionId,
      optionIds: entry.value.optionIds,
      flagged: entry.value.flagged,
    }));
}

/** The new selection after a press on an option. A press on the selected single choice option removes the answer. */
export function toggleOption(
  type: "single_choice" | "multiple_choice",
  selected: string[],
  optionId: string,
): string[] {
  if (type === "single_choice") return selected.length === 1 && selected[0] === optionId ? [] : [optionId];
  return selected.includes(optionId) ? selected.filter((id) => id !== optionId) : [...selected, optionId];
}
