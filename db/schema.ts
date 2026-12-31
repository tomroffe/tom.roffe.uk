import { sql } from "drizzle-orm";
import {
  bigint,
  boolean,
  customType,
  index,
  integer,
  jsonb,
  pgEnum,
  pgTable,
  text,
  timestamp,
  uuid,
} from "drizzle-orm/pg-core";
import type { CvData } from "@/app/cv/data";
import type { PostInput } from "@/lib/post-schema";

const bytea = customType<{ data: Buffer }>({ dataType: () => "bytea" });
const time = (name: string) => timestamp(name, { withTimezone: true });

/* Blog */

// "published" with a publishedAt in the future means scheduled.
export const postStatus = pgEnum("post_status", ["draft", "published"]);

export const posts = pgTable(
  "posts",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    slug: text("slug").notNull().unique(),
    title: text("title").notNull(),
    summary: text("summary").notNull().default(""),
    body: text("body").notNull().default(""),
    tags: text("tags")
      .array()
      .notNull()
      .default(sql`'{}'::text[]`),
    status: postStatus("status").notNull().default("draft"),
    // Set the first time a post is published, and kept if it is unpublished.
    publishedAt: time("published_at"),
    createdAt: time("created_at").notNull().defaultNow(),
    // When the columns above last changed, which is what visitors see.
    updatedAt: time("updated_at").notNull().defaultNow(),
    // Edits that are not public yet. Null when there are none.
    draft: jsonb("draft").$type<PostInput>(),
    editedAt: time("edited_at").notNull().defaultNow(),
    // Goes up with every edit, so two open tabs cannot overwrite each other.
    rev: integer("rev").notNull().default(0),
    // Anyone with this can read the draft at /blog/preview/<token>.
    previewToken: text("preview_token").unique(),
  },
  (t) => [index("posts_status_published_at_idx").on(t.status, t.publishedAt)],
);

export const versionKind = pgEnum("version_kind", ["saved", "published"]);

export const postVersions = pgTable(
  "post_versions",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    postId: uuid("post_id")
      .notNull()
      .references(() => posts.id, { onDelete: "cascade" }),
    kind: versionKind("kind").notNull(),
    content: jsonb("content").$type<PostInput>().notNull(),
    createdAt: time("created_at").notNull().defaultNow(),
  },
  (t) => [index("post_versions_post_id_idx").on(t.postId, t.createdAt)],
);

export const images = pgTable("images", {
  id: uuid("id").primaryKey().defaultRandom(),
  name: text("name").notNull().default(""),
  type: text("type").notNull(),
  data: bytea("data").notNull(),
  size: integer("size")
    .notNull()
    .generatedAlwaysAs(sql`octet_length("data")`),
  createdAt: time("created_at").notNull().defaultNow(),
});

/* CV. Until a version is published, the site uses app/cv/data.json. */

/** One row. `data` is null when there are no unpublished changes. */
export const cvDraft = pgTable("cv_draft", {
  id: integer("id").primaryKey(),
  data: jsonb("data").$type<CvData>(),
  rev: integer("rev").notNull().default(0),
  editedAt: time("edited_at").notNull().defaultNow(),
});

/** The newest "published" row is the public CV. */
export const cvVersions = pgTable("cv_versions", {
  id: integer("id").primaryKey().generatedAlwaysAsIdentity(),
  kind: versionKind("kind").notNull(),
  data: jsonb("data").$type<CvData>().notNull(),
  createdAt: time("created_at").notNull().defaultNow(),
});

export const cvPdfs = pgTable("cv_pdfs", {
  style: text("style").primaryKey(),
  data: bytea("data").notNull(),
  size: integer("size")
    .notNull()
    .generatedAlwaysAs(sql`octet_length("data")`),
  uploadedAt: time("uploaded_at").notNull().defaultNow(),
});

/* What happened in the admin area, kept for 90 days. */

export const activity = pgTable(
  "activity",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    text: text("text").notNull(),
    createdAt: time("created_at").notNull().defaultNow(),
  },
  (t) => [index("activity_created_at_idx").on(t.createdAt)],
);

/* Better Auth. Property names must match its models. */

export const user = pgTable("user", {
  id: text("id").primaryKey(),
  name: text("name").notNull(),
  email: text("email").notNull().unique(),
  emailVerified: boolean("email_verified").notNull().default(false),
  image: text("image"),
  createdAt: time("created_at").notNull().defaultNow(),
  updatedAt: time("updated_at").notNull().defaultNow(),
});

const userId = () =>
  text("user_id")
    .notNull()
    .references(() => user.id, { onDelete: "cascade" });

export const session = pgTable(
  "session",
  {
    id: text("id").primaryKey(),
    expiresAt: time("expires_at").notNull(),
    token: text("token").notNull().unique(),
    createdAt: time("created_at").notNull().defaultNow(),
    updatedAt: time("updated_at").notNull().defaultNow(),
    ipAddress: text("ip_address"),
    userAgent: text("user_agent"),
    userId: userId(),
  },
  (t) => [index("session_user_id_idx").on(t.userId)],
);

export const account = pgTable(
  "account",
  {
    id: text("id").primaryKey(),
    accountId: text("account_id").notNull(),
    providerId: text("provider_id").notNull(),
    userId: userId(),
    accessToken: text("access_token"),
    refreshToken: text("refresh_token"),
    idToken: text("id_token"),
    accessTokenExpiresAt: time("access_token_expires_at"),
    refreshTokenExpiresAt: time("refresh_token_expires_at"),
    scope: text("scope"),
    password: text("password"),
    createdAt: time("created_at").notNull().defaultNow(),
    updatedAt: time("updated_at").notNull().defaultNow(),
  },
  (t) => [index("account_user_id_idx").on(t.userId)],
);

export const verification = pgTable(
  "verification",
  {
    id: text("id").primaryKey(),
    identifier: text("identifier").notNull(),
    value: text("value").notNull(),
    expiresAt: time("expires_at").notNull(),
    createdAt: time("created_at").notNull().defaultNow(),
    updatedAt: time("updated_at").notNull().defaultNow(),
  },
  (t) => [index("verification_identifier_idx").on(t.identifier)],
);

export const passkey = pgTable(
  "passkey",
  {
    id: text("id").primaryKey(),
    name: text("name"),
    publicKey: text("public_key").notNull(),
    userId: userId(),
    credentialID: text("credential_id").notNull().unique(),
    counter: integer("counter").notNull(),
    deviceType: text("device_type").notNull(),
    backedUp: boolean("backed_up").notNull(),
    transports: text("transports"),
    createdAt: time("created_at"),
    aaguid: text("aaguid"),
    lastUsedAt: time("last_used_at"),
  },
  (t) => [index("passkey_user_id_idx").on(t.userId)],
);

export const rateLimit = pgTable("rate_limit", {
  id: text("id").primaryKey(),
  key: text("key").notNull().unique(),
  count: integer("count").notNull(),
  lastRequest: bigint("last_request", { mode: "number" }).notNull(),
});
