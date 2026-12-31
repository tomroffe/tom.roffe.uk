import "server-only";
import { and, desc, eq } from "drizzle-orm";
import { unstable_cache } from "next/cache";
import { connection } from "next/server";
import { getDb } from "@/db";
import { posts } from "@/db/schema";

export const POSTS_TAG = "posts";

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

// Each server has its own cache, so the other one can be a minute behind.
const options = { revalidate: 60, tags: [POSTS_TAG] };
const cachedPosts = unstable_cache(queryPublishedPosts, ["posts"], options);
const cachedPost = unstable_cache(queryPublishedPost, ["post"], options);

// After a failure, stop asking for a while: otherwise every page would wait
// for the connection to time out.
const RETRY_AFTER_MS = 10_000;
let failedAt = 0;

async function attempt<T>(load: () => Promise<T>): Promise<T | null> {
  await connection(); // never run while building
  if (!process.env.DATABASE_URL) return null;
  if (Date.now() - failedAt < RETRY_AFTER_MS) return null;
  try {
    return await load();
  } catch (error) {
    failedAt = Date.now();
    console.error("Blog:", error instanceof Error ? error.message : error);
    return null;
  }
}

/** Newest first, or null when the database cannot be reached. */
export const getPosts = () => attempt(() => cachedPosts());

export type PostResult =
  | { status: "ok"; post: Post }
  | { status: "missing" }
  | { status: "unavailable" };

export async function getPost(slug: string): Promise<PostResult> {
  const all = await getPosts();
  if (!all) return { status: "unavailable" };
  // Checked against the list first, so made-up addresses never fill the cache.
  if (!all.some((post) => post.slug === slug)) return { status: "missing" };
  const post = await attempt(() => cachedPost(slug));
  return post ? { status: "ok", post } : { status: "unavailable" };
}

export const formatDate = (iso: string) =>
  new Date(iso).toLocaleDateString("en-GB", {
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: "Europe/London",
  });

export const readingMinutes = (body: string) =>
  Math.max(1, Math.round(body.split(/\s+/).length / 220));
