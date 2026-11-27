import { bearerMatches } from "@/lib/bearer";
import { runMaintenance } from "@/lib/data/maintenance";
import { env } from "@/lib/env";

// The maintenance job (spec 20.5): it finishes the attempts that are "Time
// ended" and deletes the expired rows of Better Auth. Vercel Schedules calls
// it each hour with `Authorization: Bearer <CRON_SECRET>`. Its queries also
// keep the database active. The handler reads a request header first, thus it runs at request
// time and the build does not run the queries.

export async function GET(request: Request) {
  if (!bearerMatches(request.headers.get("authorization"), env.CRON_SECRET, 16)) {
    return Response.json({ error: "unauthorized" }, { status: 401 });
  }
  const result = await runMaintenance();
  // A task that failed gives the status 500, thus the logs of Vercel show the failed run.
  return Response.json(result, { status: result.failed.length > 0 ? 500 : 200 });
}
