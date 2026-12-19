import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { fmt, t } from "@/i18n/dictionary";
import { getTag, listPublishedPosts } from "@/lib/queries/posts";
import { PostCard } from "@/components/site/post-card";
import { Icon } from "@/components/icons";

function parse(sp: Record<string, string | string[] | undefined>) {
  const page = Math.max(1, Math.min(10_000, Number(sp.page) || 1));
  const tag = typeof sp.tag === "string" && /^[a-z0-9-]{1,40}$/.test(sp.tag) ? sp.tag : undefined;
  return { page, tag };
}

export async function generateMetadata({ searchParams }: PageProps<"/blog">): Promise<Metadata> {
  const { page, tag } = parse(await searchParams);
  const tagInfo = tag ? getTag(tag) : null;
  const title = tagInfo ? fmt(t.blog.taggedWith, { tag: tagInfo.name }) : t.blog.title;
  const qs = new URLSearchParams({ ...(tag ? { tag } : {}), ...(page > 1 ? { page: String(page) } : {}) });
  return {
    title: page > 1 ? `${title} (${page})` : title,
    description: t.blog.description,
    alternates: { canonical: `/blog${qs.size ? `?${qs}` : ""}` },
    openGraph: { title, description: t.blog.description, url: "/blog" },
  };
}

export default async function BlogPage({ searchParams }: PageProps<"/blog">) {
  const { page, tag } = parse(await searchParams);
  const tagInfo = tag ? getTag(tag) : null;
  if (tag && !tagInfo) notFound();
  const { posts, pages } = listPublishedPosts({ page, tag });
  if (page > 1 && page > pages) notFound();

  const href = (p: number) => {
    const u = new URLSearchParams();
    if (tag) u.set("tag", tag);
    if (p > 1) u.set("page", String(p));
    return `/blog${u.size ? `?${u}` : ""}`;
  };

  return (
    <div className="container-page py-10">
      <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-4xl font-bold">{tagInfo ? fmt(t.blog.taggedWith, { tag: tagInfo.name }) : t.blog.title}</h1>
          {tagInfo ? (
            <Link href="/blog" className="mt-2 inline-block text-sm text-muted hover:text-fg">
              ← {t.blog.clearTag}
            </Link>
          ) : (
            <p className="mt-2 text-muted">{t.blog.description}</p>
          )}
        </div>
        <a href="/feed.xml" className="inline-flex items-center gap-1.5 text-sm text-muted hover:text-fg">
          <Icon name="rss" className="size-4" />
          {t.blog.rss}
        </a>
      </div>

      {posts.length === 0 ? (
        <p className="card p-10 text-center text-muted">{tag ? t.blog.emptyTag : t.blog.empty}</p>
      ) : (
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {posts.map((post, i) => (
            <PostCard key={post.id} post={post} priority={i < 2} as="h2" />
          ))}
        </div>
      )}

      {pages > 1 && (
        <nav aria-label={t.blog.pagination} className="mt-10 flex items-center justify-between">
          {page > 1 ? (
            <Link href={href(page - 1)} rel="prev" className="btn-ghost">
              ← {t.common.previous}
            </Link>
          ) : (
            <span />
          )}
          <span className="text-sm text-muted">{fmt(t.common.pageOf, { page, total: pages })}</span>
          {page < pages ? (
            <Link href={href(page + 1)} rel="next" className="btn-ghost">
              {t.common.next} →
            </Link>
          ) : (
            <span />
          )}
        </nav>
      )}
    </div>
  );
}
