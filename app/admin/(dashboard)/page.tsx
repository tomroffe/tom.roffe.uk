import Link from "next/link";
import { count, desc } from "drizzle-orm";
import { getDb } from "@/db";
import { activity, passkey, posts } from "@/db/schema";
import { requireAdmin } from "@/lib/auth";
import { getCvState } from "@/lib/cv";
import { formatDateTime } from "@/lib/time";
import { Badge, Card, LinkButton, Notice, PageHeader } from "../ui/elements";
import NewPostButton from "./posts/new-post-button";
import { postRow, type PostRow } from "./posts/post-row";

function PostLinks({
  posts: list,
  empty,
  date,
}: {
  posts: PostRow[];
  empty: string;
  date: (post: PostRow) => string;
}) {
  if (!list.length) return <p className="text-sm">{empty}</p>;
  return (
    <ul className="flex flex-col gap-3">
      {list.slice(0, 5).map((post) => (
        <li key={post.id}>
          <Link
            href={`/admin/posts/${post.id}`}
            className="font-medium text-slate-900 hover:text-sky-700 dark:text-white dark:hover:text-sky-300"
          >
            {post.title}
          </Link>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            {date(post)}
          </p>
        </li>
      ))}
    </ul>
  );
}

export default async function OverviewPage() {
  await requireAdmin();
  const [rows, cv, [passkeys], recent] = await Promise.all([
    getDb().select().from(posts).orderBy(desc(posts.editedAt)),
    getCvState(),
    getDb().select({ count: count() }).from(passkey),
    getDb().select().from(activity).orderBy(desc(activity.createdAt)).limit(6),
  ]);
  const all = rows.map(postRow);
  const drafts = all.filter((post) => post.state === "draft" || post.changed);
  const scheduled = all.filter((post) => post.state === "scheduled");
  const published = all
    .filter((post) => post.state === "published")
    .sort((a, b) => b.publishedAt!.localeCompare(a.publishedAt!));

  return (
    <>
      <PageHeader title="Overview">
        <NewPostButton />
      </PageHeader>
      {passkeys.count < 2 && (
        <Notice>
          You have only one passkey. If you lose that device you are locked out.{" "}
          <Link href="/admin/account" className="font-semibold underline">
            Add a second one
          </Link>
          .
        </Notice>
      )}
      <div className="grid gap-5 lg:grid-cols-2">
        <Card title="In progress">
          <PostLinks
            posts={drafts}
            empty="No unfinished posts."
            date={(post) => `Edited ${formatDateTime(post.editedAt)}`}
          />
        </Card>
        <Card title="Scheduled">
          <PostLinks
            posts={scheduled}
            empty="Nothing is scheduled."
            date={(post) => `Goes live ${formatDateTime(post.publishedAt!)}`}
          />
        </Card>
        <Card title="Recently published">
          <PostLinks
            posts={published}
            empty="Nothing published yet."
            date={(post) => formatDateTime(post.publishedAt!)}
          />
        </Card>
        <Card
          title="CV"
          action={
            <LinkButton small href="/admin/cv">
              Edit CV
            </LinkButton>
          }
        >
          <p className="mb-2">
            {cv.hasDraft ? (
              <Badge tone="amber">Unpublished changes</Badge>
            ) : (
              <Badge tone="green">Up to date</Badge>
            )}
          </p>
          <p className="text-sm">
            {cv.version
              ? `Version ${cv.version.id}, published ${formatDateTime(cv.version.createdAt)}`
              : "Showing the version built into the site. Nothing has been published from here yet."}
          </p>
          {cv.editedAt && (
            <p className="mt-1 text-sm">
              Draft edited {formatDateTime(cv.editedAt)}
            </p>
          )}
        </Card>
        <div className="lg:col-span-2">
          <Card
            title="Recent activity"
            action={
              <LinkButton small href="/admin/account">
                See all
              </LinkButton>
            }
          >
            <ul className="flex flex-col gap-2 text-sm">
              {recent.map((item) => (
                <li key={item.id} className="flex flex-wrap gap-x-3">
                  <span className="w-40 shrink-0 text-slate-500 dark:text-slate-400">
                    {formatDateTime(item.createdAt)}
                  </span>
                  <span className="min-w-0 break-words">{item.text}</span>
                </li>
              ))}
              {!recent.length && <li>Nothing yet.</li>}
            </ul>
          </Card>
        </div>
      </div>
    </>
  );
}
