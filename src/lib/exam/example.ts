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

const EXAMPLE_FIELDS = EXAMPLE_EXAM as { questions: unknown[] } & Record<string, unknown>;

/** The example that get_exam_schema gives: EXAMPLE_EXAM and one question with formulas. Frozen. */
export const SCHEMA_EXAMPLE_EXAM: unknown = deepFreeze({
  ...EXAMPLE_FIELDS,
  questions: [
    ...EXAMPLE_FIELDS.questions,
    {
      id: "allele-frequency",
      type: "single_choice",
      prompt:
        "A population is in Hardy-Weinberg equilibrium:\n\n$$\np^2 + 2pq + q^2 = 1\n$$\n\nThe frequency of the allele $a$ is $q = 0.3$. What is the frequency of the genotype $Aa$?",
      options: [
        { id: "a", text: "$2pq = 0.42$", correct: true },
        { id: "b", text: "$q^2 = 0.09$" },
        { id: "c", text: "$p^2 = 0.49$" },
      ],
      points: 1,
      explanation: "$p = 1 - q = 0.7$, thus $2pq = 2 \\times 0.7 \\times 0.3 = 0.42$.",
    },
  ],
});
