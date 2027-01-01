"use server";

import { cookies } from "next/headers";
import { authConfigured } from "@/lib/auth";
import { LINK_COOKIE, LINK_MAX_AGE, redeemLinkCode } from "@/lib/device-link";

/** Checks the code and, if it is right, allows one registration. */
export async function startLink(code: string): Promise<{ error?: string }> {
  if (!authConfigured()) return { error: "Linking is not available." };
  const grant =
    typeof code === "string" && code.length <= 40
      ? await redeemLinkCode(code)
      : null;
  if (!grant) {
    return { error: "That code is wrong, already used or expired." };
  }
  (await cookies()).set(LINK_COOKIE, grant, {
    httpOnly: true,
    sameSite: "strict",
    secure: process.env.BETTER_AUTH_URL!.startsWith("https:"),
    path: "/",
    maxAge: LINK_MAX_AGE,
  });
  return {};
}

export async function finishLink(): Promise<void> {
  (await cookies()).delete(LINK_COOKIE);
}
