import { eq } from "drizzle-orm";
import { notFound } from "next/navigation";
import { z } from "zod";
import { getDb } from "@/db";
import { posts } from "@/db/schema";
import { requireAdmin } from "@/lib/auth";
import { draftOf, publicOf } from "@/lib/posts";
import PostEditor from "../post-editor";
import { postState } from "../post-row";

export default async function EditPostPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  await requireAdmin();
  const { id } = await params;
  if (!z.uuid().safeParse(id).success) notFound();
  const [post] = await getDb().select().from(posts).where(eq(posts.id, id));
  if (!post) notFound();
  const state = postState(post);

  return (
    <PostEditor
      key={post.id}
      id={post.id}
      initial={draftOf(post)}
      rev={post.rev}
      state={state}
      live={state === "draft" ? null : publicOf(post)}
      publishedAt={post.publishedAt?.toISOString() ?? null}
      previewToken={post.previewToken}
    />
  );
}
