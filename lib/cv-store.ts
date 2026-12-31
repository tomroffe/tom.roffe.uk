import "server-only";
import { and, desc, eq, inArray, ne } from "drizzle-orm";
import { fallbackCv, type CvData } from "@/app/cv/data";
import { getDb } from "@/db";
import { cvDraft, cvVersions } from "@/db/schema";
import { CV_ROW } from "./cv";
import { cleanCv, cvSchema } from "./cv-schema";

// Every change to the CV. The callers check who is signed in.

const MAX_VERSIONS = 50;

type Tx = Parameters<Parameters<ReturnType<typeof getDb>["transaction"]>[0]>[0];
type Context = {
  tx: Tx;
  rev: number;
  live: CvData;
  data: CvData;
  hasDraft: boolean;
};

export type CvIssue = { path: string; message: string };

const same = (a: CvData, b: CvData) => canonical(a) === canonical(b);

/** Text that is equal for equal CVs: PostgreSQL does not keep key order. */
const canonical = (value: unknown): string =>
  JSON.stringify(value, (_key, item) =>
    item && typeof item === "object" && !Array.isArray(item)
      ? Object.fromEntries(
          Object.entries(item).sort(([a], [b]) => (a < b ? -1 : 1)),
        )
      : item,
  );

/** Runs one change with the draft row locked. */
function change<T>(work: (context: Context) => Promise<T>): Promise<T> {
  return getDb().transaction(async (tx) => {
    await tx.insert(cvDraft).values({ id: CV_ROW }).onConflictDoNothing();
    const [draft] = await tx
      .select()
      .from(cvDraft)
      .where(eq(cvDraft.id, CV_ROW))
      .for("update");
    const [published] = await tx
      .select()
      .from(cvVersions)
      .where(eq(cvVersions.kind, "published"))
      .orderBy(desc(cvVersions.id))
      .limit(1);
    const live = published?.data ?? fallbackCv;
    return work({
      tx,
      rev: draft.rev,
      live,
      data: draft.data ?? live,
      hasDraft: Boolean(draft.data),
    });
  });
}

const setDraft = async ({ tx, rev }: Context, data: CvData | null) => {
  await tx
    .update(cvDraft)
    .set({ data, rev: rev + 1, editedAt: new Date() })
    .where(eq(cvDraft.id, CV_ROW));
  return rev + 1;
};

async function addVersion(tx: Tx, kind: "saved" | "published", data: CvData) {
  const [last] = await tx
    .select()
    .from(cvVersions)
    .orderBy(desc(cvVersions.id))
    .limit(1);
  if (kind === "saved" && last && same(last.data, data)) return last.id;
  const [added] = await tx
    .insert(cvVersions)
    .values({ kind, data })
    .returning({ id: cvVersions.id });
  // The newest published version is the public CV, so it is never removed.
  const all = await tx
    .select({ id: cvVersions.id, kind: cvVersions.kind })
    .from(cvVersions)
    .orderBy(desc(cvVersions.id));
  const live = all.find((version) => version.kind === "published")?.id ?? 0;
  const old = all.slice(MAX_VERSIONS).map((version) => version.id);
  if (old.length) {
    await tx
      .delete(cvVersions)
      .where(and(inArray(cvVersions.id, old), ne(cvVersions.id, live)));
  }
  return added.id;
}

const conflict = ({ rev, data }: Context) => ({
  ok: false as const,
  error: "The CV was changed somewhere else.",
  conflict: { rev, value: data },
});

export const saveCvDraft = (data: CvData, rev: number, keepVersion: boolean) =>
  change(async (context) => {
    if (context.rev !== rev) return conflict(context);
    let next = rev;
    if (!same(data, context.data)) {
      next = await setDraft(context, same(data, context.live) ? null : data);
    }
    if (keepVersion) await addVersion(context.tx, "saved", data);
    return { ok: true as const, rev: next };
  });

export const publishCv = (rev: number) =>
  change(async (context) => {
    if (context.rev !== rev) return conflict(context);
    const parsed = cvSchema.safeParse(cleanCv(context.data));
    if (!parsed.success) {
      return { ok: false as const, error: "Some details are missing." };
    }
    const version = await addVersion(context.tx, "published", parsed.data);
    return {
      ok: true as const,
      rev: await setDraft(context, null),
      value: parsed.data,
      version,
    };
  });

/** Goes back to the public version. The edits stay in the history. */
export const discardCvDraft = () =>
  change(async (context) => {
    if (context.hasDraft) await addVersion(context.tx, "saved", context.data);
    return {
      ok: true as const,
      rev: await setDraft(context, null),
      value: context.live,
    };
  });

/** Copies an old version into the draft. The current draft is kept too. */
export const restoreCvVersion = (id: number) =>
  change(async (context) => {
    const [version] = await context.tx
      .select()
      .from(cvVersions)
      .where(eq(cvVersions.id, id));
    if (!version) {
      return { ok: false as const, error: "This version no longer exists." };
    }
    if (context.hasDraft) await addVersion(context.tx, "saved", context.data);
    const data = same(version.data, context.live) ? null : version.data;
    return {
      ok: true as const,
      rev: await setDraft(context, data),
      value: version.data,
    };
  });
