import "server-only";
import { and, desc, eq } from "drizzle-orm";
import { getDb } from "@/db";
import { posts } from "@/db/schema";
import type { PostInput } from "./post-schema";
import { attempt, cachedRead } from "./public-read";

export type PostSummary = {
  slug: string;
  title: string;
  summary: string;
  tags: string[];
  publishedAt: string; // ISO: the cache stores JSON, not dates
  updatedAt: string;
};
export type Post = PostSummary & { body: string };

const columns = {
  slug: posts.slug,
  title: posts.title,
  summary: posts.summary,
  tags: posts.tags,
  publishedAt: posts.publishedAt,
  updatedAt: posts.updatedAt,
};

const isPublished = eq(posts.status, "published");

const toSummary = <T extends { publishedAt: Date | null; updatedAt: Date }>(
  row: T,
) => ({
  ...row,
  publishedAt: (row.publishedAt ?? row.updatedAt).toISOString(),
  updatedAt: row.updatedAt.toISOString(),
});

export const dueBy = <T extends { publishedAt: string }>(
  list: T[],
  now: number,
) => list.filter((post) => Date.parse(post.publishedAt) <= now);

/** Includes scheduled posts: never show the result without dueBy(). */
export async function queryPublishedPosts(): Promise<PostSummary[]> {
  const rows = await getDb()
    .select(columns)
    .from(posts)
    .where(isPublished)
    .orderBy(desc(posts.publishedAt));
  return rows.map(toSummary);
}

export async function queryPublishedPost(slug: string): Promise<Post | null> {
  const [row] = await getDb()
    .select({ ...columns, body: posts.body })
    .from(posts)
    .where(and(eq(posts.slug, slug), isPublished));
  return row ? toSummary(row) : null;
}

/**
 * Newest first, or null when the database cannot be reached. The cached list
 * includes scheduled posts, so each one appears on time without a refresh.
 */
export async function getPosts(): Promise<PostSummary[] | null> {
  const all = await cachedRead("posts", queryPublishedPosts);
  return all && dueBy(all.value, Date.now());
}

export type PostResult =
  | { status: "ok"; post: Post }
  | { status: "missing" }
  | { status: "unavailable" };

export async function getPost(slug: string): Promise<PostResult> {
  const all = await getPosts();
  if (!all) return { status: "unavailable" };
  // Checked against the list first, so scheduled posts stay hidden and made-up
  // addresses never fill the cache.
  if (!all.some((post) => post.slug === slug)) return { status: "missing" };
  const post = await cachedRead(`post:${slug}`, () => queryPublishedPost(slug));
  if (!post) return { status: "unavailable" };
  return post.value
    ? { status: "ok", post: post.value }
    : { status: "missing" };
}

export type Preview = PostInput & { live: boolean };

/** The current draft behind a private link. Never cached. */
export async function getPreview(token: string): Promise<Preview | null> {
  if (!/^[\w-]{43}$/.test(token)) return null;
  const row = await attempt(async () => {
    const [found] = await getDb()
      .select()
      .from(posts)
      .where(eq(posts.previewToken, token));
    return found;
  });
  if (!row?.value) return null;
  const { status, draft } = row.value;
  return { ...draftOf(row.value), live: status === "published" && !draft };
}

/** What the editor shows: unpublished edits, or else the public version. */
export const draftOf = (row: typeof posts.$inferSelect): PostInput =>
  row.draft ?? publicOf(row);

export const publicOf = (row: typeof posts.$inferSelect): PostInput => ({
  title: row.title,
  slug: row.slug === row.id ? "" : row.slug,
  summary: row.summary,
  tags: row.tags.join(", "),
  body: row.body,
});

export const formatDate = (iso: string) =>
  new Date(iso).toLocaleDateString("en-GB", {
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: "Europe/London",
  });
