import "server-only";
import { eq } from "drizzle-orm";
import { getDb } from "@/db";
import { passkey } from "@/db/schema";

/** Deletes a passkey, but never the last one: nobody could sign in again. */
export const removePasskey = (id: string) =>
  getDb().transaction(async (tx) => {
    // All rows are locked, so two requests cannot each delete one of the last two.
    const all = await tx
      .select({ id: passkey.id, name: passkey.name })
      .from(passkey)
      .orderBy(passkey.id)
      .for("update");
    const found = all.find((item) => item.id === id);
    if (!found) {
      return { ok: false as const, error: "This passkey no longer exists." };
    }
    if (all.length === 1) {
      const error = "Add another passkey before deleting this one.";
      return { ok: false as const, error };
    }
    await tx.delete(passkey).where(eq(passkey.id, id));
    return { ok: true as const, name: found.name };
  });
