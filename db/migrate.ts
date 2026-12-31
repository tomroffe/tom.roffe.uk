import path from "node:path";
import { setTimeout as delay } from "node:timers/promises";
import { drizzle } from "drizzle-orm/node-postgres";
import { migrate } from "drizzle-orm/node-postgres/migrator";
import { Client } from "pg";

// Any fixed number: it stops two servers migrating at the same time.
const LOCK_ID = 7_266_333;

export async function runMigrations(connectionString: string): Promise<void> {
  const client = new Client({
    connectionString,
    connectionTimeoutMillis: 5000,
  });
  client.on("error", (error) => console.error("Migrations:", error.message));
  await client.connect();
  try {
    await client.query("SELECT pg_advisory_lock($1)", [LOCK_ID]);
    await migrate(drizzle(client), {
      migrationsFolder: path.join(process.cwd(), "db", "migrations"),
    });
  } finally {
    await client.end(); // also releases the lock
  }
}

/** Keeps trying, so the site can start before the database does. */
export async function migrateWithRetry(): Promise<void> {
  const url = process.env.DATABASE_URL;
  if (!url) {
    console.warn("DATABASE_URL is not set: the blog and admin are unavailable");
    return;
  }
  for (let wait = 2000; ; wait = Math.min(wait * 2, 60_000)) {
    try {
      await runMigrations(url);
      console.log("Database is up to date");
      return;
    } catch (error) {
      console.error(
        `Migrations failed, retrying in ${wait / 1000}s:`,
        error instanceof Error ? error.message : error,
      );
      await delay(wait);
    }
  }
}
