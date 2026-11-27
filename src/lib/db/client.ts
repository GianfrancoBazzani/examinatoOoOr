import { attachDatabasePool } from "@vercel/functions";
import { drizzle, type NodePgDatabase } from "drizzle-orm/node-postgres";
import pg from "pg";
import { env } from "../env";
import { pgConnection } from "./connection";
import * as schema from "./schema";

// Only server files import this file. It does not import "server-only",
// because the command line tools of Better Auth and Drizzle load it.
//
// The transaction pooler of Supabase keeps no session (spec 20.4): do not use
// named prepared statements, SET, LISTEN, or advisory locks.

export const pool = new pg.Pool({
  ...pgConnection(env.POSTGRES_URL, env.POSTGRES_CA_CERT),
  max: 3,
  idleTimeoutMillis: 5000,
});
attachDatabasePool(pool);

export const db: NodePgDatabase<typeof schema> = drizzle(pool, { schema });

export type Tx = Parameters<Parameters<typeof db.transaction>[0]>[0];
