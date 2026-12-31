import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getPost } from "@/lib/posts";
import PostArticle from "../components/post-article";
import { BlogMessage, UNAVAILABLE } from "../components/post-list";

type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const result = await getPost(slug);
  if (result.status === "missing") notFound();
  if (result.status === "unavailable") {
    return { title: "Blog", robots: { index: false } };
  }
  const { post } = result;
  const description = post.summary || undefined;
  return {
    title: post.title,
    description,
    alternates: { canonical: `/blog/${slug}` },
    openGraph: {
      type: "article",
      title: post.title,
      description,
      url: `/blog/${slug}`,
      publishedTime: post.publishedAt,
      modifiedTime: post.updatedAt,
      tags: post.tags,
    },
    twitter: { card: "summary", title: post.title, description },
  };
}

export default async function PostPage({ params }: Props) {
  const { slug } = await params;
  const result = await getPost(slug);
  if (result.status === "missing") notFound();
  if (result.status === "unavailable") {
    return <BlogMessage>{UNAVAILABLE}</BlogMessage>;
  }
  const { post } = result;
  return (
    <>
      <Link
        href="/blog"
        className="text-sm font-medium text-sky-700 hover:underline dark:text-sky-300"
      >
        ← All posts
      </Link>
      <PostArticle post={post} />
    </>
  );
}
