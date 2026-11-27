import { resultsPath, submitBodySchema, type SubmitBody } from "@/lib/attempt-api";
import {
  apiError,
  apiJson,
  attemptCaller,
  readBody,
  refuseForeignPost,
  type AttemptParams,
} from "@/lib/attempt-route";
import { finishAttempt } from "@/lib/data/attempts";

// The finish of an attempt with the answers that the server did not confirm
// (spec 14.4 and 14.8). A finished attempt does not change: the code `finished`.

export async function POST(request: Request, { params }: AttemptParams): Promise<Response> {
  const refused = await refuseForeignPost(request);
  if (refused) return refused;
  const caller = await attemptCaller(params);
  if (caller instanceof Response) return caller;
  const input = await readBody(request, submitBodySchema);
  if (input instanceof Response) return input;

  const result = await finishAttempt(caller.userId, caller.attemptId, input.data.answers);
  switch (result.kind) {
    case "finished_now": {
      const body: SubmitBody = {
        resultsUrl: resultsPath(result.slug, caller.attemptId),
        serverTime: result.serverTime,
      };
      return apiJson(body);
    }
    case "already_finished":
      return apiError("finished", result.serverTime, resultsPath(result.slug, caller.attemptId));
    case "invalid":
    case "not_found":
      return apiError(result.kind, result.serverTime);
  }
}
