import type { posts } from "@/db/schema";
import { draftOf } from "@/lib/posts";
import { parseTags } from "@/lib/post-schema";

export type PostState = "draft" | "scheduled" | "published";

export function postState(row: {
  status: "draft" | "published";
  publishedAt: Date | null;
}): PostState {
  if (row.status === "draft") return "draft";
  return row.publishedAt && row.publishedAt > new Date()
    ? "scheduled"
    : "published";
}

/** What the lists need to know about a post, as plain data. */
export function postRow(row: typeof posts.$inferSelect) {
  const draft = draftOf(row);
  const state = postState(row);
  return {
    id: row.id,
    title: draft.title || "Untitled",
    tags: parseTags(draft.tags),
    state,
    // Public (or scheduled), with edits that are not public yet.
    changed: state !== "draft" && row.draft !== null,
    slug: state === "draft" ? draft.slug : row.slug,
    publishedAt: row.publishedAt?.toISOString() ?? null,
    editedAt: row.editedAt.toISOString(),
  };
}

export type PostRow = ReturnType<typeof postRow>;
