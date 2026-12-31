"use server";

import { and, eq, ne } from "drizzle-orm";
import { getDb } from "@/db";
import { passkey, session } from "@/db/schema";
import { logActivity } from "@/lib/activity";
import { ADMIN_ID, adminSession } from "@/lib/auth";
import { removePasskey } from "@/lib/passkey-store";
import { describeUserAgent } from "@/lib/user-agent";

type Result = { ok: true } | { ok: false; error: string };

const SIGNED_OUT: Result = { ok: false, error: "You are signed out." };

export async function renamePasskey(id: string, name: string): Promise<Result> {
  if (!(await adminSession())) return SIGNED_OUT;
  const text = String(name).replaceAll("\0", "").trim().slice(0, 60);
  if (!text) return { ok: false, error: "Type a name." };
  await getDb()
    .update(passkey)
    .set({ name: text })
    .where(eq(passkey.id, String(id)));
  return { ok: true };
}

export async function deletePasskey(id: string): Promise<Result> {
  if (!(await adminSession())) return SIGNED_OUT;
  const result = await removePasskey(String(id));
  if (!result.ok) return result;
  await logActivity(`Deleted the passkey “${result.name || "Unnamed"}”`);
  return { ok: true };
}

/** Signs out one other device, or all of them when `id` is null. */
export async function signOutDevice(id: string | null): Promise<Result> {
  const current = await adminSession();
  if (!current) return SIGNED_OUT;
  // Deleting the row is enough: sessions are checked against it every time.
  const removed = await getDb()
    .delete(session)
    .where(
      and(
        eq(session.userId, ADMIN_ID),
        ne(session.id, current.id),
        id === null ? undefined : eq(session.id, String(id)),
      ),
    )
    .returning({ userAgent: session.userAgent });
  if (removed.length) {
    await logActivity(
      `Signed out ${removed.map((item) => describeUserAgent(item.userAgent)).join(", ")}`,
    );
  }
  return { ok: true };
}
