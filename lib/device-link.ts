import "server-only";
import { createHmac, randomBytes } from "node:crypto";
import { and, eq, gt } from "drizzle-orm";
import { getDb } from "@/db";
import { verification } from "@/db/schema";

// Lets a device that cannot sign in yet create its own passkey. A signed-in
// device shows a code. Entering it on the new device swaps it for a cookie,
// and the cookie allows one passkey. Only hashes are kept, in a single row, so
// a new code always replaces the one before.

export const LINK_COOKIE = "admin_link";
export const LINK_MAX_AGE = 10 * 60; // seconds

const ROW = "admin-device-link";
// 32 characters, without the easily confused 0, O, 1 and I.
const ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";

const hash = (kind: "code" | "grant", value: string) =>
  createHmac("sha256", process.env.BETTER_AUTH_SECRET!)
    .update(`device-link:${kind}:${value}`)
    .digest("hex");

const normalise = (code: string) =>
  code.toUpperCase().replace(/[^A-Z0-9]/g, "");

const matches = (value: string) =>
  and(
    eq(verification.id, ROW),
    eq(verification.value, value),
    gt(verification.expiresAt, new Date()),
  );

/** Makes a new code, such as "K7QMX-2RTHN". */
export async function createLinkCode(): Promise<string> {
  const code = Array.from(randomBytes(10), (b) => ALPHABET[b % 32]).join("");
  const row = {
    identifier: ROW,
    value: hash("code", code),
    expiresAt: new Date(Date.now() + LINK_MAX_AGE * 1000),
  };
  await getDb()
    .insert(verification)
    .values({ id: ROW, ...row })
    .onConflictDoUpdate({ target: verification.id, set: row });
  return `${code.slice(0, 5)}-${code.slice(5)}`;
}

/** Swaps a code for the cookie's value. Works once; null if it is not valid. */
export async function redeemLinkCode(code: string): Promise<string | null> {
  const grant = randomBytes(32).toString("hex");
  const changed = await getDb()
    .update(verification)
    .set({ value: hash("grant", grant) })
    .where(matches(hash("code", normalise(code))))
    .returning({ id: verification.id });
  return changed.length ? grant : null;
}

export async function linkGrantValid(grant: string): Promise<boolean> {
  const rows = await getDb()
    .select({ id: verification.id })
    .from(verification)
    .where(matches(hash("grant", grant)));
  return rows.length > 0;
}

/** Uses up the grant. True for only one caller. */
export async function consumeLinkGrant(grant: string): Promise<boolean> {
  const rows = await getDb()
    .delete(verification)
    .where(matches(hash("grant", grant)))
    .returning({ id: verification.id });
  return rows.length > 0;
}

export async function cancelDeviceLink(): Promise<void> {
  await getDb().delete(verification).where(eq(verification.id, ROW));
}
