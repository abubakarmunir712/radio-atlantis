import type { MetadataRoute } from "next";
import { asc, eq } from "drizzle-orm";
import { db, schema } from "@/db";
import { siteUrl } from "@/lib/env";
import { allPublishedPosts } from "@/lib/queries/posts";

export const dynamic = "force-dynamic";

export default function sitemap(): MetadataRoute.Sitemap {
  const posts = allPublishedPosts(5000);
  const pages = db()
    .select({ slug: schema.pages.slug, updatedAt: schema.pages.updatedAt })
    .from(schema.pages)
    .where(eq(schema.pages.published, true))
    .orderBy(asc(schema.pages.slug))
    .all();
  const latest = posts[0]?.updatedAt;
  return [
    { url: siteUrl("/"), changeFrequency: "daily", priority: 1 },
    { url: siteUrl("/blog"), lastModified: latest, changeFrequency: "daily", priority: 0.8 },
    { url: siteUrl("/schedule"), changeFrequency: "weekly", priority: 0.7 },
    { url: siteUrl("/playlist"), changeFrequency: "hourly", priority: 0.5 },
    { url: siteUrl("/djs"), changeFrequency: "monthly", priority: 0.6 },
    { url: siteUrl("/contact"), changeFrequency: "yearly", priority: 0.3 },
    ...pages.map((p) => ({ url: siteUrl(`/${p.slug}`), lastModified: p.updatedAt, changeFrequency: "monthly" as const, priority: 0.5 })),
    ...posts.map((p) => ({
      url: siteUrl(`/blog/${p.slug}`),
      lastModified: p.updatedAt,
      changeFrequency: "monthly" as const,
      priority: 0.6,
      ...(p.cover ? { images: [siteUrl(p.cover.url)] } : {}),
    })),
  ];
}
