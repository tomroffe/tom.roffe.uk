import { describe, expect, it } from "vitest";
import { parseTags, postSchema, slugify } from "@/lib/post-schema";

const post = { title: "Hi", slug: "hi", summary: "", tags: "", body: "" };
const accepts = (change: object) =>
  postSchema.safeParse({ ...post, ...change }).success;

describe("posts", () => {
  it("makes addresses from titles", () => {
    expect(slugify("  Café: CI/CD & Next.js!  ")).toBe("cafe-ci-cd-next-js");
    expect(slugify("🎉")).toBe("");
    expect(slugify("a".repeat(79) + " b")).toBe("a".repeat(79));
  });

  it("tidies tags", () => {
    expect(parseTags("DevOps, devops , Next.js,,")).toEqual([
      "devops",
      "next-js",
    ]);
  });

  it("accepts only safe addresses", () => {
    expect(accepts({ slug: "my-post-2" })).toBe(true);
    for (const slug of ["", "My", "a/b", "../x", "-a", "a--b", "tag", "images"])
      expect(accepts({ slug }), slug).toBe(false);
  });

  it("enforces limits", () => {
    expect(accepts({ title: "  " })).toBe(false);
    expect(accepts({ body: "x".repeat(200_001) })).toBe(false);
    expect(accepts({ tags: "a,b,c,d,e,f,g,h,i" })).toBe(false);
  });
});
