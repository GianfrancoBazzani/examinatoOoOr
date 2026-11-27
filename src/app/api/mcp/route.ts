import type { AuthInfo } from "@modelcontextprotocol/server";
import { createMcpHandler, withMcpAuth } from "mcp-handler";
import { bearerMatches } from "@/lib/bearer";
import { env } from "@/lib/env";
import { registerExamTools } from "@/lib/mcp/exam-tools";
import { registerSupportTools } from "@/lib/mcp/support-tools";
import { appOrigin, originAllowed } from "@/lib/origin";

// The admin MCP server (spec 12): Streamable HTTP with no session. The file
// exports only POST, thus Next.js answers the other methods with the status
// 405. mcp-handler serves each request it gets, at the path of this file.

export const maxDuration = 60;

// The SDK has a limit of 4 MiB for a body (spec 12.6), but mcp-handler gives
// it a body that it already read, and then the SDK does not apply its limit.
// A Content-Length above 4 MiB is refused. A request with no Content-Length
// (HTTP/2, chunked, or a proxy that removes it) is permitted: the package reads
// the body itself, and Vercel limits a body to 4.5 MB.
const MAX_BODY_BYTES = 4 * 1024 * 1024;
const CONTENT_LENGTH = /^\d+$/;

// The AuthInfo never contains the token: the package can give it to the tools.
const OWNER: AuthInfo = { token: "owner", clientId: "owner", scopes: [] };

/** Never throws: mcp-handler writes a thrown error to the log. */
function verifyToken(request: Request): AuthInfo | undefined {
  return bearerMatches(request.headers.get("authorization"), env.MCP_ADMIN_TOKEN, 32) ? OWNER : undefined;
}

export async function POST(request: Request): Promise<Response> {
  if (!originAllowed(request, env.BETTER_AUTH_URL, true)) {
    return Response.json({ error: "The Origin header is not the origin of the app." }, { status: 403 });
  }
  // A new handler for each request: the tools get the origin of this request.
  const origin = appOrigin(request, env.BETTER_AUTH_URL);
  // Eight tools: seven for the exams, and the reset link. Keep `verboseLogs`
  // off: with it, the result of a tool (a reset link) goes to the log.
  const mcpHandler = createMcpHandler(
    (server) => {
      registerExamTools(server, { origin });
      registerSupportTools(server, { origin });
    },
    {
      serverInfo: { name: "examinatooooor", version: "0.1.0" },
      capabilities: { tools: { listChanged: false } },
      maxSubscriptions: 0,
    },
  );
  // Runs after the token check.
  const handler = (authorized: Request) => {
    const length = authorized.headers.get("content-length");
    if (length !== null && CONTENT_LENGTH.test(length) && Number(length) > MAX_BODY_BYTES) {
      return Response.json({ error: "The body of the request is larger than 4 MiB." }, { status: 413 });
    }
    return mcpHandler(authorized);
  };

  const response = await withMcpAuth(handler, verifyToken, { required: true })(request);
  return response.status === 401 ? plainBearerChallenge(response) : response;
}

// The 401 of withMcpAuth names a resource_metadata page of OAuth that this app does not serve
// (with a host that it can take from a forwarded header), thus an agent with an incorrect token
// can start an OAuth discovery. Spec 12.2: the 401 has exactly `WWW-Authenticate: Bearer`.
function plainBearerChallenge(response: Response): Response {
  const headers = new Headers(response.headers);
  headers.set("WWW-Authenticate", "Bearer");
  return new Response(response.body, { status: 401, statusText: response.statusText, headers });
}
