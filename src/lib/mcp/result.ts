// The results of the MCP tools (spec 12.3): each result has structuredContent
// and one text block with the same data as JSON.

type ToolResult = {
  structuredContent: Record<string, unknown>;
  content: [{ type: "text"; text: string }];
};

export function toolResult(data: Record<string, unknown>): ToolResult {
  return { structuredContent: data, content: [{ type: "text", text: JSON.stringify(data) }] };
}

/**
 * An error that the agent can correct. structuredContent is
 * `{ error: message, ...data }`. The text block is the message, then an empty
 * line, then the same data as JSON.
 */
export function toolError(
  message: string,
  data: Record<string, unknown> = {},
): ToolResult & { isError: true } {
  const text = Object.keys(data).length > 0 ? `${message}\n\n${JSON.stringify(data)}` : message;
  return {
    structuredContent: { error: message, ...data },
    content: [{ type: "text", text }],
    isError: true,
  };
}

/**
 * One log line of JSON for each tool call: the tool, the slug, the result, and
 * the duration. Never give it the token, an exam document, or a reset link.
 */
export function logToolCall(entry: {
  tool: string;
  slug?: string;
  ok: boolean;
  ms: number;
  /** Only for an unexpected error: fixed, safe fields, never the message of the error. */
  error?: "unexpected";
  errorName?: string;
  errorCode?: string;
}): void {
  console.log(
    JSON.stringify({
      event: "mcp_tool_call",
      tool: entry.tool,
      slug: entry.slug,
      ok: entry.ok,
      ms: entry.ms,
      error: entry.error,
      errorName: entry.errorName,
      errorCode: entry.errorCode,
    }),
  );
}

/**
 * Runs the body of a tool and writes its log line in `finally`. An unexpected
 * error gives a short error result. The slug is the only argument that goes to
 * the log: never give it an email address, a reset link, or a token.
 */
export async function logged(
  tool: string,
  slug: string | undefined,
  body: () => Promise<ToolResult>,
): Promise<ToolResult> {
  const started = performance.now();
  let result: ToolResult | undefined;
  let failure: UnexpectedError | undefined;
  try {
    result = await body();
  } catch (error) {
    // The message of a database error can contain the document or an email
    // address: it goes neither to the log nor to the agent. The log gets only
    // fixed fields.
    failure = unexpectedError(error);
    result = toolError("The server could not complete the call. Nothing is changed. Try again later.");
  } finally {
    logToolCall({
      tool,
      slug,
      ok: result !== undefined && !("isError" in result),
      ms: Math.round(performance.now() - started),
      ...failure,
    });
  }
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
