import type { AuthInfo } from "@modelcontextprotocol/server";
import { createMcpHandler, withMcpAuth } from "mcp-handler";
import { bearerMatches } from "@/lib/bearer";
import { env } from "@/lib/env";
import { registerExamTools } from "@/lib/mcp/exam-tools";
import { appOrigin, originAllowed } from "@/lib/origin";

// The admin MCP server (spec 12): Streamable HTTP with no session. The file
// exports only POST, thus Next.js answers the other methods with the status
// 405. mcp-handler serves each request it gets, at the path of this file.

export const maxDuration = 60;

// The SDK has a limit of 4 MiB for a body (spec 12.6), but mcp-handler gives
// it a body that it already read, and then the SDK does not apply its limit.
const MAX_BODY_BYTES = 4 * 1024 * 1024;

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
  const origin = appOrigin(request, env.BETTER_AUTH_URL);

  // A new handler for each request: the tools get the origin of this request.
  const mcpHandler = createMcpHandler((server) => registerExamTools(server, { origin }), {
    serverInfo: { name: "examinatooooor", version: "0.1.0" },
    capabilities: { tools: { listChanged: false } },
    maxSubscriptions: 0,
  });
  const handler = (authorized: Request) => {
    const length = Number(authorized.headers.get("content-length"));
    if (length > MAX_BODY_BYTES) {
      return Response.json({ error: "The body of the request is larger than 4 MiB." }, { status: 413 });
    }
    return mcpHandler(authorized);
  };

  // resourceUrl: the challenge of a 401 does not take the host from a forwarded header.
  const response = await withMcpAuth(handler, verifyToken, { required: true, resourceUrl: origin })(request);
  return response.status === 401 ? plainBearerChallenge(response) : response;
}

// The 401 of withMcpAuth names a resource_metadata page of OAuth that this app does not serve,
// thus an agent with an incorrect token can start an OAuth discovery. Spec 12.2: the 401 has
// exactly `WWW-Authenticate: Bearer`.
function plainBearerChallenge(response: Response): Response {
  const headers = new Headers(response.headers);
  headers.set("WWW-Authenticate", "Bearer");
  return new Response(response.body, { status: 401, statusText: response.statusText, headers });
}
