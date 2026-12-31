"use server";

import { DrizzleQueryError, eq, sql } from "drizzle-orm";
import { updateTag } from "next/cache";
import type { ReactNode } from "react";
import { z } from "zod";
import Markdown from "@/app/blog/components/markdown";
import { getDb } from "@/db";
import { posts } from "@/db/schema";
import { isAdmin } from "@/lib/auth";
import { parseTags, postSchema, type PostInput } from "@/lib/post-schema";
import { POSTS_TAG } from "@/lib/posts";

export type ActionResult =
  | { ok: true; id: string }
  | { ok: false; error: string };

const SIGNED_OUT = {
  ok: false,
  error: "You are signed out. Sign in again in another tab, then retry.",
} as const;
const NOT_FOUND = { ok: false, error: "This post no longer exists." } as const;

const validId = (id: unknown): id is string => z.uuid().safeParse(id).success;

/** Creates a draft when `id` is null, otherwise updates that post. */
export async function savePost(
  id: string | null,
  input: PostInput,
): Promise<ActionResult> {
  if (!(await isAdmin())) return SIGNED_OUT;
  if (id !== null && !validId(id)) return NOT_FOUND;

  const parsed = postSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, error: parsed.error.issues[0].message };
  }
  const values = { ...parsed.data, tags: parseTags(parsed.data.tags) };

  try {
    const [row] = id
      ? await getDb()
          .update(posts)
          .set({ ...values, updatedAt: new Date() })
          .where(eq(posts.id, id))
          .returning({ id: posts.id })
      : await getDb()
          .insert(posts)
          .values(values)
          .returning({ id: posts.id });
    if (!row) return NOT_FOUND;
    updateTag(POSTS_TAG);
    return { ok: true, id: row.id };
  } catch (error) {
    const cause = error instanceof DrizzleQueryError ? error.cause : error;
    // 23505: PostgreSQL's code for a duplicate value
    if ((cause as { code?: string } | undefined)?.code === "23505") {
      return { ok: false, error: "Another post already uses this address." };
    }
    console.error("Saving a post failed:", cause);
    return { ok: false, error: "The post could not be saved. Please retry." };
  }
}

export async function setPublished(
  id: string,
  published: boolean,
): Promise<ActionResult> {
  if (!(await isAdmin())) return SIGNED_OUT;
  if (!validId(id)) return NOT_FOUND;
  const [row] = await getDb()
    .update(posts)
    .set(
      published === true
        ? {
            status: "published",
            publishedAt: sql`coalesce(${posts.publishedAt}, now())`,
          }
        : { status: "draft" },
    )
    .where(eq(posts.id, id))
    .returning({ id: posts.id });
  if (!row) return NOT_FOUND;
  updateTag(POSTS_TAG);
  return { ok: true, id };
}

export async function deletePost(id: string): Promise<ActionResult> {
  if (!(await isAdmin())) return SIGNED_OUT;
  if (!validId(id)) return NOT_FOUND;
  await getDb().delete(posts).where(eq(posts.id, id));
  updateTag(POSTS_TAG);
  return { ok: true, id };
}

export async function previewPost(body: string): Promise<ReactNode> {
  if (!(await isAdmin())) return SIGNED_OUT.error;
  const parsed = postSchema.shape.body.safeParse(body);
  if (!parsed.success) return parsed.error.issues[0].message;
  return <Markdown>{parsed.data}</Markdown>;
}
