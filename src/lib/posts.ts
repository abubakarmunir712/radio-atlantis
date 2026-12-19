import { and, eq, ne, notInArray } from "drizzle-orm";
import { z } from "zod";
import { db, schema } from "@/db";
import { HttpError } from "@/lib/api";
import { sanitizeContent } from "@/lib/sanitize";
import { SLUG_RE, slugify } from "@/lib/slug";

export const postInput = z
  .object({
    title: z.string().trim().max(200).default(""),
    slug: z.string().trim().toLowerCase().max(100).refine((s) => s === "" || SLUG_RE.test(s), "Use lowercase letters, numbers and hyphens").default(""),
    slugAuto: z.boolean().default(true),
    excerpt: z.string().trim().max(500).default(""),
    contentHtml: z.string().max(1_000_000).default(""),
    coverMediaId: z.number().int().positive().nullable().default(null),
    tags: z.array(z.string().trim().min(1).max(40)).max(20).default([]),
    status: z.enum(["draft", "published"]).default("draft"),
    publishedAt: z.number().int().positive().nullable().default(null),
    seoTitle: z.string().trim().max(120).default(""),
    seoDescription: z.string().trim().max(320).default(""),
  })
  .refine((p) => p.status === "draft" || p.title.length > 0, { path: ["title"], message: "A title is required to publish" });

export type PostInput = z.infer<typeof postInput>;

function slugTaken(slug: string, excludeId: number | null): boolean {
  const row = db()
    .select({ id: schema.posts.id })
    .from(schema.posts)
    .where(excludeId ? and(eq(schema.posts.slug, slug), ne(schema.posts.id, excludeId)) : eq(schema.posts.slug, slug))
    .get();
  return !!row;
}

/** Auto slugs get a numeric suffix on collision; hand-edited slugs must be unique. */
function resolveSlug(input: PostInput, id: number | null): string {
  if (!input.slugAuto && input.slug) {
    if (slugTaken(input.slug, id)) throw new HttpError(409, "slug_taken", { fieldErrors: { slug: ["slug_taken"] } });
    return input.slug;
  }
  const base = slugify(input.slug || input.title) || "untitled";
  let candidate = base;
  for (let i = 2; slugTaken(candidate, id); i++) candidate = `${base}-${i}`;
  return candidate;
}

function syncTags(postId: number, names: string[]) {
  const d = db();
  const wanted = new Map<string, string>();
  for (const n of names) {
    const slug = slugify(n, 40);
    if (slug && !wanted.has(slug)) wanted.set(slug, n);
  }
  d.delete(schema.postTags).where(eq(schema.postTags.postId, postId)).run();
  for (const [slug, name] of wanted) {
    const tag =
      d.select().from(schema.tags).where(eq(schema.tags.slug, slug)).get() ??
      d.insert(schema.tags).values({ name, slug }).returning().get();
    d.insert(schema.postTags).values({ postId, tagId: tag.id }).onConflictDoNothing().run();
  }
  // Drop tags no longer used by any post.
  const used = d.select({ id: schema.postTags.tagId }).from(schema.postTags);
  d.delete(schema.tags).where(notInArray(schema.tags.id, used)).run();
}

export function savePost(id: number | null, input: PostInput): { id: number; slug: string } {
  const d = db();
  return d.transaction(() => {
    if (id && !d.select({ id: schema.posts.id }).from(schema.posts).where(eq(schema.posts.id, id)).get()) {
      throw new HttpError(404, "Not found");
    }
    const slug = resolveSlug(input, id);
    const values = {
      title: input.title,
      slug,
      excerpt: input.excerpt,
      contentHtml: sanitizeContent(input.contentHtml),
      coverMediaId: input.coverMediaId,
      status: input.status,
      publishedAt: input.publishedAt ? new Date(input.publishedAt) : input.status === "published" ? new Date() : null,
      seoTitle: input.seoTitle,
      seoDescription: input.seoDescription,
      autosave: null,
      autosavedAt: null,
    };
    let postId = id;
    if (postId) {
      d.update(schema.posts).set({ ...values, updatedAt: new Date() }).where(eq(schema.posts.id, postId)).run();
    } else {
      postId = d.insert(schema.posts).values(values).returning({ id: schema.posts.id }).get().id;
    }
    syncTags(postId, input.tags);
    return { id: postId, slug };
  });
}

export function tagNamesForPost(postId: number): string[] {
  return db()
    .select({ name: schema.tags.name })
    .from(schema.postTags)
    .innerJoin(schema.tags, eq(schema.tags.id, schema.postTags.tagId))
    .where(eq(schema.postTags.postId, postId))
    .all()
    .map((r) => r.name);
}

export function deletePost(id: number) {
  db().transaction((tx) => {
    tx.delete(schema.posts).where(eq(schema.posts.id, id)).run();
    const used = tx.select({ id: schema.postTags.tagId }).from(schema.postTags);
    tx.delete(schema.tags).where(notInArray(schema.tags.id, used)).run();
  });
}

