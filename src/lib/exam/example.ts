// The example document of spec 8.1, with no change. It is frozen at each level,
// thus code that wants to change it must make a copy first (structuredClone).

function deepFreeze<T>(value: T): T {
  if (value && typeof value === "object") {
    for (const child of Object.values(value)) deepFreeze(child);
    Object.freeze(value);
  }
  return value;
}

export const EXAMPLE_EXAM: unknown = deepFreeze({
  schemaVersion: 1,
  slug: "biology-unit-3",
  title: "Biology · Unit 3",
  description: "Cells, energy, and membranes.",
  language: "en",
  timeLimitMinutes: 60,
  passMarkPercent: 60,
  maxAttempts: 3,
  questions: [
    {
      id: "atp-organelle",
      type: "single_choice",
      prompt: "Which organelle makes most of the ATP in a eukaryotic cell?",
      options: [
        { id: "a", text: "The nucleus" },
        { id: "b", text: "The mitochondrion", correct: true },
        { id: "c", text: "The Golgi apparatus" },
        { id: "d", text: "The ribosome" },
      ],
      points: 1,
      explanation:
        "The inner membrane of the mitochondrion makes ATP by oxidative phosphorylation.",
    },
    {
      id: "nucleic-acids",
      type: "multiple_choice",
      prompt: "Which of these molecules are nucleic acids?",
      options: [
        { id: "a", text: "DNA", correct: true },
        { id: "b", text: "RNA", correct: true },
        { id: "c", text: "Glucose" },
      ],
      points: 2,
    },
  ],
});
