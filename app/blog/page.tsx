import type { Metadata } from "next";
import { getPosts } from "@/lib/posts";
import PostList, { BlogMessage, UNAVAILABLE } from "./components/post-list";

export const metadata: Metadata = {
  title: "Blog",
  description: "Tom Roffe on DevOps, tech and projects.",
  alternates: {
    canonical: "/blog",
    types: { "application/rss+xml": "/blog/feed.xml" },
  },
};

export default async function BlogPage() {
  const posts = await getPosts();
  return (
    <>
      <div className="flex items-baseline justify-between gap-4">
        <h1 className="text-3xl font-bold tracking-tight text-slate-900 dark:text-white">
          Blog
        </h1>
        <a
          href="/blog/feed.xml"
          className="text-sm font-medium text-sky-700 hover:underline dark:text-sky-300"
        >
          RSS feed
        </a>
      </div>
      <p className="mt-2 text-slate-600 dark:text-slate-300">
        DevOps, tech and projects.
      </p>
      {!posts && <BlogMessage>{UNAVAILABLE}</BlogMessage>}
      {posts?.length === 0 && <BlogMessage>No posts yet.</BlogMessage>}
      {posts && posts.length > 0 && <PostList posts={posts} />}
    </>
  );
}
