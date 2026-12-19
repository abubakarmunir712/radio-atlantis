import { and, count, desc, eq, inArray, lte } from "drizzle-orm";
import { db, schema } from "@/db";
import type { Post } from "@/db/schema";
import { mediaByIds, type MediaView } from "./media";

export const PAGE_SIZE = 9;

export type Tag = { name: string; slug: string };
export type PostCard = Pick<Post, "id" | "title" | "slug" | "excerpt" | "publishedAt" | "updatedAt"> & {
  cover: MediaView | null;
  tags: Tag[];
};

const isLive = () => and(eq(schema.posts.status, "published"), lte(schema.posts.publishedAt, new Date()));

function tagsByPost(ids: number[]): Map<number, Tag[]> {
  const map = new Map<number, Tag[]>();
  if (!ids.length) return map;
  const rows = db()
    .select({ postId: schema.postTags.postId, name: schema.tags.name, slug: schema.tags.slug })
    .from(schema.postTags)
    .innerJoin(schema.tags, eq(schema.tags.id, schema.postTags.tagId))
    .where(inArray(schema.postTags.postId, ids))
    .all();
  for (const r of rows) {
    const list = map.get(r.postId) ?? [];
    list.push({ name: r.name, slug: r.slug });
    map.set(r.postId, list);
  }
  return map;
}

function toCards(rows: Post[]): PostCard[] {
  const covers = mediaByIds(rows.map((r) => r.coverMediaId));
  const tags = tagsByPost(rows.map((r) => r.id));
  return rows.map((r) => ({
    id: r.id,
    title: r.title,
    slug: r.slug,
    excerpt: r.excerpt,
    publishedAt: r.publishedAt,
    updatedAt: r.updatedAt,
    cover: r.coverMediaId ? (covers.get(r.coverMediaId) ?? null) : null,
    tags: tags.get(r.id) ?? [],
  }));
}

export function getTag(slug: string): Tag | null {
  return db().select({ name: schema.tags.name, slug: schema.tags.slug }).from(schema.tags).where(eq(schema.tags.slug, slug)).get() ?? null;
}

export function listPublishedPosts({ page = 1, tag }: { page?: number; tag?: string }) {
  const d = db();
  let where = isLive();
  if (tag) {
    const t = d.select({ id: schema.tags.id }).from(schema.tags).where(eq(schema.tags.slug, tag)).get();
    if (!t) return { posts: [], total: 0, pages: 0 };
    const ids = d.select({ id: schema.postTags.postId }).from(schema.postTags).where(eq(schema.postTags.tagId, t.id));
    where = and(where, inArray(schema.posts.id, ids));
  }
  const [{ n: total }] = d.select({ n: count() }).from(schema.posts).where(where).all();
  const rows = d
    .select()
    .from(schema.posts)
    .where(where)
    .orderBy(desc(schema.posts.publishedAt), desc(schema.posts.id))
    .limit(PAGE_SIZE)
    .offset((page - 1) * PAGE_SIZE)
    .all();
  return { posts: toCards(rows), total, pages: Math.ceil(total / PAGE_SIZE) };
}

export function latestPosts(n = 3): PostCard[] {
  return toCards(db().select().from(schema.posts).where(isLive()).orderBy(desc(schema.posts.publishedAt)).limit(n).all());
}

export function getPublishedPost(slug: string) {
  const row = db().select().from(schema.posts).where(and(eq(schema.posts.slug, slug), isLive())).get();
  return row ? { ...row, card: toCards([row])[0] } : null;
}

export function getPostForPreview(id: number) {
  const row = db().select().from(schema.posts).where(eq(schema.posts.id, id)).get();
  return row ? { ...row, card: toCards([row])[0] } : null;
}

/** All live posts (for sitemap/RSS). */
export function allPublishedPosts(limit = 1000) {
  return toCards(db().select().from(schema.posts).where(isLive()).orderBy(desc(schema.posts.publishedAt)).limit(limit).all());
}
