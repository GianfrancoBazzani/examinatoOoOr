import { existsSync } from "node:fs";
import { defineConfig } from "drizzle-kit";
import { pgConnection } from "./src/lib/db/connection";

// Migrations use the session pooler (spec 20.6), never the transaction pooler.
if (existsSync(".env.local")) process.loadEnvFile(".env.local");

const url = process.env.POSTGRES_URL_NON_POOLING;
if (!url) {
  throw new Error(
    "Environment variable POSTGRES_URL_NON_POOLING is missing or incorrect.",
  );
}

const { connectionString, ssl } = pgConnection(
  url,
  process.env.POSTGRES_CA_CERT || undefined,
);

function credentials() {
  if (!ssl) return { url: connectionString };
  // drizzle-kit ignores `ssl` next to `url`, so a TLS connection gives the parts.
  const address = new URL(connectionString);
  return {
    host: address.hostname,
    port: address.port ? Number(address.port) : 5432,
    user: decodeURIComponent(address.username),
    password: decodeURIComponent(address.password),
    database: decodeURIComponent(address.pathname.slice(1)) || "postgres",
    ssl,
  };
}

export default defineConfig({
  schema: "./src/lib/db/schema.ts",
  out: "./drizzle",
  dialect: "postgresql",
  dbCredentials: credentials(),
});
