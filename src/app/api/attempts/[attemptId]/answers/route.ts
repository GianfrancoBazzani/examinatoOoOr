import { answerInputSchema, resultsPath, type SaveBody } from "@/lib/attempt-api";
import {
  apiError,
  apiJson,
  attemptCaller,
  readBody,
  refuseForeignPost,
  type AttemptParams,
} from "@/lib/attempt-route";
import { saveAnswer } from "@/lib/data/attempts";

// The save of the answer and the flag of one question (spec 14.4 and 14.5).

export async function POST(request: Request, { params }: AttemptParams): Promise<Response> {
  const refused = await refuseForeignPost(request);
  if (refused) return refused;
  const caller = await attemptCaller(params);
  if (caller instanceof Response) return caller;
  const input = await readBody(request, answerInputSchema);
  if (input instanceof Response) return input;

  const result = await saveAnswer(caller.userId, caller.attemptId, input.data);
  switch (result.kind) {
    case "saved": {
      const body: SaveBody = { ok: true, serverTime: result.serverTime };
      return apiJson(body);
    }
    case "finished":
      return apiError("finished", result.serverTime, resultsPath(result.slug, caller.attemptId));
    case "invalid":
    case "not_found":
      return apiError(result.kind, result.serverTime);
  }
}
