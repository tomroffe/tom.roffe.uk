import { afterEach, describe, expect, it, vi } from "vitest";
import {
  createSetupCookie,
  SETUP_MAX_AGE,
  setupCookieValid,
  setupToken,
  tokenMatches,
} from "@/lib/setup-token";

const TOKEN = "t".repeat(40);
const SECRET = "s".repeat(40);
const NOW = 1_800_000_000_000;

describe("setup token", () => {
  afterEach(() => vi.unstubAllEnvs());

  it("is off when missing or short", () => {
    vi.stubEnv("ADMIN_SETUP_TOKEN", "");
    expect(setupToken()).toBeNull();
    vi.stubEnv("ADMIN_SETUP_TOKEN", "short");
    expect(setupToken()).toBeNull();
    vi.stubEnv("ADMIN_SETUP_TOKEN", TOKEN);
    expect(setupToken()).toBe(TOKEN);
  });

  it("matches only the exact token", () => {
    expect(tokenMatches(TOKEN, TOKEN)).toBe(true);
    expect(tokenMatches(TOKEN.slice(1), TOKEN)).toBe(false);
    expect(tokenMatches("", TOKEN)).toBe(false);
  });
});

describe("setup cookie", () => {
  const cookie = createSetupCookie(TOKEN, SECRET, NOW);
  const valid = (value: string | undefined, now = NOW + 1000) =>
    setupCookieValid(value, TOKEN, SECRET, now);

  it("works until it expires", () => {
    expect(valid(cookie)).toBe(true);
    expect(valid(cookie, NOW + SETUP_MAX_AGE * 1000)).toBe(false);
  });

  it("rejects missing, malformed and altered cookies", () => {
    const [expires, signature] = cookie.split(".");
    for (const bad of [
      undefined,
      "",
      "x.y",
      expires,
      `${expires}.`,
      `${Number(expires) + 60_000}.${signature}`,
    ]) {
      expect(valid(bad)).toBe(false);
    }
  });

  it("stops working when the token or the secret changes", () => {
    const now = NOW + 1000;
    expect(setupCookieValid(cookie, "u".repeat(40), SECRET, now)).toBe(false);
    expect(setupCookieValid(cookie, TOKEN, "other", now)).toBe(false);
  });
});
