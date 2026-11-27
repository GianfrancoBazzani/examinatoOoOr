import { resultsPath, type StateBody } from "@/lib/attempt-api";
import { apiError, apiJson, attemptCaller, type AttemptParams } from "@/lib/attempt-route";
import { getAttemptState } from "@/lib/data/attempts";

// The state of an attempt for the runner (spec 14.4): the deadline, the saved
// answers and flags, and the time of the database. The handler reads the
// session (the cookies) first, thus it runs at request time.

export async function GET(_request: Request, { params }: AttemptParams): Promise<Response> {
  const caller = await attemptCaller(params);
  if (caller instanceof Response) return caller;

  const result = await getAttemptState(caller.userId, caller.attemptId);
  switch (result.kind) {
    case "in_progress": {
      const body: StateBody = {
        deadlineAt: result.deadlineAt,
        answers: result.answers,
        flags: result.flags,
        serverTime: result.serverTime,
      };
      return apiJson(body);
    }
    case "finished":
      return apiError("finished", result.serverTime, resultsPath(result.slug, caller.attemptId));
    case "not_found":
      return apiError("not_found", result.serverTime);
  }
}
