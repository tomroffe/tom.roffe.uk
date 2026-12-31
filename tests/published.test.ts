import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";

// Needs an empty database: TEST_DATABASE_URL=postgres://... npm test
const url = process.env.TEST_DATABASE_URL;

describe.skipIf(!url)("published posts", () => {
  beforeAll(async () => {
    vi.stubEnv("DATABASE_URL", url!);
    const { runMigrations } = await import("@/db/migrate");
    // Two at once, as when both servers start together.
    await Promise.all([runMigrations(url!), runMigrations(url!)]);
    const { getDb } = await import("@/db");
    const { posts } = await import("@/db/schema");
    await getDb().delete(posts);
    await getDb()
      .insert(posts)
      .values([
        { slug: "draft", title: "Draft" },
        {
          slug: "unpublished",
          title: "Unpublished",
          publishedAt: new Date("2026-01-01"),
        },
        {
          slug: "live",
          title: "Live",
          status: "published",
          publishedAt: new Date("2026-01-02"),
        },
      ]);
  });
  afterAll(() => vi.unstubAllEnvs());

  it("never include drafts or unpublished posts", async () => {
    const { queryPublishedPost, queryPublishedPosts } = await import(
      "@/lib/posts"
    );
    expect((await queryPublishedPosts()).map((p) => p.slug)).toEqual(["live"]);
    expect(await queryPublishedPost("draft")).toBeNull();
    expect(await queryPublishedPost("unpublished")).toBeNull();
    expect((await queryPublishedPost("live"))?.title).toBe("Live");
  });

  it("have exactly one possible author", async () => {
    const { getDb } = await import("@/db");
    const { user } = await import("@/db/schema");
    expect((await getDb().select().from(user)).map((u) => u.id)).toEqual([
      "admin",
    ]);
  });
});
