import { z } from "zod";

// Names already used by routes under /blog.
const RESERVED = ["images", "tag"];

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
  title: z.string().trim().min(1, "Add a title").max(200),
  slug: z
    .string()
    .trim()
    .min(1, "Add an address")
    .max(80)
    .regex(
      /^[a-z0-9]+(-[a-z0-9]+)*$/,
      "Use lowercase letters, numbers and single hyphens",
    )
    .refine((slug) => !RESERVED.includes(slug), "This address is reserved"),
  summary: z.string().trim().max(300),
  tags: z
    .string()
    .max(200)
    .refine((tags) => parseTags(tags).length <= 8, "Use up to 8 tags"),
  body: z.string().max(200_000, "The post is too long"),
});

export type PostInput = z.infer<typeof postSchema>;
