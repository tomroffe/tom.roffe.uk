import { draftResponse, guard, readDraft } from "@/lib/admin-api";
import { getCvState } from "@/lib/cv";
import { cvDraftSchema } from "@/lib/cv-schema";
import { saveCvDraft } from "@/lib/cv-store";

export async function GET(request: Request): Promise<Response> {
  const refused = await guard(request);
  if (refused) return refused;
  const { rev, data } = await getCvState();
  return Response.json({ rev, value: data });
}

export async function POST(request: Request): Promise<Response> {
  const refused = await guard(request);
  if (refused) return refused;
  const { input, error } = await readDraft(request, cvDraftSchema);
  if (error) return error;
  return draftResponse(
    await saveCvDraft(input.value, input.rev, input.keepVersion),
  );
}
