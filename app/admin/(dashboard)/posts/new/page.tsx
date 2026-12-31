import { requireAdmin } from "@/lib/auth";
import PostEditor from "../post-editor";

export default async function NewPostPage() {
  await requireAdmin();
  return (
    <PostEditor
      id={null}
      published={false}
      initial={{ title: "", slug: "", summary: "", tags: "", body: "" }}
    />
  );
}
