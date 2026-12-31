import Link from "next/link";
import { formatDate, type PostSummary } from "@/lib/posts";

export function Tags({ tags }: { tags: string[] }) {
  if (!tags.length) return null;
  return (
    <ul className="flex flex-wrap gap-2">
      {tags.map((tag) => (
        <li key={tag}>
          <Link
            href={`/blog/tag/${tag}`}
            className="rounded-full bg-slate-100 px-2.5 py-1 text-xs font-medium text-slate-600 hover:bg-sky-100 hover:text-sky-800 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-sky-900 dark:hover:text-sky-100"
          >
            {tag}
          </Link>
        </li>
      ))}
    </ul>
  );
}

export default function PostList({
  posts,
  headingLevel: Heading = "h2",
}: {
  posts: PostSummary[];
  headingLevel?: "h2" | "h3";
}) {
  return (
    <ul className="divide-y divide-slate-200 dark:divide-slate-800">
      {posts.map((post) => (
        <li key={post.slug} className="py-6">
          <time
            dateTime={post.publishedAt}
            className="text-sm text-slate-500 dark:text-slate-400"
          >
            {formatDate(post.publishedAt)}
          </time>
          <Heading className="mt-1 text-xl font-semibold text-slate-900 dark:text-white">
            <Link
              href={`/blog/${post.slug}`}
              className="hover:text-sky-700 dark:hover:text-sky-300"
            >
              {post.title}
            </Link>
          </Heading>
          {post.summary && (
            <p className="mt-2 text-slate-600 dark:text-slate-300">
              {post.summary}
            </p>
          )}
          <div className="mt-3">
            <Tags tags={post.tags} />
          </div>
        </li>
      ))}
    </ul>
  );
}

export function BlogMessage({ children }: { children: React.ReactNode }) {
  return (
    <p className="mt-8 rounded-xl border border-dashed border-slate-300 p-8 text-center text-slate-600 dark:border-slate-700 dark:text-slate-300">
      {children}
    </p>
  );
}

export const UNAVAILABLE =
  "Posts can't be loaded right now. Please try again in a few minutes.";
