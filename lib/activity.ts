import "server-only";
import { lt, sql } from "drizzle-orm";
import { getDb } from "@/db";
import { activity } from "@/db/schema";

/** Never fails: a missing log entry must not undo what it describes. */
export async function logActivity(text: string): Promise<void> {
  try {
    await getDb().insert(activity).values({ text });
    await getDb()
      .delete(activity)
      .where(lt(activity.createdAt, sql`now() - interval '90 days'`));
  } catch (error) {
    console.error("Activity:", error instanceof Error ? error.message : error);
  }
}
