import { readFile } from "node:fs/promises";
import path from "node:path";
import { eq } from "drizzle-orm";
import { getDb } from "@/db";
import { cvPdfs } from "@/db/schema";
import { attempt } from "@/lib/public-read";
import { isCvStyle } from "@/lib/cv-pdf";

// next.config.ts sends /tom-roffe-cv-<style>.pdf here, so old links work too.
export async function GET(
  _request: Request,
  { params }: { params: Promise<{ style: string }> },
): Promise<Response> {
  const { style } = await params;
  if (!isCvStyle(style)) return new Response("Not found", { status: 404 });

  const uploaded = await attempt(async () => {
    const [row] = await getDb()
      .select({ data: cvPdfs.data })
      .from(cvPdfs)
      .where(eq(cvPdfs.style, style));
    return row;
  });
  const name = `tom-roffe-cv-${style}.pdf`;
  const data =
    uploaded?.value?.data ??
    (await readFile(path.join(process.cwd(), "public", name)));
  return new Response(new Uint8Array(data), {
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": `inline; filename="${name}"`,
      "Cache-Control": "no-cache",
    },
  });
}
