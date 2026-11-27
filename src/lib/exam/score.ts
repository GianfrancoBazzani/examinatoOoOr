import type { ExamDocument } from "@/lib/exam/schema";
import { QUESTION_TYPES, type Question } from "@/lib/exam/types";

// The score rules of spec 15.1. Integers only: the percent and the pass mark
// use no number with a decimal point.

export type Answers = Record<string, string[]>; // question id gives the selected option ids
export type QuestionResult = "correct" | "incorrect" | "not_answered";

export type ScoreResult = {
  scorePoints: number;
  maxPoints: number;
  correctCount: number;
  answeredCount: number;
  passed: boolean;
  results: QuestionResult[]; // one result for each question, in the order of the document
};

// An answer with zero options is "not answered". The type of the question
// gives the rule of the points. The stored answers come from `jsonb`: a value
// that is not an array (for example the text "ab" or a number) also counts as
// "not answered", thus it never gives points and never throws.
export function questionResult(question: Question, selected: unknown): QuestionResult {
  if (!Array.isArray(selected) || selected.length === 0) return "not_answered";
  return QUESTION_TYPES[question.type].isCorrect(question, selected) ? "correct" : "incorrect";
}

export function scoreAttempt(document: ExamDocument, answers: Answers): ScoreResult {
  let scorePoints = 0;
  let maxPoints = 0;
  let correctCount = 0;
  let answeredCount = 0;
  const results = document.questions.map((question) => {
    // Object.hasOwn: a question id such as "constructor" finds only a real answer.
    const result = questionResult(
      question,
      Object.hasOwn(answers, question.id) ? answers[question.id] : undefined,
    );
    maxPoints += question.points;
    if (result !== "not_answered") answeredCount += 1;
    if (result === "correct") {
      correctCount += 1;
      scorePoints += question.points;
    }
    return result;
  });
  return {
    scorePoints,
    maxPoints,
    correctCount,
    answeredCount,
    passed: hasPassed(scorePoints, maxPoints, document.passMarkPercent),
    results,
  };
}

// The percent for the UI, always rounded down: only a full score gives 100.
export function percentFloor(points: number, max: number): number {
  return Math.floor((points * 100) / max);
}

export function hasPassed(points: number, max: number, passMarkPercent: number): boolean {
  return points * 100 >= passMarkPercent * max;
}
