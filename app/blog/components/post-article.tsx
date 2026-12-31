import { readingMinutes } from "@/lib/post-schema";
import { formatDate } from "@/lib/posts";
import Markdown from "./markdown";
import { Tags } from "./post-list";

/** One post. `publishedAt` is missing in a draft preview. */
export default function PostArticle({
  post,
}: {
  post: { title: string; body: string; tags: string[]; publishedAt?: string };
}) {
  return (
    <article>
      <header className="mt-3 mb-8 border-b border-slate-200 pb-6 dark:border-slate-800">
        <h1 className="text-3xl font-bold tracking-tight text-balance text-slate-900 sm:text-4xl dark:text-white">
          {post.title}
        </h1>
        <p className="mt-3 mb-4 text-sm text-slate-500 dark:text-slate-400">
          {post.publishedAt ? (
            <time dateTime={post.publishedAt}>
              {formatDate(post.publishedAt)}
            </time>
          ) : (
            "Draft"
          )}{" "}
          · {readingMinutes(post.body)} min read
        </p>
        <Tags tags={post.tags} />
      </header>
      <Markdown>{post.body}</Markdown>
    </article>
  );
}
