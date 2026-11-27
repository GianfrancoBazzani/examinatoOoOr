import { QUESTION_TYPES, type Question } from "@/lib/exam/types";

// The text of the copy button (spec 16.1 and 16.2). The prompt, the options,
// and the explanation keep their Markdown source. The type of the question
// gives the option list and the answer lines. No line break at the end.
export function questionMarkdown(input: {
  examTitle: string;
  number: number;
  questionCount: number;
  question: Question;
  selected: string[];
}): string {
  const { examTitle, number, questionCount, question, selected } = input;
  const typeParts = QUESTION_TYPES[question.type];
  const blocks = [
    `# ${examTitle}: question ${number} of ${questionCount}`,
    question.prompt,
    typeParts.instruction,
    typeParts.markdownAnswerLines(question, selected),
  ];
  // An explanation of only spaces has no line.
  const explanation = question.explanation?.trim();
  if (explanation) blocks.push(`**Explanation:** ${explanation}`);
  return blocks.join("\n\n");
}
