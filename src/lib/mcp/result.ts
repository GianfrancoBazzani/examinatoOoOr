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
