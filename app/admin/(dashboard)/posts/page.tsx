import Link from "next/link";
import { desc } from "drizzle-orm";
import { getDb } from "@/db";
import { posts } from "@/db/schema";
import { requireAdmin } from "@/lib/auth";

export default async function PostsPage() {
  await requireAdmin();
  const rows = await getDb()
    .select({
      id: posts.id,
      slug: posts.slug,
      title: posts.title,
      status: posts.status,
      updatedAt: posts.updatedAt,
    })
    .from(posts)
    .orderBy(desc(posts.updatedAt));

  return (
    <>
      <div className="mb-6 flex items-center justify-between gap-4">
        <h1 className="text-2xl font-bold text-slate-900 dark:text-white">
          Posts
        </h1>
        <Link
          href="/admin/posts/new"
          className="rounded-lg bg-sky-700 px-4 py-2 text-sm font-medium text-white hover:bg-sky-800"
        >
          New post
        </Link>
      </div>
      {rows.length === 0 && <p>No posts yet.</p>}
      <ul className="divide-y divide-slate-200 dark:divide-slate-800">
        {rows.map((post) => (
          <li key={post.id} className="flex items-center gap-4 py-3">
            <div className="min-w-0 grow">
              <Link
                href={`/admin/posts/${post.id}`}
                className="block truncate font-medium text-slate-900 hover:text-sky-700 dark:text-white dark:hover:text-sky-300"
              >
                {post.title}
              </Link>
              <p className="truncate text-sm text-slate-500">
                /blog/{post.slug} · edited{" "}
                {post.updatedAt.toLocaleDateString("en-GB")}
              </p>
            </div>
            <span
              className={`rounded-full px-2.5 py-1 text-xs font-medium ${
                post.status === "published"
                  ? "bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-100"
                  : "bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300"
              }`}
            >
              {post.status === "published" ? "Published" : "Draft"}
            </span>
          </li>
        ))}
      </ul>
    </>
  );
}
