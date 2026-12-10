import { Pool } from "pg";
import { drizzle, type NodePgDatabase } from "drizzle-orm/node-postgres";
import { env } from "@/env";
import * as schema from "./schema";

export type DB = NodePgDatabase<typeof schema>;

/**
 * Standard Postgres (TCP, port 5432) connection to Neon through the pooled URL.
 * Works on any network; the Neon HTTP driver needs an extra API hostname that some
 * DNS providers fail to resolve.
 */
/** SSL is set below (full certificate check), so drop sslmode/channel_binding from the URL; pg warns about them. */
function withoutSslParams(url: string) {
  try {
    const u = new URL(url);
    u.searchParams.delete("sslmode");
    u.searchParams.delete("channel_binding");
    return u.toString();
  } catch {
    return url;
  }
}

const globalForDb = globalThis as unknown as { _mebDb?: DB; _mebPool?: Pool };

export function getDb(): DB {
  if (!globalForDb._mebDb) {
    const pool = new Pool({
      connectionString: withoutSslParams(env.databaseUrl),
      ssl: { rejectUnauthorized: true },
      max: 5,
      idleTimeoutMillis: 30_000,
      connectionTimeoutMillis: 15_000,
    });
    globalForDb._mebPool = pool;
    globalForDb._mebDb = drizzle(pool, { schema });
  }
  return globalForDb._mebDb;
}

export const db = new Proxy({} as DB, {
  get(_t, prop) {
    return Reflect.get(getDb() as object, prop);
  },
});

/** Lets scripts exit cleanly. */
export async function closeDb() {
  await globalForDb._mebPool?.end();
}

export { schema };
