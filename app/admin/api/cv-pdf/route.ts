import { sql } from "drizzle-orm";
import { getDb } from "@/db";
import { cvPdfs } from "@/db/schema";
import { logActivity } from "@/lib/activity";
import { fail, guard, readLimited } from "@/lib/admin-api";
import { isCvStyle, isPdf, MAX_PDF_BYTES } from "@/lib/cv-pdf";

export async function POST(request: Request): Promise<Response> {
  const refused = await guard(request);
  if (refused) return refused;
  const style = new URL(request.url).searchParams.get("style");
  if (!isCvStyle(style)) return fail(404, "There is no such CV style.");
  const data = await readLimited(request, MAX_PDF_BYTES);
  if (!data) return fail(413, "PDFs can be up to 5 MB.");
  if (!isPdf(data)) return fail(415, "This file is not a PDF.");
  await getDb()
    .insert(cvPdfs)
    .values({ style, data })
    .onConflictDoUpdate({
      target: cvPdfs.style,
      set: { data, uploadedAt: sql`now()` },
    });
  await logActivity(`Uploaded the ${style} CV as a PDF`);
  return Response.json({ ok: true });
}
