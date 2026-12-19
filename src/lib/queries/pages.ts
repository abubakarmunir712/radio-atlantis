import { and, asc, eq } from "drizzle-orm";
import { db, schema } from "@/db";

export function navPages(): { slug: string; title: string }[] {
  return db()
    .select({ slug: schema.pages.slug, title: schema.pages.title })
    .from(schema.pages)
    .where(and(eq(schema.pages.published, true), eq(schema.pages.showInNav, true)))
    .orderBy(asc(schema.pages.sortOrder), asc(schema.pages.title))
    .all();
}

export function getPublishedPage(slug: string) {
  return db()
    .select()
    .from(schema.pages)
    .where(and(eq(schema.pages.slug, slug), eq(schema.pages.published, true)))
    .get();
}
