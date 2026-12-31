import "server-only";
import { randomBytes } from "node:crypto";
import { DrizzleQueryError, desc, eq, inArray, sql } from "drizzle-orm";
import { getDb } from "@/db";
import { images, posts, postVersions } from "@/db/schema";
import {
  parseTags,
  postSchema,
  sameContent,
  type PostInput,
} from "./post-schema";
import { draftOf, publicOf } from "./posts";

// Every change to a post. The callers check who is signed in.

export const MAX_VERSIONS = 50;

type Row = typeof posts.$inferSelect;
type Tx = Parameters<Parameters<ReturnType<typeof getDb>["transaction"]>[0]>[0];
export type FieldErrors = Partial<Record<keyof PostInput, string>>;
export type Failure = { ok: false; error: string; fields?: FieldErrors };
export type Conflict = {
  ok: false;
  error: string;
  conflict: { rev: number; value: PostInput };
  fields?: undefined;
};

const MISSING: Failure = { ok: false, error: "This post no longer exists." };
const conflict = (row: Row): Conflict => ({
  ok: false,
  error: "This post was changed somewhere else.",
  conflict: { rev: row.rev, value: draftOf(row) },
});

/** Runs one change with the row locked, so changes happen one at a time. */
function change<T>(
  id: string,
  work: (tx: Tx, row: Row) => Promise<T>,
): Promise<T | Failure> {
  return getDb().transaction(async (tx) => {
    const [row] = await tx
      .select()
      .from(posts)
      .where(eq(posts.id, id))
      .for("update");
    return row ? work(tx, row) : MISSING;
  });
}

/** Adds to the history, unless nothing changed since the last version. */
async function addVersion(
  tx: Tx,
  postId: string,
  kind: "saved" | "published",
  content: PostInput,
) {
  const versions = await tx
    .select({ id: postVersions.id, kind: postVersions.kind })
    .from(postVersions)
    .where(eq(postVersions.postId, postId))
    .orderBy(desc(postVersions.createdAt));
  if (versions[0] && kind === "saved") {
    const [last] = await tx
      .select({ content: postVersions.content })
      .from(postVersions)
      .where(eq(postVersions.id, versions[0].id));
    if (sameContent(last.content, content)) return;
  }
  await tx
    .insert(postVersions)
    // now() is fixed for a whole transaction; versions need their own times.
    .values({ postId, kind, content, createdAt: sql`clock_timestamp()` });
  const old = versions.slice(MAX_VERSIONS - 1).map((version) => version.id);
  if (old.length) {
    await tx.delete(postVersions).where(inArray(postVersions.id, old));
  }
}

const edited = (row: Row) => ({ rev: row.rev + 1, editedAt: new Date() });

/** Returns a new, empty post, or the last one if it was never touched. */
export async function createPost(): Promise<string> {
  const [unused] = await getDb()
    .select({ id: posts.id })
    .from(posts)
    .where(sql`${posts.rev} = 0 and ${posts.title} = ''`)
    .limit(1);
  if (unused) return unused.id;
  const id = crypto.randomUUID();
  // The address has to be unique, so the id stands in until one is published.
  await getDb().insert(posts).values({ id, slug: id, title: "" });
  return id;
}

export const saveDraft = (
  id: string,
  input: PostInput,
  rev: number,
  keepVersion: boolean,
) =>
  change(id, async (tx, row) => {
    if (row.rev !== rev) return conflict(row);
    const next = edited(row);
    if (sameContent(input, draftOf(row))) {
      if (keepVersion) await addVersion(tx, id, "saved", input);
      return { ok: true as const, rev: row.rev };
    }
    const draft = sameContent(input, publicOf(row)) ? null : input;
    await tx
      .update(posts)
      .set({ draft, ...next })
      .where(eq(posts.id, id));
    if (keepVersion) await addVersion(tx, id, "saved", input);
    return { ok: true as const, rev: next.rev };
  });

/** Makes the draft public now, or at a later time. */
export async function publish(id: string, rev: number, at: Date | null) {
  try {
    return await change(id, async (tx, row) => {
      if (row.rev !== rev) return conflict(row);
      const draft = draftOf(row);
      const parsed = postSchema.safeParse(draft);
      if (!parsed.success) {
        const fields: FieldErrors = {};
        for (const issue of parsed.error.issues) {
          fields[issue.path[0] as keyof PostInput] ??= issue.message;
        }
        return {
          ok: false as const,
          error: "Some details are missing.",
          fields,
        };
      }
      const now = new Date();
      const wasLive =
        row.status === "published" && row.publishedAt && row.publishedAt <= now;
      if (at && (wasLive || at <= now)) {
        const error = wasLive
          ? "This post is already public, so it can't be scheduled."
          : "Pick a time in the future.";
        return { ok: false as const, error };
      }
      // A post that was public before keeps its original date.
      const first =
        row.publishedAt && row.publishedAt <= now ? row.publishedAt : now;
      const publishedAt = at ?? first;
      const next = edited(row);
      await tx
        .update(posts)
        .set({
          ...parsed.data,
          tags: parseTags(parsed.data.tags),
          status: "published",
          publishedAt,
          updatedAt: at ?? now,
          draft: null,
          ...next,
        })
        .where(eq(posts.id, id));
      await addVersion(tx, id, "published", draft);
      return { ok: true as const, rev: next.rev, title: parsed.data.title };
    });
  } catch (error) {
    const cause = error instanceof DrizzleQueryError ? error.cause : error;
    // 23505: PostgreSQL's code for a duplicate value
    if ((cause as { code?: string } | undefined)?.code === "23505") {
      const message = "Another post already uses this address.";
      return { ok: false as const, error: message, fields: { slug: message } };
    }
    throw error;
  }
}

/** Hides a public post, or cancels a scheduled one. */
export const unpublish = (id: string) =>
  change(id, async (tx, row) => {
    const future = row.publishedAt && row.publishedAt > new Date();
    const next = edited(row);
    await tx
      .update(posts)
      .set({
        status: "draft",
        publishedAt: future ? null : row.publishedAt,
        ...next,
      })
      .where(eq(posts.id, id));
    return { ok: true as const, rev: next.rev, title: row.title };
  });

/** Goes back to the public version. The edits stay in the history. */
export const discardDraft = (id: string) =>
  change(id, async (tx, row) => {
    if (row.draft) await addVersion(tx, id, "saved", row.draft);
    const next = edited(row);
    await tx
      .update(posts)
      .set({ draft: null, ...next })
      .where(eq(posts.id, id));
    return { ok: true as const, rev: next.rev, value: publicOf(row) };
  });

/** Copies an old version into the draft. The current draft is kept too. */
export const restoreVersion = (id: string, versionId: string) =>
  change(id, async (tx, row) => {
    const [version] = await tx
      .select()
      .from(postVersions)
      .where(eq(postVersions.id, versionId));
    if (version?.postId !== id) return MISSING;
    await addVersion(tx, id, "saved", draftOf(row));
    const draft = sameContent(version.content, publicOf(row))
      ? null
      : version.content;
    await tx
      .update(posts)
      .set({ draft, ...edited(row) })
      .where(eq(posts.id, id));
    return { ok: true as const };
  });

export async function duplicatePost(id: string) {
  const [row] = await getDb().select().from(posts).where(eq(posts.id, id));
  if (!row) return MISSING;
  const copy = crypto.randomUUID();
  const source = draftOf(row);
  const draft = {
    ...source,
    title: `Copy of ${source.title}`.slice(0, 200),
    slug: "",
  };
  await getDb()
    .insert(posts)
    .values({ id: copy, slug: copy, title: "", draft, rev: 1 });
  return { ok: true as const, id: copy };
}

export async function deletePost(id: string) {
  const [row] = await getDb().delete(posts).where(eq(posts.id, id)).returning();
  return row ? { ok: true as const, title: draftOf(row).title } : MISSING;
}

/** A new link replaces the old one, which stops working. */
export async function setPreviewLink(id: string, on: boolean) {
  const token = on ? randomBytes(32).toString("base64url") : null;
  const [row] = await getDb()
    .update(posts)
    .set({ previewToken: token })
    .where(eq(posts.id, id))
    .returning({ id: posts.id });
  return row ? { ok: true as const, token } : MISSING;
}

export type ImageUse = {
  postId: string;
  title: string;
  where: "public" | "draft" | "history";
};

/** Which posts use each image. */
export async function imageUses(): Promise<Map<string, ImageUse[]>> {
  const found = await getDb().execute<{
    image: string;
    post_id: string;
    title: string;
    place: number;
  }>(sql`
    select lower(m[1]) as image, post_id, min(place) as place,
      (select coalesce(nullif(p.draft->>'title', ''), nullif(p.title, ''), 'Untitled')
       from ${posts} p where p.id = post_id) as title
    from (
      select id as post_id, case status when 'published' then 0 else 1 end as place, body from ${posts}
      union all
      select id, 1, draft->>'body' from ${posts} where draft is not null
      union all
      select post_id, 2, content->>'body' from ${postVersions}
    ) used, regexp_matches(body, '/blog/images/([0-9a-f-]{36})', 'gi') m
    group by 1, 2 order by 3`);
  const uses = new Map<string, ImageUse[]>();
  for (const row of found.rows) {
    const list = uses.get(row.image) ?? [];
    const where = (["public", "draft", "history"] as const)[row.place];
    list.push({ postId: row.post_id, title: row.title, where });
    uses.set(row.image, list);
  }
  return uses;
}

/** Refuses an image that is in use, unless `force` is set. */
export async function deleteImage(id: string, force: boolean) {
  if (!force && (await imageUses()).has(id)) {
    return { ok: false as const, error: "This image is used in a post." };
  }
  const [row] = await getDb()
    .delete(images)
    .where(eq(images.id, id))
    .returning({ name: images.name });
  return row
    ? { ok: true as const, name: row.name }
    : { ok: false as const, error: "This image no longer exists." };
}
