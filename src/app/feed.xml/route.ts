import { inArray } from "drizzle-orm";
import { db, schema } from "@/db";
import { siteUrl } from "@/lib/env";
import { allPublishedPosts } from "@/lib/queries/posts";
import { renderContent } from "@/lib/sanitize";
import { getSettings, localizeSettings } from "@/lib/settings";
import { DEFAULT_LOCALE } from "@/i18n/dictionary";

export const dynamic = "force-dynamic";

const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
const cdata = (s: string) => `<![CDATA[${s.replace(/]]>/g, "]]]]><![CDATA[>")}]]>`;
// Feed readers need absolute URLs.
const absolutize = (html: string) => html.replace(/(src|href)="\/(?!\/)/g, `$1="${siteUrl("/")}`);

// The feed is cached publicly, so it can't follow the visitor's language; posts
// are written in the station's language anyway.
export async function GET() {
  const s = localizeSettings(getSettings(), DEFAULT_LOCALE);
  const posts = allPublishedPosts(30);
  const ids = posts.map((p) => p.id);
  const bodies = new Map(
    ids.length
      ? db().select({ id: schema.posts.id, html: schema.posts.contentHtml }).from(schema.posts).where(inArray(schema.posts.id, ids)).all().map((r) => [r.id, r.html])
      : [],
  );

  const items = posts
    .map((p) => {
      const url = siteUrl(`/blog/${p.slug}`);
      return `<item>
<title>${esc(p.title)}</title>
<link>${url}</link>
<guid isPermaLink="true">${url}</guid>
${p.publishedAt ? `<pubDate>${p.publishedAt.toUTCString()}</pubDate>` : ""}
${p.excerpt ? `<description>${esc(p.excerpt)}</description>` : ""}
${p.tags.map((t) => `<category>${esc(t.name)}</category>`).join("")}
${p.cover ? `<enclosure url="${esc(siteUrl(p.cover.url))}" type="${p.cover.mime}" length="${p.cover.size}"/>` : ""}
<content:encoded>${cdata(absolutize(renderContent(bodies.get(p.id) ?? "")))}</content:encoded>
</item>`;
    })
    .join("\n");

  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:content="http://purl.org/rss/1.0/modules/content/" xmlns:atom="http://www.w3.org/2005/Atom">
<channel>
<title>${esc(s.stationName)}</title>
<link>${siteUrl("/blog")}</link>
<description>${esc(s.tagline)}</description>
<language>${DEFAULT_LOCALE}</language>
<atom:link href="${siteUrl("/feed.xml")}" rel="self" type="application/rss+xml"/>
${posts[0]?.publishedAt ? `<lastBuildDate>${posts[0].updatedAt.toUTCString()}</lastBuildDate>` : ""}
${items}
</channel>
</rss>`;

  return new Response(xml, {
    headers: { "Content-Type": "application/rss+xml; charset=utf-8", "Cache-Control": "public, max-age=300" },
  });
}
