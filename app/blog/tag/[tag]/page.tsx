import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getPosts } from "@/lib/posts";
import PostList, {
  BlogMessage,
  UNAVAILABLE,
} from "../../components/post-list";

type Props = { params: Promise<{ tag: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { tag } = await params;
  return {
    title: `Posts about ${tag}`,
    alternates: { canonical: `/blog/tag/${tag}` },
  };
}

export default async function TagPage({ params }: Props) {
  const { tag } = await params;
  const all = await getPosts();
  const posts = all?.filter((post) => post.tags.includes(tag));
  if (posts?.length === 0) notFound();
  return (
    <>
      <Link
        href="/blog"
        className="text-sm font-medium text-sky-700 hover:underline dark:text-sky-300"
      >
        ← All posts
      </Link>
      <h1 className="mt-3 text-3xl font-bold tracking-tight text-slate-900 dark:text-white">
        Posts about {tag}
      </h1>
      {posts ? (
        <PostList posts={posts} />
      ) : (
        <BlogMessage>{UNAVAILABLE}</BlogMessage>
      )}
    </>
  );
}
