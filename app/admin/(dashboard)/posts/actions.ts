"use server";

import { redirect } from "next/navigation";
import { z } from "zod";
import { logActivity } from "@/lib/activity";
import { isAdmin, requireAdmin } from "@/lib/auth";
import type { PostInput } from "@/lib/post-schema";
import * as store from "@/lib/post-store";
import { clearPublicReads } from "@/lib/public-read";
import { formatDateTime, fromLondonInput } from "@/lib/time";

// Each action checks who is calling, runs one change from lib/post-store.ts
// and records it.

const SIGNED_OUT: store.Failure = {
  ok: false,
  error: "You are signed out. Sign in again in another tab, then retry.",
};
const NOT_FOUND: store.Failure = {
  ok: false,
  error: "This no longer exists.",
};

const validId = (id: unknown): id is string => z.uuid().safeParse(id).success;
const refusal = async (...ids: unknown[]) => {
  if (!(await isAdmin())) return SIGNED_OUT;
  return ids.every(validId) ? null : NOT_FOUND;
};

export async function newPost(): Promise<void> {
  await requireAdmin();
  redirect(`/admin/posts/${await store.createPost()}`);
}

export type PublishResult =
  | { ok: true; rev: number }
  | { ok: false; error: string; fields?: store.FieldErrors };

/** `at` is a London date and time, or null for now. */
export async function publishPost(
  id: string,
  rev: number,
  at: string | null,
): Promise<PublishResult> {
  const refused = await refusal(id);
  if (refused) return refused;
  const time = at === null ? null : fromLondonInput(String(at));
  if (at !== null && !time)
    return { ok: false, error: "Pick a date and time." };
  const result = await store.publish(id, Number(rev), time);
  if (!result.ok) {
    return {
      ok: false,
      error: result.error,
      fields: result.fields,
    };
  }
  clearPublicReads();
  await logActivity(
    time
      ? `Scheduled “${result.title}” for ${formatDateTime(time)}`
      : `Published “${result.title}”`,
  );
  return { ok: true, rev: result.rev };
}

export async function unpublishPost(
  id: string,
): Promise<store.Failure | { ok: true; rev: number }> {
  const refused = await refusal(id);
  if (refused) return refused;
  const result = await store.unpublish(id);
  if (!result.ok) return result;
  clearPublicReads();
  await logActivity(`Unpublished “${result.title}”`);
  return { ok: true, rev: result.rev };
}

export async function discardChanges(
  id: string,
): Promise<store.Failure | { ok: true; rev: number; value: PostInput }> {
  return (await refusal(id)) ?? (await store.discardDraft(id));
}

export async function restorePostVersion(
  id: string,
  versionId: string,
): Promise<store.Failure | { ok: true }> {
  return (
    (await refusal(id, versionId)) ??
    (await store.restoreVersion(id, versionId))
  );
}

export async function duplicatePost(
  id: string,
): Promise<store.Failure | { ok: true; id: string }> {
  return (await refusal(id)) ?? (await store.duplicatePost(id));
}

export async function deletePost(
  id: string,
): Promise<store.Failure | { ok: true }> {
  const refused = await refusal(id);
  if (refused) return refused;
  const result = await store.deletePost(id);
  if (!result.ok) return result;
  clearPublicReads();
  await logActivity(`Deleted the post “${result.title || "Untitled"}”`);
  return { ok: true };
}

export async function setPreviewLink(
  id: string,
  on: boolean,
): Promise<store.Failure | { ok: true; token: string | null }> {
  return (await refusal(id)) ?? (await store.setPreviewLink(id, on === true));
}

export async function deleteImage(
  id: string,
  force: boolean,
): Promise<store.Failure | { ok: true }> {
  const refused = await refusal(id);
  if (refused) return refused;
  const result = await store.deleteImage(id, force === true);
  if (!result.ok) return result;
  await logActivity(`Deleted the image ${result.name || id}`);
  return { ok: true };
}
