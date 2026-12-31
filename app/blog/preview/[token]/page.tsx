import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { parseTags } from "@/lib/post-schema";
import { getPreview } from "@/lib/posts";
import PostArticle from "../../components/post-article";

// The address is the secret, so it is kept out of search engines and is not
// passed on when a reader follows a link.
export const metadata: Metadata = {
  title: "Draft preview",
  robots: { index: false, follow: false },
  referrer: "no-referrer",
};

export default async function PreviewPage({
  params,
}: {
  params: Promise<{ token: string }>;
}) {
  const { token } = await params;
  const post = await getPreview(token);
  if (!post) notFound();
  return (
    <>
      <p className="mb-8 rounded-lg border border-amber-300 bg-amber-50 px-4 py-3 text-sm text-amber-900 dark:border-amber-700 dark:bg-amber-950 dark:text-amber-100">
        {post.live
          ? "This is a private link to a post that is now public."
          : "This is a private preview of a draft. Please don't share it."}
      </p>
      <PostArticle
        post={{
          title: post.title || "Untitled",
          body: post.body,
          tags: parseTags(post.tags),
        }}
      />
    </>
  );
}
