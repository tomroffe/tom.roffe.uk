import { eq } from "drizzle-orm";
import {
  afterAll,
  beforeAll,
  beforeEach,
  describe,
  expect,
  it,
  vi,
} from "vitest";
import { fallbackCv } from "@/app/cv/data";
import type { PostInput } from "@/lib/post-schema";

// Needs an empty database: TEST_DATABASE_URL=postgres://... npm test
const url = process.env.TEST_DATABASE_URL;

vi.mock("next/server", () => ({ connection: async () => {} }));

const load = async () => ({
  db: (await import("@/db")).getDb(),
  schema: await import("@/db/schema"),
  store: await import("@/lib/post-store"),
  posts: await import("@/lib/posts"),
  cvStore: await import("@/lib/cv-store"),
  cv: await import("@/lib/cv"),
  passkeys: await import("@/lib/passkey-store"),
  links: await import("@/lib/device-link"),
  reads: await import("@/lib/public-read"),
});

const content = (change: Partial<PostInput> = {}): PostInput => ({
  title: "Hello",
  slug: "hello",
  summary: "",
  tags: "devops",
  body: "One",
  ...change,
});

describe.skipIf(!url)("with a database", () => {
  let all: Awaited<ReturnType<typeof load>>;

  beforeAll(async () => {
    vi.stubEnv("DATABASE_URL", url!);
    vi.stubEnv("BETTER_AUTH_SECRET", "s".repeat(40));
    const { runMigrations } = await import("@/db/migrate");
    // Two at once, as when both servers start together.
    await Promise.all([runMigrations(url!), runMigrations(url!)]);
    all = await load();
  });
  beforeEach(async () => {
    const { db, schema } = all;
    await db.delete(schema.posts);
    await db.delete(schema.images);
    await db.delete(schema.cvDraft);
    await db.delete(schema.cvVersions);
    await db.delete(schema.passkey);
    all.reads.clearPublicReads();
  });
  afterAll(() => vi.unstubAllEnvs());

  /** Creates a post and saves its first draft. */
  const draft = async (change: Partial<PostInput> = {}) => {
    const id = await all.store.createPost();
    const saved = await all.store.saveDraft(id, content(change), 0, false);
    if (!saved.ok) throw new Error(saved.error);
    return { id, rev: saved.rev };
  };
  const live = async (change: Partial<PostInput> = {}) => {
    const { id, rev } = await draft(change);
    const result = await all.store.publish(id, rev, null);
    if (!result.ok) throw new Error(result.error);
    return { id, rev: result.rev };
  };
  // The admin actions clear the cache after each change.
  const fresh = () => all.reads.clearPublicReads();
  const publicSlugs = async () => {
    fresh();
    return (await all.posts.getPosts())!.map((post) => post.slug);
  };

  it("has exactly one possible author", async () => {
    const users = await all.db.select().from(all.schema.user);
    expect(users.map((user) => user.id)).toEqual(["admin"]);
  });

  it("reuses an untouched new post", async () => {
    const id = await all.store.createPost();
    expect(await all.store.createPost()).toBe(id);
    await all.store.saveDraft(id, content(), 0, false);
    expect(await all.store.createPost()).not.toBe(id);
  });

  it("never shows drafts", async () => {
    await draft();
    expect(await publicSlugs()).toEqual([]);
    expect(await all.posts.getPost("hello")).toEqual({ status: "missing" });
  });

  it("keeps edits to a public post private until they are published", async () => {
    const { id, rev } = await live();
    const edit = content({ title: "New", slug: "new", body: "Two" });
    const saved = await all.store.saveDraft(id, edit, rev, false);
    expect(await publicSlugs()).toEqual(["hello"]);
    expect(await all.posts.getPost("hello")).toMatchObject({
      post: { title: "Hello", body: "One" },
    });
    if (!saved.ok) throw new Error();
    await all.store.publish(id, saved.rev, null);
    fresh();
    expect(await all.posts.getPost("new")).toMatchObject({
      post: { title: "New", body: "Two" },
    });
  });

  it("discards edits, but keeps them in the history", async () => {
    const { id, rev } = await live();
    await all.store.saveDraft(id, content({ body: "Oops" }), rev, false);
    expect(await all.store.discardDraft(id)).toMatchObject({
      value: { body: "One" },
    });
    const versions = await all.db.select().from(all.schema.postVersions);
    expect(versions.map((version) => version.content.body).sort()).toEqual([
      "One",
      "Oops",
    ]);
  });

  it("hides scheduled posts until their time", async () => {
    const { id, rev } = await draft();
    const at = new Date(Date.now() + 3_600_000);
    expect((await all.store.publish(id, rev, at)).ok).toBe(true);
    expect(await publicSlugs()).toEqual([]);
    expect(await all.posts.getPost("hello")).toEqual({ status: "missing" });

    // The cached list already holds the post, so only the clock has to move.
    const cached = await all.posts.queryPublishedPosts();
    expect(all.posts.dueBy(cached, at.getTime() - 1)).toHaveLength(0);
    expect(all.posts.dueBy(cached, at.getTime())).toHaveLength(1);
  });

  it("refuses a schedule in the past or for a public post", async () => {
    const first = await draft();
    const past = new Date(Date.now() - 1000);
    const future = new Date(Date.now() + 3_600_000);
    const { publish } = all.store;
    expect((await publish(first.id, first.rev, past)).ok).toBe(false);
    const second = await live({ slug: "second" });
    expect((await publish(second.id, second.rev, future)).ok).toBe(false);
  });

  it("cancels a schedule and forgets its date", async () => {
    const { id, rev } = await draft();
    await all.store.publish(id, rev, new Date(Date.now() + 3_600_000));
    const cancelled = await all.store.unpublish(id);
    if (!cancelled.ok) throw new Error();
    await all.store.publish(id, cancelled.rev, null);
    expect(await publicSlugs()).toEqual(["hello"]);
  });

  it("refuses to overwrite a change from another tab", async () => {
    const { id, rev } = await draft();
    const { saveDraft } = all.store;
    expect((await saveDraft(id, content({ body: "A" }), rev, false)).ok).toBe(
      true,
    );
    expect(
      await saveDraft(id, content({ body: "B" }), rev, false),
    ).toMatchObject({
      ok: false,
      conflict: { rev: rev + 1, value: { body: "A" } },
    });
  });

  it("explains what stops a post from being published", async () => {
    const incomplete = await draft({ title: "", slug: "" });
    const result = await all.store.publish(incomplete.id, incomplete.rev, null);
    expect(result).toMatchObject({
      fields: { title: "Add a title", slug: "Add an address" },
    });
    await live({ slug: "taken" });
    const second = await draft({ slug: "taken" });
    expect(await all.store.publish(second.id, second.rev, null)).toMatchObject({
      fields: { slug: "Another post already uses this address." },
    });
  });

  it("restores a version into the draft only", async () => {
    const { id, rev } = await live();
    const next = await all.store.saveDraft(
      id,
      content({ body: "Two" }),
      rev,
      true,
    );
    if (!next.ok) throw new Error();
    await all.store.publish(id, next.rev, null);
    const versions = await all.db.select().from(all.schema.postVersions);
    const old = versions.find((version) => version.content.body === "One")!;
    expect((await all.store.restoreVersion(id, old.id)).ok).toBe(true);
    const [row] = await all.db.select().from(all.schema.posts);
    expect(row).toMatchObject({ body: "Two", draft: { body: "One" } });
    // Not with a version of some other post.
    const other = await draft({ slug: "other" });
    expect((await all.store.restoreVersion(other.id, old.id)).ok).toBe(false);
  });

  it("keeps the newest 50 versions", async () => {
    const { id, rev: first } = await draft();
    let rev = first;
    for (let n = 0; n < 53; n++) {
      const saved = await all.store.saveDraft(
        id,
        content({ body: `${n}` }),
        rev,
        true,
      );
      if (!saved.ok) throw new Error();
      ({ rev } = saved);
    }
    const versions = await all.db.select().from(all.schema.postVersions);
    expect(versions).toHaveLength(50);
    const bodies = versions.map((version) => Number(version.content.body));
    expect(Math.min(...bodies)).toBe(3);
  });

  it("opens drafts only with the current preview link", async () => {
    const { id } = await draft();
    const { getPreview } = all.posts;
    const { setPreviewLink } = all.store;
    const first = await setPreviewLink(id, true);
    const second = await setPreviewLink(id, true);
    if (!first.ok || !second.ok) throw new Error();
    expect(await getPreview(first.token!)).toBeNull();
    expect(await getPreview(second.token!)).toMatchObject({ body: "One" });
    await setPreviewLink(id, false);
    expect(await getPreview(second.token!)).toBeNull();
    expect(await getPreview("")).toBeNull();
  });

  it("finds images in public posts, drafts and history", async () => {
    const { db, schema, store } = all;
    const add = async () => {
      const [image] = await db
        .insert(schema.images)
        .values({ type: "image/png", data: Buffer.from("x") })
        .returning();
      return image.id;
    };
    const [inPublic, inDraft, inHistory, unused] = [
      await add(),
      await add(),
      await add(),
      await add(),
    ];
    const show = (image: string) => `![x](/blog/images/${image})`;
    const post = await draft({ body: show(inHistory) });
    const kept = await store.saveDraft(
      post.id,
      content({ body: show(inPublic.toUpperCase()) }),
      post.rev,
      true,
    );
    // Autosaved text alone does not enter the history, so save it by hand.
    if (!kept.ok) throw new Error();
    const old = await store.saveDraft(
      post.id,
      content({ body: show(inHistory) }),
      kept.rev,
      true,
    );
    if (!old.ok) throw new Error();
    const back = await store.saveDraft(
      post.id,
      content({ body: show(inPublic.toUpperCase()) }),
      old.rev,
      false,
    );
    if (!back.ok) throw new Error();
    const published = await store.publish(post.id, back.rev, null);
    if (!published.ok) throw new Error();
    await store.saveDraft(
      post.id,
      content({ body: show(inDraft) }),
      published.rev,
      false,
    );

    const uses = await store.imageUses();
    expect(uses.get(inPublic)?.[0].where).toBe("public");
    expect(uses.get(inDraft)?.[0].where).toBe("draft");
    expect(uses.get(inHistory)?.[0]).toMatchObject({
      where: "history",
      title: "Hello",
    });
    expect(uses.has(unused)).toBe(false);

    expect((await store.deleteImage(inHistory, false)).ok).toBe(false);
    expect((await store.deleteImage(unused, false)).ok).toBe(true);
    expect((await store.deleteImage(inHistory, true)).ok).toBe(true);
  });

  it("shows the built-in CV until one is published", async () => {
    const { cv, cvStore } = all;
    expect(await cv.getCv()).toEqual(fallbackCv);
    const edited = { ...fallbackCv, title: "Tester" };
    const saved = await cvStore.saveCvDraft(edited, 0, false);
    if (!saved.ok) throw new Error();
    expect((await cv.getCv()).title).toBe(fallbackCv.title);
    expect((await cvStore.publishCv(saved.rev)).ok).toBe(true);
    fresh();
    expect(await cv.getCv()).toEqual(edited);
  });

  it("restores an old CV into the draft only", async () => {
    const { cv, cvStore } = all;
    const publish = async (title: string) => {
      const { rev } = await cv.getCvState();
      const saved = await cvStore.saveCvDraft(
        { ...fallbackCv, title },
        rev,
        false,
      );
      if (!saved.ok) throw new Error();
      const result = await cvStore.publishCv(saved.rev);
      if (!result.ok) throw new Error();
      return result.version;
    };
    const first = await publish("First");
    await publish("Second");
    await cvStore.restoreCvVersion(first);
    fresh();
    expect((await cv.getCv()).title).toBe("Second");
    expect(await cv.getCvState()).toMatchObject({
      hasDraft: true,
      data: { title: "First" },
    });
    await cvStore.discardCvDraft();
    expect(await cv.getCvState()).toMatchObject({
      hasDraft: false,
      data: { title: "Second" },
    });
  });

  it("refuses an unfinished CV and a stale tab", async () => {
    const { cvStore } = all;
    const saved = await cvStore.saveCvDraft(
      { ...fallbackCv, name: "" },
      0,
      false,
    );
    if (!saved.ok) throw new Error();
    expect((await cvStore.publishCv(saved.rev)).ok).toBe(false);
    expect(await cvStore.saveCvDraft(fallbackCv, 0, false)).toMatchObject({
      conflict: { rev: saved.rev },
    });
  });

  it("never removes the public CV from the history", async () => {
    const { cv, cvStore } = all;
    let saved = await cvStore.saveCvDraft(
      { ...fallbackCv, title: "Live" },
      0,
      false,
    );
    if (!saved.ok) throw new Error();
    await cvStore.publishCv(saved.rev);
    for (let n = 0; n < 55; n++) {
      const { rev } = await cv.getCvState();
      saved = await cvStore.saveCvDraft(
        { ...fallbackCv, title: `${n}` },
        rev,
        true,
      );
      if (!saved.ok) throw new Error();
    }
    fresh();
    expect((await cv.getCv()).title).toBe("Live");
    expect(await all.db.select().from(all.schema.cvVersions)).toHaveLength(51);
  });

  it("links a device with a code that works once", async () => {
    const { links } = all;
    const code = await links.createLinkCode();
    expect(await links.redeemLinkCode("AAAAA-AAAAA")).toBeNull();
    // Typed without the dash and in lower case.
    const typed = code.replace("-", "").toLowerCase();
    const both = await Promise.all([
      links.redeemLinkCode(typed),
      links.redeemLinkCode(code),
    ]);
    const [grant, ...others] = both.filter((item) => item !== null);
    expect(others).toEqual([]);
    expect(await links.linkGrantValid(code)).toBe(false);
    expect(await links.linkGrantValid(grant)).toBe(true);
    const used = await Promise.all([
      links.consumeLinkGrant(grant),
      links.consumeLinkGrant(grant),
    ]);
    expect(used.sort()).toEqual([false, true]);
    expect(await links.linkGrantValid(grant)).toBe(false);
  });

  it("refuses replaced, cancelled and expired link codes", async () => {
    const { db, schema, links } = all;
    const replaced = await links.createLinkCode();
    const cancelled = await links.createLinkCode();
    expect(await links.redeemLinkCode(replaced)).toBeNull();
    await links.cancelDeviceLink();
    expect(await links.redeemLinkCode(cancelled)).toBeNull();

    const past = { expiresAt: new Date(Date.now() - 1000) };
    const expired = await links.createLinkCode();
    await db.update(schema.verification).set(past);
    expect(await links.redeemLinkCode(expired)).toBeNull();
    const grant = await links.redeemLinkCode(await links.createLinkCode());
    await db.update(schema.verification).set(past);
    expect(await links.linkGrantValid(grant!)).toBe(false);
    expect(await links.consumeLinkGrant(grant!)).toBe(false);
  });

  it("never deletes the last passkey, even with two requests at once", async () => {
    const { db, schema, passkeys } = all;
    const row = (id: string) => ({
      id,
      credentialID: id,
      publicKey: "x",
      userId: "admin",
      counter: 0,
      deviceType: "multiDevice",
      backedUp: true,
    });
    await db.insert(schema.passkey).values([row("a"), row("b")]);
    const results = await Promise.all([
      passkeys.removePasskey("a"),
      passkeys.removePasskey("b"),
    ]);
    expect(results.filter((result) => result.ok)).toHaveLength(1);
    expect(await db.select().from(schema.passkey)).toHaveLength(1);
    const [left] = await db.select().from(schema.passkey);
    expect((await passkeys.removePasskey(left.id)).ok).toBe(false);
    await db.delete(schema.passkey).where(eq(schema.passkey.id, left.id));
  });
});
