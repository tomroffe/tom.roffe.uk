import { eq } from "drizzle-orm";
import { notFound } from "next/navigation";
import { z } from "zod";
import { getDb } from "@/db";
import { posts } from "@/db/schema";
import { requireAdmin } from "@/lib/auth";
import PostEditor from "../post-editor";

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

  return (
    <PostEditor
      key={post.id}
      id={post.id}
      published={post.status === "published"}
      initial={{
        title: post.title,
        slug: post.slug,
        summary: post.summary,
        tags: post.tags.join(", "),
        body: post.body,
      }}
    />
  );
}
