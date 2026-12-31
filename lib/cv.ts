import "server-only";
import { desc, eq } from "drizzle-orm";
import { fallbackCv, type CvData } from "@/app/cv/data";
import { getDb } from "@/db";
import { cvDraft, cvVersions } from "@/db/schema";
import { cvSchema } from "./cv-schema";
import { cachedRead } from "./public-read";

export const CV_ROW = 1;

export async function queryPublishedCv() {
  const [row] = await getDb()
    .select()
    .from(cvVersions)
    .where(eq(cvVersions.kind, "published"))
    .orderBy(desc(cvVersions.id))
    .limit(1);
  return row ?? null;
}

/** The public CV, or the file while none is published or readable. */
export async function getCv(): Promise<CvData> {
  const published = (await cachedRead("cv", queryPublishedCv))?.value;
  if (!published) return fallbackCv;
  // Guards against data saved by a different release of the site.
  const parsed = cvSchema.safeParse(published.data);
  if (parsed.success) return parsed.data;
  console.error(`CV: version ${published.id} is not valid`);
  return fallbackCv;
}

export type CvState = {
  data: CvData;
  /** What the public sees now. */
  live: CvData;
  rev: number;
  hasDraft: boolean;
  editedAt: Date | null;
  version: { id: number; createdAt: Date } | null;
};

/** For the admin area: always read fresh. */
export async function getCvState(): Promise<CvState> {
  const [published, [draft]] = await Promise.all([
    queryPublishedCv(),
    getDb().select().from(cvDraft).where(eq(cvDraft.id, CV_ROW)),
  ]);
  const live = published?.data ?? fallbackCv;
  return {
    data: draft?.data ?? live,
    live,
    rev: draft?.rev ?? 0,
    hasDraft: Boolean(draft?.data),
    editedAt: draft?.data ? draft.editedAt : null,
    version: published && { id: published.id, createdAt: published.createdAt },
  };
}
