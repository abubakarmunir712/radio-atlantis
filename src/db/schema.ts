import { sql } from "drizzle-orm";
import {
  index,
  integer,
  primaryKey,
  sqliteTable,
  text,
  uniqueIndex,
} from "drizzle-orm/sqlite-core";

const timestamps = {
  createdAt: integer("created_at", { mode: "timestamp_ms" })
    .notNull()
    .default(sql`(unixepoch() * 1000)`),
  updatedAt: integer("updated_at", { mode: "timestamp_ms" })
    .notNull()
    .default(sql`(unixepoch() * 1000)`),
};

export const users = sqliteTable("users", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  email: text("email").notNull().unique(),
  passwordHash: text("password_hash").notNull(),
  ...timestamps,
});

export const sessions = sqliteTable(
  "sessions",
  {
    // sha256 of the random token; the raw token only lives in the cookie.
    id: text("id").primaryKey(),
    userId: integer("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    expiresAt: integer("expires_at", { mode: "timestamp_ms" }).notNull(),
    createdAt: timestamps.createdAt,
  },
  (t) => [index("sessions_user_idx").on(t.userId)],
);

export const settings = sqliteTable("settings", {
  key: text("key").primaryKey(),
  value: text("value").notNull(),
});

export const media = sqliteTable(
  "media",
  {
    id: integer("id").primaryKey({ autoIncrement: true }),
    key: text("key").notNull().unique(),
    thumbKey: text("thumb_key"),
    originalName: text("original_name").notNull(),
    mime: text("mime").notNull(),
    width: integer("width").notNull(),
    height: integer("height").notNull(),
    size: integer("size").notNull(),
    alt: text("alt").notNull().default(""),
    caption: text("caption").notNull().default(""),
    ...timestamps,
  },
  (t) => [index("media_created_idx").on(t.createdAt)],
);

export const posts = sqliteTable(
  "posts",
  {
    id: integer("id").primaryKey({ autoIncrement: true }),
    title: text("title").notNull(),
    slug: text("slug").notNull(),
    excerpt: text("excerpt").notNull().default(""),
    contentHtml: text("content_html").notNull().default(""),
    coverMediaId: integer("cover_media_id").references(() => media.id, {
      onDelete: "set null",
    }),
    status: text("status", { enum: ["draft", "published"] })
      .notNull()
      .default("draft"),
    publishedAt: integer("published_at", { mode: "timestamp_ms" }),
    seoTitle: text("seo_title").notNull().default(""),
    seoDescription: text("seo_description").notNull().default(""),
    // JSON snapshot written by the editor's autosave for published posts, so
    // unsaved edits never go live by accident.
    autosave: text("autosave"),
    autosavedAt: integer("autosaved_at", { mode: "timestamp_ms" }),
    ...timestamps,
  },
  (t) => [
    uniqueIndex("posts_slug_idx").on(t.slug),
    index("posts_status_pub_idx").on(t.status, t.publishedAt),
  ],
);

export const tags = sqliteTable("tags", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  name: text("name").notNull(),
  slug: text("slug").notNull().unique(),
});

export const postTags = sqliteTable(
  "post_tags",
  {
    postId: integer("post_id")
      .notNull()
      .references(() => posts.id, { onDelete: "cascade" }),
    tagId: integer("tag_id")
      .notNull()
      .references(() => tags.id, { onDelete: "cascade" }),
  },
  (t) => [primaryKey({ columns: [t.postId, t.tagId] }), index("post_tags_tag_idx").on(t.tagId)],
);

export const djs = sqliteTable("djs", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  name: text("name").notNull(),
  slug: text("slug").notNull().unique(),
  // Username as reported by SonicPanel's `djusername`, used to match the live DJ.
  sonicUsername: text("sonic_username").notNull().default(""),
  role: text("role").notNull().default(""),
  bio: text("bio").notNull().default(""),
  photoMediaId: integer("photo_media_id").references(() => media.id, {
    onDelete: "set null",
  }),
  socials: text("socials", { mode: "json" })
    .$type<Record<string, string>>()
    .notNull()
    .default({}),
  sortOrder: integer("sort_order").notNull().default(0),
  active: integer("active", { mode: "boolean" }).notNull().default(true),
  ...timestamps,
});

export const shows = sqliteTable(
  "shows",
  {
    id: integer("id").primaryKey({ autoIncrement: true }),
    // 0 = Monday … 6 = Sunday
    day: integer("day").notNull(),
    startTime: text("start_time").notNull(), // "HH:MM"
    endTime: text("end_time").notNull(), // "HH:MM"; <= start means it runs past midnight
    name: text("name").notNull(),
    description: text("description").notNull().default(""),
    djId: integer("dj_id").references(() => djs.id, { onDelete: "set null" }),
    ...timestamps,
  },
  (t) => [index("shows_day_idx").on(t.day, t.startTime)],
);

export const pages = sqliteTable("pages", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  slug: text("slug").notNull().unique(),
  title: text("title").notNull(),
  contentHtml: text("content_html").notNull().default(""),
  seoTitle: text("seo_title").notNull().default(""),
  seoDescription: text("seo_description").notNull().default(""),
  published: integer("published", { mode: "boolean" }).notNull().default(true),
  showInNav: integer("show_in_nav", { mode: "boolean" }).notNull().default(false),
  sortOrder: integer("sort_order").notNull().default(0),
  ...timestamps,
});

export const contactMessages = sqliteTable(
  "contact_messages",
  {
    id: integer("id").primaryKey({ autoIncrement: true }),
    name: text("name").notNull(),
    email: text("email").notNull(),
    subject: text("subject").notNull().default(""),
    message: text("message").notNull(),
    ipHash: text("ip_hash").notNull().default(""),
    read: integer("read", { mode: "boolean" }).notNull().default(false),
    createdAt: timestamps.createdAt,
  },
  (t) => [index("contact_read_idx").on(t.read, t.createdAt)],
);

// Every track that went on air, logged by the now-playing poller (lib/plays.ts).
export const plays = sqliteTable(
  "plays",
  {
    id: integer("id").primaryKey({ autoIncrement: true }),
    artist: text("artist").notNull().default(""),
    title: text("title").notNull(),
    album: text("album").notNull().default(""),
    // "Artist - Title" as shown in lists and used to detect track changes.
    text: text("text").notNull(),
    source: text("source", { enum: ["sonic", "radiodj"] }).notNull(),
    playedAt: integer("played_at", { mode: "timestamp_ms" }).notNull(),
  },
  (t) => [index("plays_played_idx").on(t.playedAt)],
);

export type Post = typeof posts.$inferSelect;
export type Media = typeof media.$inferSelect;
export type Dj = typeof djs.$inferSelect;
export type Show = typeof shows.$inferSelect;
export type Page = typeof pages.$inferSelect;
export type ContactMessage = typeof contactMessages.$inferSelect;
export type Play = typeof plays.$inferSelect;
