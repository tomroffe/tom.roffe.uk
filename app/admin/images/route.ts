import { getDb } from "@/db";
import { images } from "@/db/schema";
import { isAdmin } from "@/lib/auth";
import { detectImageType, MAX_IMAGE_BYTES } from "@/lib/image-type";

const fail = (status: number, error: string) =>
  Response.json({ error }, { status });

/** Reads the body, giving up as soon as it is too large. */
async function readLimited(request: Request): Promise<Buffer | null> {
  const chunks: Uint8Array[] = [];
  let size = 0;
  const reader = request.body?.getReader();
  while (reader) {
    const { done, value } = await reader.read();
    if (done) break;
    size += value.byteLength;
    if (size > MAX_IMAGE_BYTES) {
      await reader.cancel();
      return null;
    }
    chunks.push(value);
  }
  return Buffer.concat(chunks);
}

export async function POST(request: Request): Promise<Response> {
  if (!(await isAdmin())) return fail(401, "You are signed out.");
  // Other sites cannot send the session cookie; this is a second check.
  const origin = new URL(process.env.BETTER_AUTH_URL!).origin;
  if (request.headers.get("origin") !== origin) {
    return fail(403, "Uploads must come from this site.");
  }
  const data = await readLimited(request);
  if (!data) return fail(413, "Images can be up to 2 MB.");
  const type = detectImageType(data);
  if (!type) return fail(415, "Use a PNG, JPEG, WebP or GIF image.");

  const [image] = await getDb()
    .insert(images)
    .values({ type, data })
    .returning({ id: images.id });
  return Response.json({ url: `/blog/images/${image.id}` });
}
