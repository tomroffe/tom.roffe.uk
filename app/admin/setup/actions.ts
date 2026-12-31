"use server";

import { cookies } from "next/headers";
import { authConfigured, hasPasskey } from "@/lib/auth";
import {
  createSetupCookie,
  SETUP_COOKIE,
  SETUP_MAX_AGE,
  setupToken,
  tokenMatches,
} from "@/lib/setup-token";

/** Checks the setup token and, if it is right, allows one registration. */
export async function startSetup(
  candidate: string,
): Promise<{ error?: string }> {
  const token = setupToken();
  if (!authConfigured() || !token || (await hasPasskey())) {
    return { error: "Setup is not available." };
  }
  if (typeof candidate !== "string" || !tokenMatches(candidate, token)) {
    return { error: "That setup token is not correct." };
  }
  (await cookies()).set(
    SETUP_COOKIE,
    createSetupCookie(token, process.env.BETTER_AUTH_SECRET!),
    {
      httpOnly: true,
      sameSite: "strict",
      secure: process.env.BETTER_AUTH_URL!.startsWith("https:"),
      path: "/",
      maxAge: SETUP_MAX_AGE,
    },
  );
  return {};
}

export async function finishSetup(): Promise<void> {
  (await cookies()).delete(SETUP_COOKIE);
}
