import { eq } from "drizzle-orm";
import { z } from "zod";
import { getDb } from "@/db";
import { images } from "@/db/schema";

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ id: string }> },
): Promise<Response> {
  const { id } = await params;
  if (!z.uuid().safeParse(id).success) {
    return new Response("Not found", { status: 404 });
  }
  try {
    const [image] = await getDb()
      .select({ type: images.type, data: images.data })
      .from(images)
      .where(eq(images.id, id));
    if (!image) return new Response("Not found", { status: 404 });
    return new Response(new Uint8Array(image.data), {
      headers: {
        "Content-Type": image.type,
        // An image never changes: a new upload gets a new address.
        "Cache-Control": "public, max-age=31536000, immutable",
      },
    });
  } catch (error) {
    console.error("Image:", error instanceof Error ? error.message : error);
    return new Response("Temporarily unavailable", {
      status: 503,
      headers: { "Cache-Control": "no-store" },
    });
  }
}
