import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { formatDate, getPost, readingMinutes } from "@/lib/posts";
import Markdown from "../components/markdown";
import { BlogMessage, Tags, UNAVAILABLE } from "../components/post-list";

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
    <article>
      <Link
        href="/blog"
        className="text-sm font-medium text-sky-700 hover:underline dark:text-sky-300"
      >
        ← All posts
      </Link>
      <header className="mt-3 mb-8 border-b border-slate-200 pb-6 dark:border-slate-800">
        <h1 className="text-3xl font-bold tracking-tight text-balance text-slate-900 sm:text-4xl dark:text-white">
          {post.title}
        </h1>
        <p className="mt-3 mb-4 text-sm text-slate-500 dark:text-slate-400">
          <time dateTime={post.publishedAt}>
            {formatDate(post.publishedAt)}
          </time>{" "}
          · {readingMinutes(post.body)} min read
        </p>
        <Tags tags={post.tags} />
      </header>
      <Markdown>{post.body}</Markdown>
    </article>
  );
}
