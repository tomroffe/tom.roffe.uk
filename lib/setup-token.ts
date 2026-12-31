import { createHash, createHmac, timingSafeEqual } from "node:crypto";

// The one-time setup token is exchanged for a short-lived signed cookie, so it
// never appears in a URL, a log or the database.

export const SETUP_COOKIE = "admin_setup";
export const SETUP_MAX_AGE = 10 * 60; // seconds
const MIN_LENGTH = 32;

const digest = (value: string) => createHash("sha256").update(value).digest();
const sign = (expires: string, token: string, secret: string) =>
  createHmac("sha256", secret)
    .update(`setup:${expires}:${token}`)
    .digest("hex");

/** A short or missing token counts as switched off. */
export function setupToken(): string | null {
  const token = process.env.ADMIN_SETUP_TOKEN?.trim() ?? "";
  return token.length >= MIN_LENGTH ? token : null;
}

export function tokenMatches(candidate: string, token: string): boolean {
  return timingSafeEqual(digest(candidate.trim()), digest(token));
}

export function createSetupCookie(
  token: string,
  secret: string,
  now = Date.now(),
): string {
  const expires = String(now + SETUP_MAX_AGE * 1000);
  return `${expires}.${sign(expires, token, secret)}`;
}

export function setupCookieValid(
  cookie: string | undefined,
  token: string,
  secret: string,
  now = Date.now(),
): boolean {
  const [expires, signature] = cookie?.split(".") ?? [];
  if (!expires || !signature || !/^\d+$/.test(expires)) return false;
  if (Number(expires) <= now) return false;
  return timingSafeEqual(
    digest(signature),
    digest(sign(expires, token, secret)),
  );
}
