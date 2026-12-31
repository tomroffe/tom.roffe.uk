"use server";

import type { CvData } from "@/app/cv/data";
import { logActivity } from "@/lib/activity";
import { isAdmin } from "@/lib/auth";
import * as store from "@/lib/cv-store";
import { clearPublicReads } from "@/lib/public-read";

type Result =
  { ok: true; rev: number; value: CvData } | { ok: false; error: string };

const SIGNED_OUT = {
  ok: false,
  error: "You are signed out. Sign in again in another tab, then retry.",
} as const;

export async function publishCv(rev: number): Promise<Result> {
  if (!(await isAdmin())) return SIGNED_OUT;
  const result = await store.publishCv(Number(rev));
  if (!result.ok) return { ok: false, error: result.error };
  clearPublicReads();
  await logActivity(`Published version ${result.version} of the CV`);
  return { ok: true, rev: result.rev, value: result.value };
}

export async function discardCv(): Promise<Result> {
  if (!(await isAdmin())) return SIGNED_OUT;
  return store.discardCvDraft();
}

export async function restoreCv(id: number): Promise<Result> {
  if (!(await isAdmin())) return SIGNED_OUT;
  if (!Number.isInteger(id)) {
    return { ok: false, error: "This version no longer exists." };
  }
  const result = await store.restoreCvVersion(id);
  if (result.ok)
    await logActivity(`Restored version ${id} of the CV as a draft`);
  return result;
}
