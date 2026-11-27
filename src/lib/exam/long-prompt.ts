/** STYLE 13.4: a question of more than 140 characters uses the body text, not the question text. */
const LONG_PROMPT = 140;

/** True if the prompt is long: the question card shows it in `text-body` with a maximum width of 65 characters. */
export function isLongPrompt(prompt: string): boolean {
  return prompt.length > LONG_PROMPT;
}
