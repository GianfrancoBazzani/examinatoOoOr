import type { ConnectionOptions } from "node:tls";

// Pure helpers for the database address. `client.ts` and `drizzle.config.ts`
// both use them, so the TLS rule of spec 20.4 lives in one place.

const LOCAL_HOSTS = new Set(["localhost", "127.0.0.1"]);

export function isLocalDatabaseUrl(url: string): boolean {
  return LOCAL_HOSTS.has(new URL(url).hostname);
}

export type PgConnection = {
  connectionString: string;
  ssl: false | ConnectionOptions;
};

/**
 * A local host gets no TLS. Every other host gets TLS that verifies the
 * server with the CA certificate. The SSL parameters of the address are
 * removed, because `pg` lets them replace the `ssl` option.
 */
export function pgConnection(url: string, caCert: string | undefined): PgConnection {
  if (isLocalDatabaseUrl(url)) {
    return { connectionString: url, ssl: false };
  }
  if (!caCert) {
    throw new Error(
      "Environment variable POSTGRES_CA_CERT is missing or incorrect.",
    );
  }
  const address = new URL(url);
  for (const name of [...address.searchParams.keys()]) {
    if (name.startsWith("ssl") || name === "uselibpqcompat") {
      address.searchParams.delete(name);
    }
  }
  return {
    connectionString: address.toString(),
    ssl: { ca: caCert, rejectUnauthorized: true },
  };
}
