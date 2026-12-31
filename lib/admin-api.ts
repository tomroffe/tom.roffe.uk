import "server-only";
import { z } from "zod";
import { isAdmin } from "./auth";

export const fail = (status: number, error: string) =>
  Response.json({ error }, { status });

/** An error response, or null when the request may continue. */
export async function guard(request: Request): Promise<Response | null> {
  if (!(await isAdmin())) return fail(401, "You are signed out.");
  if (request.method === "GET") return null;
  // Other sites cannot send the session cookie; this is a second check.
  const origin = new URL(process.env.BETTER_AUTH_URL!).origin;
  return request.headers.get("origin") === origin
    ? null
    : fail(403, "Requests must come from this site.");
}

/** Reads the body, giving up as soon as it is too large. */
export async function readLimited(
  request: Request,
  maxBytes: number,
): Promise<Buffer | null> {
  const chunks: Uint8Array[] = [];
  let size = 0;
  const reader = request.body?.getReader();
  while (reader) {
    const { done, value } = await reader.read();
    if (done) break;
    size += value.byteLength;
    if (size > maxBytes) {
      await reader.cancel();
      return null;
    }
    chunks.push(value);
  }
  return Buffer.concat(chunks);
}

const MAX_DRAFT_BYTES = 2 * 1024 * 1024;

/** Reads what useAutosave() sends. */
export async function readDraft<T>(request: Request, value: z.ZodType<T>) {
  const data = await readLimited(request, MAX_DRAFT_BYTES);
  if (!data) return { error: fail(413, "This is too long to save.") };
  let json: unknown;
  try {
    // PostgreSQL cannot store the character with code zero.
    json = JSON.parse(data.toString("utf8"), (_key, item) =>
      typeof item === "string" ? item.replaceAll("\0", "") : item,
    );
  } catch {
    return { error: fail(400, "The request could not be read.") };
  }
  const schema = z.object({
    rev: z.number().int(),
    keepVersion: z.boolean(),
    value,
  });
  const parsed = schema.safeParse(json);
  return parsed.success
    ? { input: parsed.data }
    : { error: fail(422, parsed.error.issues[0].message) };
}

/** The answer that useAutosave() expects. */
export const draftResponse = (
  result: { ok: boolean } & Record<string, unknown>,
) =>
  Response.json(result, {
    status: result.ok ? 200 : result.conflict ? 409 : 422,
  });
