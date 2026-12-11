import { index, integer, primaryKey, sqliteTable, text } from "drizzle-orm/sqlite-core";

export const USER_ROLES = ["owner", "reader"] as const;
export const POST_KINDS = ["project", "note", "picture"] as const;
export const POST_STATUSES = ["draft", "published"] as const;
export const COMMENT_STATUSES = ["pending", "approved", "spam"] as const;

export type UserRole = (typeof USER_ROLES)[number];
export type PostKind = (typeof POST_KINDS)[number];
export type PostStatus = (typeof POST_STATUSES)[number];
export type CommentStatus = (typeof COMMENT_STATUSES)[number];

const isoNow = () => new Date().toISOString();
const uuid = () => crypto.randomUUID();

export const users = sqliteTable("users", {
  id: text("id").primaryKey().$defaultFn(uuid),
  email: text("email").notNull().unique(),
  name: text("name"),
  role: text("role", { enum: USER_ROLES }).notNull().default("reader"),
  /** Encoded as `algorithm$params$salt$hash` so the scheme can change without a migration. */
  passwordHash: text("password_hash").notNull(),
  createdAt: text("created_at").notNull().$defaultFn(isoNow),
});

export const sessions = sqliteTable(
  "sessions",
  {
    id: text("id").primaryKey().$defaultFn(uuid),
    /** SHA-256 of the cookie value; the raw token is never stored. */
    tokenHash: text("token_hash").notNull().unique(),
    userId: text("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    expiresAt: text("expires_at").notNull(),
    createdAt: text("created_at").notNull().$defaultFn(isoNow),
  },
  (table) => [index("sessions_user_idx").on(table.userId)],
);

export const media = sqliteTable("media", {
  id: text("id").primaryKey().$defaultFn(uuid),
  storageKey: text("storage_key").notNull().unique(),
  mimeType: text("mime_type").notNull(),
  byteSize: integer("byte_size"),
  width: integer("width").notNull(),
  height: integer("height").notNull(),
  alt: text("alt").notNull().default(""),
  blurhash: text("blurhash"),
  uploadedBy: text("uploaded_by").references(() => users.id, { onDelete: "set null" }),
  createdAt: text("created_at").notNull().$defaultFn(isoNow),
});

export const posts = sqliteTable(
  "posts",
  {
    id: text("id").primaryKey().$defaultFn(uuid),
    kind: text("kind", { enum: POST_KINDS }).notNull(),
    slug: text("slug").notNull().unique(),
    title: text("title").notNull(),
    summary: text("summary").notNull().default(""),
    /** Markdown. Never HTML. */
    body: text("body").notNull().default(""),
    /** Null = default template; otherwise a key in the code layout registry. */
    layout: text("layout"),
    status: text("status", { enum: POST_STATUSES }).notNull().default("draft"),
    publishedAt: text("published_at"),
    authorId: text("author_id").references(() => users.id, { onDelete: "set null" }),
    coverMediaId: text("cover_media_id").references(() => media.id, { onDelete: "set null" }),
    createdAt: text("created_at").notNull().$defaultFn(isoNow),
    updatedAt: text("updated_at").notNull().$defaultFn(isoNow),
  },
  (table) => [index("posts_kind_status_idx").on(table.kind, table.status, table.publishedAt)],
);

export const projects = sqliteTable("projects", {
  postId: text("post_id")
    .primaryKey()
    .references(() => posts.id, { onDelete: "cascade" }),
  role: text("role"),
  stack: text("stack", { mode: "json" }).$type<string[]>().notNull(),
  repoUrl: text("repo_url"),
  liveUrl: text("live_url"),
  featured: integer("featured", { mode: "boolean" }).notNull().default(false),
});

export const pictures = sqliteTable("pictures", {
  postId: text("post_id")
    .primaryKey()
    .references(() => posts.id, { onDelete: "cascade" }),
  coverMediaId: text("cover_media_id")
    .notNull()
    .references(() => media.id, { onDelete: "restrict" }),
  takenAt: text("taken_at"),
  location: text("location"),
});

export const picturePhotos = sqliteTable(
  "picture_photos",
  {
    picturePostId: text("picture_post_id")
      .notNull()
      .references(() => pictures.postId, { onDelete: "cascade" }),
    mediaId: text("media_id")
      .notNull()
      .references(() => media.id, { onDelete: "restrict" }),
    position: integer("position").notNull().default(0),
  },
  (table) => [
    primaryKey({ columns: [table.picturePostId, table.mediaId] }),
    index("picture_photos_picture_idx").on(table.picturePostId),
  ],
);

export const tags = sqliteTable("tags", {
  id: text("id").primaryKey().$defaultFn(uuid),
  slug: text("slug").notNull().unique(),
  name: text("name").notNull(),
});

export const postTags = sqliteTable(
  "post_tags",
  {
    postId: text("post_id")
      .notNull()
      .references(() => posts.id, { onDelete: "cascade" }),
    tagId: text("tag_id")
      .notNull()
      .references(() => tags.id, { onDelete: "cascade" }),
  },
  (table) => [
    primaryKey({ columns: [table.postId, table.tagId] }),
    index("post_tags_tag_idx").on(table.tagId),
  ],
);

/** R4 — created now so enabling the newsletter later needs no migration. */
export const subscribers = sqliteTable("subscribers", {
  id: text("id").primaryKey().$defaultFn(uuid),
  email: text("email").notNull().unique(),
  confirmedAt: text("confirmed_at"),
  unsubscribedAt: text("unsubscribed_at"),
  createdAt: text("created_at").notNull().$defaultFn(isoNow),
});

/** R5 — created now so enabling comments later needs no migration. */
export const comments = sqliteTable(
  "comments",
  {
    id: text("id").primaryKey().$defaultFn(uuid),
    postId: text("post_id")
      .notNull()
      .references(() => posts.id, { onDelete: "cascade" }),
    parentId: text("parent_id"),
    authorName: text("author_name").notNull(),
    authorEmail: text("author_email"),
    body: text("body").notNull(),
    status: text("status", { enum: COMMENT_STATUSES }).notNull().default("pending"),
    createdAt: text("created_at").notNull().$defaultFn(isoNow),
  },
  (table) => [index("comments_post_status_idx").on(table.postId, table.status)],
);

/** Contact form submissions. */
export const messages = sqliteTable("messages", {
  id: text("id").primaryKey().$defaultFn(uuid),
  name: text("name").notNull(),
  email: text("email").notNull(),
  body: text("body").notNull(),
  readAt: text("read_at"),
  createdAt: text("created_at").notNull().$defaultFn(isoNow),
});
