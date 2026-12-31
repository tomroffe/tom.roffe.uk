import { desc } from "drizzle-orm";
import { getDb } from "@/db";
import { images } from "@/db/schema";
import { fail, guard, readLimited } from "@/lib/admin-api";
import { detectImageType, MAX_IMAGE_BYTES } from "@/lib/image-type";

/** For the picker in the post editor. */
export async function GET(request: Request): Promise<Response> {
  const refused = await guard(request);
  if (refused) return refused;
  const list = await getDb()
    .select({ id: images.id, name: images.name })
    .from(images)
    .orderBy(desc(images.createdAt));
  return Response.json(list);
}

/** The name is sent in the address, because headers only allow plain text. */
export async function POST(request: Request): Promise<Response> {
  const refused = await guard(request);
  if (refused) return refused;
  const data = await readLimited(request, MAX_IMAGE_BYTES);
  if (!data) return fail(413, "Images can be up to 2 MB.");
  const type = detectImageType(data);
  if (!type) return fail(415, "Use a PNG, JPEG, WebP or GIF image.");
  const name = (new URL(request.url).searchParams.get("name") ?? "")
    .replaceAll("\0", "")
    .slice(0, 200);
  const [image] = await getDb()
    .insert(images)
    .values({ type, data, name })
    .returning({ id: images.id });
  return Response.json({ id: image.id });
}
