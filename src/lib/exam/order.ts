// The order rule of spec 17.2. It selects the best attempt of a student and
// gives the order of the leaderboard.

export type RankedResult = {
  scorePoints: number;
  maxPoints: number;
  durationSeconds: number;
  finishedAt: string;
};

// Negative if a is first. The scores are compared as fractions with integers
// (a.points / a.max against b.points / b.max, multiplied across): no division
// and no decimal number, thus no loss of precision.
export function compareResults(a: RankedResult, b: RankedResult): number {
  const scoreA = a.scorePoints * b.maxPoints;
  const scoreB = b.scorePoints * a.maxPoints;
  if (scoreA !== scoreB) return scoreB - scoreA; // the higher score is first
  if (a.durationSeconds !== b.durationSeconds) return a.durationSeconds - b.durationSeconds;
  return Date.parse(a.finishedAt) - Date.parse(b.finishedAt); // the earlier end time is first
}

export function bestResult<T extends RankedResult>(results: readonly T[]): T | null {
  let best: T | null = null;
  for (const result of results) {
    if (best === null || compareResults(result, best) < 0) best = result;
  }
  return best;
}
