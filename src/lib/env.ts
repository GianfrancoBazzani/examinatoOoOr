import { z } from "zod";
import { isLocalDatabaseUrl } from "./db/connection";

// Only server files import this file. It does not import "server-only",
// because the command line tools of Better Auth and Drizzle load it.

const optionalString = z.string().optional();

const envSchema = z
  .object({
    POSTGRES_URL: z.url(),
    POSTGRES_URL_NON_POOLING: z.url().optional(),
    POSTGRES_CA_CERT: optionalString,
    BETTER_AUTH_SECRET: z.string().min(32),
    BETTER_AUTH_URL: z.url().optional(),
    MCP_ADMIN_TOKEN: optionalString,
    CRON_SECRET: optionalString,
  })
  .superRefine((value, ctx) => {
    if (
      URL.canParse(value.POSTGRES_URL) &&
      !isLocalDatabaseUrl(value.POSTGRES_URL) &&
      !value.POSTGRES_CA_CERT
    ) {
      ctx.addIssue({
        code: "custom",
        path: ["POSTGRES_CA_CERT"],
        message: "Necessary for a database that is not local.",
      });
    }
  });

export type Env = z.infer<typeof envSchema>;

const names = Object.keys(envSchema.shape) as (keyof Env)[];

/** Validates the variables of `source`. An empty string counts as not set. */
export function parseEnv(source: Record<string, string | undefined>): Env {
  const input: Record<string, string | undefined> = {};
  for (const name of names) {
    const value = source[name];
    input[name] = value === "" ? undefined : value;
  }
  const result = envSchema.safeParse(input);
  if (result.success) return result.data;

  const failed = new Set(result.error.issues.map((issue) => String(issue.path[0])));
  throw new Error(
    [...failed]
      .map((name) => `Environment variable ${name} is missing or incorrect.`)
      .join("\n"),
  );
}

export const env: Env = parseEnv(process.env);
