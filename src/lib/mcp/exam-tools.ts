import "server-only";
import type { McpServer } from "@modelcontextprotocol/server";
import { z } from "zod";
import {
  adminCreateExam,
  adminDeleteExam,
  adminGetExam,
  adminListExams,
  adminReplaceExam,
  adminSetExamStatus,
} from "@/lib/data/admin-exams";
import { EXAMPLE_EXAM } from "@/lib/exam/example";
import { EXAM_RULES_TEXT, examJsonSchema, parseExamDocument, type ExamError } from "@/lib/exam/schema";
import { EXAM_STATUSES } from "@/lib/exam/status";
import { plural } from "@/lib/format";
import { logToolCall, toolError, toolResult } from "@/lib/mcp/result";

// The seven exam tools of the admin MCP server (spec 12.3 and 12.4). Each call
// writes one log line with the tool, the slug, the result, and the duration.
// The line never contains the token or an exam document.

type ToolResult = ReturnType<typeof toolResult>;

const statusSchema = z.enum(EXAM_STATUSES);

const slugInput = z
  .string()
  .min(1)
  .max(64)
  .describe("The slug of the exam. list_exams gives the slugs.");

// An open object: the handler validates it with the full schema (spec 12.3).
const examInput = z
  .record(z.string(), z.unknown())
  .describe("The full exam document. get_exam_schema gives its JSON Schema, its rules, and an example.");

const urlOutput = z.string().describe("The address of the exam page for students.");
const documentOutput = z.record(z.string(), z.unknown());

const PERMITTED_CHANGES = "draft to published, published to archived, and archived to published";

function unknownSlug(slug: string): ToolResult {
  return toolError(`No exam has the slug ${slug}. Call list_exams to see the slugs.`);
}

function documentErrors(errors: ExamError[], tool: "create_exam" | "replace_exam"): ToolResult {
  const count = errors.length === 1 ? "1 error" : `${errors.length} errors`;
  const lines = errors.map((error) => `${error.path}: ${error.message}`).join("\n");
  return toolError(
    `The exam document has ${count}. Nothing is stored. Correct the document and call ${tool} again.\n${lines}`,
    { errors },
  );
}

/** Runs the tool body and writes its log line. An unexpected error gives a short error result. */
async function logged(tool: string, slug: string | undefined, body: () => Promise<ToolResult>) {
  const started = performance.now();
  let result: ToolResult;
  let failure: UnexpectedError | undefined;
  try {
    result = await body();
  } catch (error) {
    // The message of a database error can contain the document: it goes
    // neither to the log nor to the agent. The log gets only fixed fields.
    failure = unexpectedError(error);
    result = toolError("The server could not complete the call. Nothing is changed. Try again later.");
  }
  logToolCall({
    tool,
    slug,
    ok: !("isError" in result),
    ms: Math.round(performance.now() - started),
    ...failure,
  });
  return result;
}

type UnexpectedError = { error: "unexpected"; errorName: string; errorCode?: string };

/** The safe fields of a thrown value: its name and the Postgres code of it or of its cause. Never the message. */
function unexpectedError(thrown: unknown): UnexpectedError {
  const errorName = thrown instanceof Error ? thrown.name : typeof thrown;
  let errorCode: string | undefined;
  for (let current = thrown, depth = 0; current && depth < 3 && !errorCode; depth++) {
    if (typeof current !== "object") break;
    const code = (current as { code?: unknown }).code;
    // A Postgres SQLSTATE has five characters, for example "23505" or "57P01".
    if (typeof code === "string" && /^[0-9A-Z]{5}$/.test(code)) errorCode = code;
    current = (current as { cause?: unknown }).cause;
  }
  return { error: "unexpected", errorName: errorName.slice(0, 64), ...(errorCode ? { errorCode } : {}) };
}

/** The slug that the agent sent in a document, for the log line only. */
function documentSlug(exam: Record<string, unknown>): string | undefined {
  return typeof exam.slug === "string" ? exam.slug.slice(0, 64) : undefined;
}

export function registerExamTools(server: McpServer, context: { origin: string }): void {
  const examUrl = (slug: string) => `${context.origin}/exams/${slug}`;

  server.registerTool(
    "get_exam_schema",
    {
      title: "Get the exam schema",
      description:
        "Returns the JSON Schema of the exam document, the rules of the document and of its Markdown as text, and one example document. Read it before you write a document for create_exam or replace_exam.",
      inputSchema: z.object({}),
      outputSchema: z.object({
        schema: documentOutput,
        rules: z.string(),
        example: documentOutput,
      }),
      annotations: { readOnlyHint: true },
    },
    () =>
      logged("get_exam_schema", undefined, async () =>
        toolResult({
          schema: examJsonSchema() as Record<string, unknown>,
          rules: EXAM_RULES_TEXT,
          example: EXAMPLE_EXAM as Record<string, unknown>,
        }),
      ),
  );

  server.registerTool(
    "list_exams",
    {
      title: "List the exams",
      description:
        "Returns the exams, last changed first, a maximum of 200: for each exam the slug, title, status, version, number of questions, time limit, number of attempts, number of leaderboard entries, date of the last change, and URL. `complete` is false if there are more exams. Use get_exam to read the document of one exam.",
      inputSchema: z.object({
        status: statusSchema.optional().describe("Only the exams with this status. Omit it for all exams."),
      }),
      outputSchema: z.object({
        exams: z.array(
          z.object({
            slug: z.string(),
            title: z.string(),
            status: statusSchema,
            version: z.int(),
            questionCount: z.int(),
            timeLimitMinutes: z.int().nullable(),
            attemptCount: z.int(),
            leaderboardEntryCount: z.int(),
            updatedAt: z.string(),
            url: urlOutput,
          }),
        ),
        complete: z.boolean(),
      }),
      annotations: { readOnlyHint: true },
    },
    ({ status }) =>
      logged("list_exams", undefined, async () => {
        const { exams, complete } = await adminListExams(status);
        return toolResult({
          exams: exams.map((exam) => ({ ...exam, url: examUrl(exam.slug) })),
          complete,
        });
      }),
  );

  server.registerTool(
    "get_exam",
    {
      title: "Get an exam",
      description:
        "Returns the status, the current version, the URL, and the current exam document of one exam, with the answer key. To change the document, edit it and send the full document to replace_exam.",
      inputSchema: z.object({ slug: slugInput }),
      outputSchema: z.object({
        slug: z.string(),
        status: statusSchema,
        version: z.int(),
        url: urlOutput,
        exam: documentOutput,
      }),
      annotations: { readOnlyHint: true },
    },
    ({ slug }) =>
      logged("get_exam", slug, async () => {
        const found = await adminGetExam(slug);
        if (!found) return unknownSlug(slug);
        return toolResult({
          slug,
          status: found.status,
          version: found.version,
          url: examUrl(slug),
          exam: found.document,
        });
      }),
  );

  server.registerTool(
    "create_exam",
    {
      title: "Create an exam",
      description:
        'Validates the exam document and stores it as version 1 of a new exam. Returns the slug, the version, the status, and the URL. If the document has errors, it stores nothing and returns all errors, each with its path. The default status is "published": students see the exam immediately. With "draft", students cannot see it until set_exam_status changes its status to "published". To change an exam that exists, use replace_exam. Call get_exam_schema first for the format.',
      inputSchema: z.object({
        exam: examInput,
        status: z
          .enum(["published", "draft"])
          .default("published")
          .describe('"published" (default) shows the exam to students. "draft" hides it.'),
      }),
      outputSchema: z.object({
        slug: z.string(),
        version: z.int(),
        status: statusSchema,
        url: urlOutput,
        note: z.string().optional(),
      }),
    },
    ({ exam, status }) =>
      logged("create_exam", documentSlug(exam), async () => {
        const parsed = parseExamDocument(exam);
        if (!parsed.ok) return documentErrors(parsed.errors, "create_exam");
        const slug = parsed.document.slug;

        const created = await adminCreateExam(parsed.document, status);
        if (!created.ok) {
          return toolError(
            `An exam with the slug ${slug} exists already. To change that exam, call replace_exam with the slug ${slug}. To make a new exam, use a different slug.`,
          );
        }
        return toolResult({
          slug,
          version: created.version,
          status: created.status,
          url: examUrl(slug),
          ...(created.status === "draft"
            ? {
                note: 'The status is "draft": students cannot see the exam until its status is "published". Call set_exam_status with the status "published" to show it.',
              }
            : {}),
        });
      }),
  );

  server.registerTool(
    "replace_exam",
    {
      title: "Replace an exam",
      description:
        "Validates the full exam document and stores it as the new version of the exam. The full document replaces the current document: get_exam gives the current document. The slug in the document must be equal to the slug argument. Returns the slug, the version, `changed`, and the URL. If the document is equal to the current document, no new version is made. If the document has errors, it stores nothing and returns all errors, each with its path. Attempts in progress and finished attempts keep their version. To make a new exam, use create_exam.",
      inputSchema: z.object({ slug: slugInput, exam: examInput }),
      outputSchema: z.object({
        slug: z.string(),
        version: z.int(),
        changed: z.boolean(),
        url: urlOutput,
        note: z.string().optional(),
      }),
    },
    ({ slug, exam }) =>
      logged("replace_exam", slug, async () => {
        const parsed = parseExamDocument(exam);
        if (!parsed.ok) return documentErrors(parsed.errors, "replace_exam");
        if (parsed.document.slug !== slug) {
          return toolError(
            `The slug argument is ${slug}, but the slug of the document is ${parsed.document.slug}. The slug of an exam cannot change. Use the same slug in the argument and in the document. To make a new exam with a different slug, call create_exam.`,
          );
        }

        const replaced = await adminReplaceExam(slug, parsed.document);
        if (!replaced.ok) return unknownSlug(slug);
        return toolResult({
          slug,
          version: replaced.version,
          changed: replaced.changed,
          url: examUrl(slug),
          ...(replaced.changed
            ? {}
            : {
                note: `The document is equal to the current document. No new version was made: the current version is still ${replaced.version}.`,
              }),
        });
      }),
  );

  server.registerTool(
    "set_exam_status",
    {
      title: "Set the status of an exam",
      description: `Changes the status of an exam. Returns the slug and the status. The permitted changes are ${PERMITTED_CHANGES}. "published" shows the exam to students. "archived" closes it: no new attempts, but students keep their results. A change of status makes no new version. To remove an exam with its results, use delete_exam.`,
      inputSchema: z.object({
        slug: slugInput,
        status: statusSchema.describe("The new status."),
      }),
      outputSchema: z.object({ slug: z.string(), status: statusSchema }),
    },
    ({ slug, status }) =>
      logged("set_exam_status", slug, async () => {
        const changed = await adminSetExamStatus(slug, status);
        if (!changed.ok) {
          if (changed.reason === "not_found") return unknownSlug(slug);
          return toolError(
            `The status of ${slug} cannot change from ${changed.from} to ${status}. The permitted changes are ${PERMITTED_CHANGES}.`,
            { status: changed.from },
          );
        }
        return toolResult({ slug, status: changed.status });
      }),
  );

  server.registerTool(
    "delete_exam",
    {
      title: "Delete an exam",
      description:
        "Deletes the exam with all its versions, attempts, and leaderboard entries. It cannot be undone. Returns the numbers of deleted versions, attempts, and leaderboard entries. If the exam has attempts, confirmAttemptCount must be equal to the number of attempts: without it, the tool deletes nothing and gives the number. To hide an exam and keep the results, use set_exam_status with the status \"archived\".",
      inputSchema: z.object({
        slug: slugInput,
        confirmAttemptCount: z
          .int()
          .min(0)
          .optional()
          .describe("The number of attempts of the exam. Necessary only if the exam has attempts."),
      }),
      outputSchema: z.object({
        slug: z.string(),
        deletedVersions: z.int(),
        deletedAttempts: z.int(),
        deletedLeaderboardEntries: z.int(),
      }),
      annotations: { destructiveHint: true },
    },
    ({ slug, confirmAttemptCount }) =>
      logged("delete_exam", slug, async () => {
        const deleted = await adminDeleteExam(slug, confirmAttemptCount);
        if (!deleted.ok) {
          if (deleted.reason === "not_found") return unknownSlug(slug);
          return toolError(
            `The exam ${slug} has ${plural(deleted.attemptCount, "attempt", "attempts")}. Nothing is deleted. To delete the exam with its attempts and leaderboard entries, call delete_exam again with confirmAttemptCount: ${deleted.attemptCount}. The deletion cannot be undone. To hide the exam and keep the results, call set_exam_status with the status "archived".`,
            { attemptCount: deleted.attemptCount },
          );
        }
        return toolResult({
          slug,
          deletedVersions: deleted.versions,
          deletedAttempts: deleted.attempts,
          deletedLeaderboardEntries: deleted.leaderboardEntries,
        });
      }),
  );
}
