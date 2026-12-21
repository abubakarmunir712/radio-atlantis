import type { Metadata } from "next";
import Link from "next/link";
import { and, count, desc, eq, sql } from "drizzle-orm";
import { db, schema } from "@/db";
import { fmt, formatDate } from "@/i18n/dictionary";
import { getLocale, getT } from "@/i18n/server";
import { Icon } from "@/components/icons";
import { EmptyState, PageHeader, StatusPill } from "@/components/admin/ui";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getT();
  return { title: t.admin.posts.title };
}

const PER_PAGE = 25;

export default async function PostsPage({ searchParams }: PageProps<"/admin/posts">) {
  const t = await getT();
  const locale = await getLocale();
  const sp = await searchParams;
  const status = sp.status === "draft" || sp.status === "published" ? sp.status : undefined;
  const q = typeof sp.q === "string" ? sp.q.trim().slice(0, 100) : "";
  const page = Math.max(1, Number(sp.page) || 1);

  const conds = [];
  if (status) conds.push(eq(schema.posts.status, status));
  if (q) conds.push(sql`${schema.posts.title} LIKE ${`%${q.replace(/[%_\\]/g, (c) => `\\${c}`)}%`} ESCAPE '\\'`);
  const where = conds.length ? and(...conds) : undefined;

  const d = db();
  const [{ n: total }] = d.select({ n: count() }).from(schema.posts).where(where).all();
  const posts = d
    .select({ id: schema.posts.id, title: schema.posts.title, slug: schema.posts.slug, status: schema.posts.status, publishedAt: schema.posts.publishedAt, updatedAt: schema.posts.updatedAt })
    .from(schema.posts)
    .where(where)
    .orderBy(desc(schema.posts.updatedAt))
    .limit(PER_PAGE)
    .offset((page - 1) * PER_PAGE)
    .all();
  const pages = Math.max(1, Math.ceil(total / PER_PAGE));
  const now = new Date();
  const p = t.admin.posts;
  const href = (o: Record<string, string | number | undefined>) => {
    const u = new URLSearchParams();
    for (const [k, v] of Object.entries({ status, q: q || undefined, ...o })) if (v) u.set(k, String(v));
    return `/admin/posts${u.size ? `?${u}` : ""}`;
  };

  return (
    <>
      <PageHeader
        title={p.title}
        actions={
          <Link href="/admin/posts/new" className="btn-primary">
            <Icon name="plus" className="size-4" />
            {p.new}
          </Link>
        }
      />
      <div className="mb-4 flex flex-wrap items-center gap-3">
        <nav className="flex gap-1" aria-label={p.fieldStatus}>
          {[
            { v: undefined, label: p.all },
            { v: "draft", label: p.draft },
            { v: "published", label: p.published },
          ].map((f) => (
            <Link
              key={f.label}
              href={href({ status: f.v, page: undefined })}
              aria-current={status === f.v ? "page" : undefined}
              className={`rounded-full px-3 py-1.5 text-sm ${status === f.v ? "bg-surface-2 font-semibold" : "text-muted hover:text-fg"}`}
            >
              {f.label}
            </Link>
          ))}
        </nav>
        <form className="ml-auto" role="search">
          {status && <input type="hidden" name="status" value={status} />}
          <input type="search" name="q" defaultValue={q} placeholder={p.search} aria-label={p.search} className="input w-64" />
        </form>
      </div>

      {posts.length === 0 ? (
        <EmptyState
          icon="pen"
          text={p.empty}
          action={
            <Link href="/admin/posts/new" className="btn-primary">
              {p.new}
            </Link>
          }
        />
      ) : (
        <div className="card overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="border-b border-border text-left text-xs font-semibold text-muted">
              <tr>
                <th className="px-4 py-3 font-medium">{p.colTitle}</th>
                <th className="px-4 py-3 font-medium">{p.colStatus}</th>
                <th className="hidden px-4 py-3 font-medium sm:table-cell">{p.colDate}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {posts.map((post) => {
                const scheduled = post.status === "published" && post.publishedAt && post.publishedAt > now;
                return (
                  <tr key={post.id} className="hover:bg-surface-2/50">
                    <td className="px-4 py-3">
                      <Link href={`/admin/posts/${post.id}`} className="font-medium hover:underline">
                        {post.title || "—"}
                      </Link>
                      <p className="text-xs text-muted">/blog/{post.slug}</p>
                    </td>
                    <td className="px-4 py-3">
                      <StatusPill kind={scheduled ? "scheduled" : post.status}>
                        {scheduled ? p.scheduled : post.status === "published" ? p.published : p.draft}
                      </StatusPill>
                    </td>
                    <td className="hidden px-4 py-3 text-muted sm:table-cell">
                      {formatDate(post.publishedAt ?? post.updatedAt, locale, { dateStyle: "medium" })}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
      {pages > 1 && (
        <nav className="mt-4 flex items-center justify-between text-sm" aria-label={t.blog.pagination}>
          {page > 1 ? <Link className="btn-ghost" href={href({ page: page - 1 })}>{t.common.previous}</Link> : <span />}
          <span className="text-muted">{fmt(t.common.pageOf, { page, total: pages })}</span>
          {page < pages ? <Link className="btn-ghost" href={href({ page: page + 1 })}>{t.common.next}</Link> : <span />}
        </nav>
      )}
    </>
  );
}
