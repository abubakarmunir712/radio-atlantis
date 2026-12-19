import { eq, like, or } from "drizzle-orm";
import { db, schema } from "@/db";
import type { Media } from "@/db/schema";
import { getSettings } from "@/lib/settings";
import { storage } from "@/lib/storage";

/** Human-readable list of places that reference a media item. */
export function findMediaUsage(m: Media): string[] {
  const d = db();
  const url = storage().url(m.key);
  const pattern = `%${m.key}%`;
  const usage: string[] = [];

  for (const p of d
    .select({ title: schema.posts.title })
    .from(schema.posts)
    .where(or(eq(schema.posts.coverMediaId, m.id), like(schema.posts.contentHtml, pattern)))
    .all()) {
    usage.push(`Post “${p.title}”`);
  }
  for (const p of d.select({ title: schema.pages.title }).from(schema.pages).where(like(schema.pages.contentHtml, pattern)).all()) {
    usage.push(`Page “${p.title}”`);
  }
  for (const dj of d.select({ name: schema.djs.name }).from(schema.djs).where(eq(schema.djs.photoMediaId, m.id)).all()) {
    usage.push(`DJ ${dj.name}`);
  }
  const s = getSettings();
  if (s.logoUrl === url) usage.push("Site logo");
  if (s.faviconUrl === url) usage.push("Favicon");
  return usage;
}
