import { desc, eq } from "drizzle-orm";
import { notFound } from "next/navigation";
import { z } from "zod";
import Diff from "@/app/admin/ui/diff";
import { EmptyState, PageHeader } from "@/app/admin/ui/elements";
import VersionList from "@/app/admin/ui/version-list";
import { getDb } from "@/db";
import { posts, postVersions } from "@/db/schema";
import { requireAdmin } from "@/lib/auth";
import type { PostInput } from "@/lib/post-schema";
import { MAX_VERSIONS } from "@/lib/post-store";
import { draftOf } from "@/lib/posts";
import RestoreButton from "./restore-button";

const asText = (post: PostInput) =>
  `Title: ${post.title}\nAddress: ${post.slug}\nTags: ${post.tags}\nSummary: ${post.summary}\n\n${post.body}\n`;

export default async function PostHistoryPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ v?: string | string[] }>;
}) {
  await requireAdmin();
  const { id } = await params;
  const { v } = await searchParams;
  if (!z.uuid().safeParse(id).success) notFound();
  const [[post], versions] = await Promise.all([
    getDb().select().from(posts).where(eq(posts.id, id)),
    getDb()
      .select()
      .from(postVersions)
      .where(eq(postVersions.postId, id))
      .orderBy(desc(postVersions.createdAt)),
  ]);
  if (!post) notFound();
  const selected = versions.find((version) => version.id === v) ?? versions[0];

  return (
    <>
      <PageHeader
        title="History"
        back={{ href: `/admin/posts/${id}`, label: "Back to the post" }}
        description={`A version is kept each time you press Save or publish, up to ${MAX_VERSIONS}. Restoring one only changes the draft.`}
      />
      {!selected && (
        <EmptyState>
          Nothing here yet. Press Save in the editor to keep a version.
        </EmptyState>
      )}
      {selected && (
        <div className="grid gap-6 lg:grid-cols-[17rem_minmax(0,1fr)]">
          <VersionList
            versions={versions}
            selected={selected.id}
            path={`/admin/posts/${id}/history`}
          />
          <div>
            <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
              <h2 className="font-semibold text-slate-900 dark:text-white">
                From this version to the current draft
              </h2>
              <RestoreButton id={id} versionId={selected.id} />
            </div>
            <Diff from={asText(selected.content)} to={asText(draftOf(post))} />
          </div>
        </div>
      )}
    </>
  );
}
