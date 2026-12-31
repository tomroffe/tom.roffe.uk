import "server-only";
import { drizzle, type NodePgDatabase } from "drizzle-orm/node-postgres";
import { Pool } from "pg";
import * as schema from "./schema";

type Db = NodePgDatabase<typeof schema>;
const store = globalThis as { __db?: Db };

/** Created on first use, so the build and the static pages need no database. */
export function getDb(): Db {
  if (!store.__db) {
    const connectionString = process.env.DATABASE_URL;
    if (!connectionString) throw new Error("DATABASE_URL is not set");
    const pool = new Pool({
      connectionString,
      max: 5,
      connectionTimeoutMillis: 3000,
      query_timeout: 10_000,
    });
    // Without a listener, a dropped idle connection would crash the process.
    pool.on("error", (error) => console.error("Database:", error.message));
    store.__db = drizzle(pool, { schema });
  }
  return store.__db;
}
