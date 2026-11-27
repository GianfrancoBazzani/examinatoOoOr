import { z } from "zod";
import { isLocalDatabaseUrl } from "./db/connection";

// Only server files import this file. It does not import "server-only",
// because the command line tools of Better Auth and Drizzle load it.

const optionalString = z.string().optional();

const envSchema = z.object({
  POSTGRES_URL: z.url(),
  POSTGRES_URL_NON_POOLING: z.url().optional(),
  POSTGRES_CA_CERT: optionalString,
  BETTER_AUTH_SECRET: z.string().min(32),
  // z.url() also accepts "localhost:3000", "mailto:" and "file:" URLs: their origin is "null".
  BETTER_AUTH_URL: z.url({ protocol: /^https?$/ }).optional(),
  MCP_ADMIN_TOKEN: optionalString,
  CRON_SECRET: optionalString,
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
  const failed = new Set(result.error?.issues.map((issue) => String(issue.path[0])));
  // A database that is not local needs the CA certificate. This check is
  // outside the schema: a refinement of the object does not run when a
  // different variable fails, and the message must name each variable.
  const url = input.POSTGRES_URL;
  if (url && URL.canParse(url) && !isLocalDatabaseUrl(url) && !input.POSTGRES_CA_CERT) {
    failed.add("POSTGRES_CA_CERT");
  }
  if (result.success && failed.size === 0) return result.data;

  throw new Error(
    [...failed]
      .map((name) => `Environment variable ${name} is missing or incorrect.`)
      .join("\n"),
  );
}

export const env: Env = parseEnv(process.env);
