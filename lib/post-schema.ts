import { z } from "zod";

// Names already used by routes under /blog.
const RESERVED = ["images", "preview", "tag"];

export const slugify = (text: string) =>
  text
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .slice(0, 80)
    .replace(/^-+|-+$/g, "");

/** "DevOps, Next.js" becomes ["devops", "next-js"]. */
export const parseTags = (text: string) => [
  ...new Set(text.split(",").map(slugify).filter(Boolean)),
];

export const postSchema = z.object({
  title: z
    .string()
    .trim()
    .min(1, "Add a title")
    .max(200, "The title is too long"),
  slug: z
    .string()
    .trim()
    .min(1, "Add an address")
    .max(80, "The address is too long")
    .regex(
      /^[a-z0-9]+(-[a-z0-9]+)*$/,
      "Use lowercase letters, numbers and single hyphens",
    )
    .refine((slug) => !RESERVED.includes(slug), "This address is reserved"),
  summary: z.string().trim().max(300, "Keep the summary under 300 characters"),
  tags: z
    .string()
    .max(200)
    .refine((tags) => parseTags(tags).length <= 8, "Use up to 8 tags"),
  body: z.string().max(200_000, "The post is too long"),
});

export type PostInput = z.infer<typeof postSchema>;

/** Autosave accepts unfinished posts: only the sizes are checked. */
export const draftSchema = z.object({
  title: z.string().max(200, "The title is too long"),
  slug: z.string().max(80, "The address is too long"),
  summary: z.string().max(300, "Keep the summary under 300 characters"),
  tags: z.string().max(200, "There are too many tags"),
  body: postSchema.shape.body,
}) satisfies z.ZodType<PostInput>;

export const sameContent = (a: PostInput, b: PostInput) =>
  (Object.keys(postSchema.shape) as (keyof PostInput)[]).every(
    (key) => a[key] === b[key],
  );

export const countWords = (body: string) => body.match(/\S+/g)?.length ?? 0;

export const readingMinutes = (body: string) =>
  Math.max(1, Math.round(countWords(body) / 220));
