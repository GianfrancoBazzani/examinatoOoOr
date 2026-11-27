import "server-only";
import type { z } from "zod";
import { ERROR_STATUS, isUuid, type ApiErrorBody, type ApiErrorCode } from "@/lib/attempt-api";
import { getMutationSession } from "@/lib/auth/session";
import { dbNow } from "@/lib/data/attempts";
import { env } from "@/lib/env";
import { originAllowed } from "@/lib/origin";

// The shared steps of the three endpoints of the runner (spec 14.4). Each
// answer has the time of the database and `Cache-Control: no-store`. The
// handlers never redirect: the runner reads the code of each error.

export type AttemptParams = { params: Promise<{ attemptId: string }> };

/** JSON with no cache. */
export function apiJson(body: object, status = 200): Response {
  return Response.json(body, { status, headers: { "Cache-Control": "no-store" } });
}

/** An error of spec 14.4, with the status of ERROR_STATUS. */
export function apiError(code: ApiErrorCode, serverTime: string, resultsUrl?: string): Response {
  const body: ApiErrorBody =
    resultsUrl === undefined ? { code, serverTime } : { code, resultsUrl, serverTime };
  return apiJson(body, ERROR_STATUS[code]);
}

/** An error with the current time of the database: for the checks before the data access layer. */
async function apiErrorNow(code: ApiErrorCode): Promise<Response> {
  return apiError(code, await dbNow());
}

/**
 * Step 1 of a POST endpoint: the `Origin` header is the origin of the app (a
 * request with no `Origin` header is refused), and the body is JSON. A
 * parameter of the media type, such as `; charset=utf-8`, is permitted.
 * Returns the error, or null.
 */
export async function refuseForeignPost(request: Request): Promise<Response | null> {
  const mediaType = request.headers.get("content-type")?.split(";")[0].trim().toLowerCase();
  if (!originAllowed(request, env.BETTER_AUTH_URL, false) || mediaType !== "application/json") {
    return apiErrorNow("invalid");
  }
  return null;
}

/**
 * Steps 2 and 3: the user id of the session and an attempt id that is a uuid.
 * Returns the error as a Response. The session is read first, thus a handler
 * runs at request time.
 */
export async function attemptCaller(
  params: AttemptParams["params"],
): Promise<{ userId: string; attemptId: string } | Response> {
  const session = await getMutationSession();
  if (!session) return apiErrorNow("signed_out");
  const { attemptId } = await params;
  if (!isUuid(attemptId)) return apiErrorNow("not_found");
  return { userId: session.user.id, attemptId };
}

/** The largest body of a POST endpoint, in bytes: 256 KB. */
const MAX_BODY_BYTES = 262_144;

/**
 * The text of the body, or null when it has more than 256 KB or the read
 * fails. It reads the stream and stops at the limit, thus a body with no
 * `Content-Length` (HTTP/2, HTTP/3, chunked, or a proxy that removes the
 * header) is also limited.
 */
async function readLimitedText(request: Request): Promise<string | null> {
  if (!request.body) return "";
  const reader = request.body.getReader();
  const chunks: Uint8Array[] = [];
  let size = 0;
  try {
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      size += value.byteLength;
      if (size > MAX_BODY_BYTES) {
        await reader.cancel().catch(() => {});
        return null;
      }
      chunks.push(value);
    }
  } catch {
    return null;
  }
  const bytes = new Uint8Array(size);
  let offset = 0;
  for (const chunk of chunks) {
    bytes.set(chunk, offset);
    offset += chunk.byteLength;
  }
  return new TextDecoder().decode(bytes);
}

/**
 * Step 4: the body as the schema wants it, or the error `invalid`. A body that
 * is not JSON is `invalid`. A `Content-Length` above 256 KB is `invalid` before
 * the body is read. A request with no `Content-Length` is permitted: the read
 * stops with `invalid` when the body goes above 256 KB.
 */
export async function readBody<T>(
  request: Request,
  schema: z.ZodType<T>,
): Promise<{ data: T } | Response> {
  const length = request.headers.get("content-length")?.trim();
  if (length !== undefined && (!/^\d+$/.test(length) || Number(length) > MAX_BODY_BYTES)) {
    return apiErrorNow("invalid");
  }
  const text = await readLimitedText(request);
  if (text === null) return apiErrorNow("invalid");
  let value: unknown;
  try {
    value = JSON.parse(text);
  } catch {
    return apiErrorNow("invalid");
  }
  const parsed = schema.safeParse(value);
  return parsed.success ? { data: parsed.data } : apiErrorNow("invalid");
}
