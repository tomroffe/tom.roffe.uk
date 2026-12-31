import { desc } from "drizzle-orm";
import { getDb } from "@/db";
import { posts } from "@/db/schema";
import { requireAdmin } from "@/lib/auth";
import { PageHeader } from "../../ui/elements";
import NewPostButton from "./new-post-button";
import PostTable from "./post-table";
import { postRow } from "./post-row";

export default async function PostsPage() {
  await requireAdmin();
  const rows = await getDb().select().from(posts).orderBy(desc(posts.editedAt));
  return (
    <>
      <PageHeader title="Posts">
        <NewPostButton />
      </PageHeader>
      <PostTable posts={rows.map(postRow)} />
    </>
  );
}
