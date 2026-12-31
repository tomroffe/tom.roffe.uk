import { eq } from "drizzle-orm";
import { z } from "zod";
import { getDb } from "@/db";
import { posts } from "@/db/schema";
import { draftResponse, fail, guard, readDraft } from "@/lib/admin-api";
import { draftSchema } from "@/lib/post-schema";
import { saveDraft } from "@/lib/post-store";
import { draftOf } from "@/lib/posts";

const postId = (request: Request) =>
  z.uuid().safeParse(new URL(request.url).searchParams.get("id")).data;

export async function GET(request: Request): Promise<Response> {
  const refused = await guard(request);
  if (refused) return refused;
  const id = postId(request);
  if (!id) return fail(404, "This post no longer exists.");
  const [row] = await getDb().select().from(posts).where(eq(posts.id, id));
  if (!row) return fail(404, "This post no longer exists.");
  return Response.json({ rev: row.rev, value: draftOf(row) });
}

export async function POST(request: Request): Promise<Response> {
  const refused = await guard(request);
  if (refused) return refused;
  const id = postId(request);
  if (!id) return fail(404, "This post no longer exists.");
  const { input, error } = await readDraft(request, draftSchema);
  if (error) return error;
  return draftResponse(
    await saveDraft(id, input.value, input.rev, input.keepVersion),
  );
}
