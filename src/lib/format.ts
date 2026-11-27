// Text formats of the app. Pure: no database code and no Next.js code.

/** "1 question", "30 questions". */
export function plural(count: number, singular: string, pluralWord: string): string {
  return `${count} ${count === 1 ? singular : pluralWord}`;
}

/** Seconds in whole minutes, rounded: 3600 gives 60. */
export function wholeMinutes(seconds: number): number {
  return Math.round(seconds / 60);
}

/** A time limit in whole minutes: 3600 gives "60 min". */
export function formatMinutes(seconds: number): string {
  return `${wholeMinutes(seconds)} min`;
}

/** A clock: "42:10" below one hour, "1:02:05" for one hour and more. */
export function formatDuration(seconds: number): string {
  const total = Math.max(0, Math.floor(seconds));
  const hours = Math.floor(total / 3600);
  const minutes = Math.floor((total % 3600) / 60);
  const rest = String(total % 60).padStart(2, "0");
  return hours > 0 ? `${hours}:${String(minutes).padStart(2, "0")}:${rest}` : `${minutes}:${rest}`;
}

/**
 * The initials of a display name, uppercase: "Ana B." gives "AB" (the first
 * and the last word), one word gives its first two letters, and a name with
 * no letter gives "?". Punctuation does not count as a letter.
 */
export function initials(name: string): string {
  const words = name
    .split(/\s+/)
    .map((word) => Array.from(word).filter((char) => /[\p{L}\p{N}]/u.test(char)))
    .filter((letters) => letters.length > 0);
  if (words.length === 0) return "?";
  const letters = words.length === 1 ? words[0].slice(0, 2) : [words[0][0], words[words.length - 1][0]];
  return letters.join("").toUpperCase();
}

/** The meta data of an exam (STYLE 13.1): "30 questions · 60 min", or "30 questions" with no time limit. */
export function examMeta(questionCount: number, timeLimitSeconds: number | null): string {
  const questions = plural(questionCount, "question", "questions");
  return timeLimitSeconds === null ? questions : `${questions} · ${formatMinutes(timeLimitSeconds)}`;
}
