import { guard } from "@/lib/admin-api";
import { getCvState } from "@/lib/cv";
import { cvSchema } from "@/lib/cv-schema";

/** The published CV, ready to replace app/cv/data.json. */
export async function GET(request: Request): Promise<Response> {
  const refused = await guard(request);
  if (refused) return refused;
  const { live } = await getCvState();
  // Parsing puts the fields back in order.
  return new Response(`${JSON.stringify(cvSchema.parse(live), null, 2)}\n`, {
    headers: {
      "Content-Type": "application/json",
      "Content-Disposition": 'attachment; filename="data.json"',
      "Cache-Control": "no-store",
    },
  });
}
