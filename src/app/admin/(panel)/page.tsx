import type { Metadata } from "next";
import Link from "next/link";
import { and, count, desc, eq, gt } from "drizzle-orm";
import { db, schema } from "@/db";
import { formatDate } from "@/i18n/dictionary";
import { getLocale, getT } from "@/i18n/server";
import { Icon } from "@/components/icons";
import { EmptyState, PageHeader, StatusPill } from "@/components/admin/ui";
import { LiveStatusCard } from "./live-status-card";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getT();
  return { title: t.admin.dashboard.title };
}

function n(q: { n: number }[]) {
  return q[0]?.n ?? 0;
}

export default async function DashboardPage() {
  const t = await getT();
  const locale = await getLocale();
  const d = db();
  const now = new Date();
  const published = n(d.select({ n: count() }).from(schema.posts).where(eq(schema.posts.status, "published")).all());
  const drafts = n(d.select({ n: count() }).from(schema.posts).where(eq(schema.posts.status, "draft")).all());
  const media = n(d.select({ n: count() }).from(schema.media).all());
  const unread = n(d.select({ n: count() }).from(schema.contactMessages).where(eq(schema.contactMessages.read, false)).all());
  const shows = n(d.select({ n: count() }).from(schema.shows).all());
  const djs = n(d.select({ n: count() }).from(schema.djs).all());

  const recentPosts = d.select().from(schema.posts).orderBy(desc(schema.posts.updatedAt)).limit(5).all();
  const messages = d
    .select()
    .from(schema.contactMessages)
    .where(eq(schema.contactMessages.read, false))
    .orderBy(desc(schema.contactMessages.createdAt))
    .limit(5)
    .all();
  const scheduledCount = n(
    d
      .select({ n: count() })
      .from(schema.posts)
      .where(and(eq(schema.posts.status, "published"), gt(schema.posts.publishedAt, now)))
      .all(),
  );

  const stats = [
    { label: t.admin.dashboard.published, value: published, href: "/admin/posts?status=published" },
    { label: t.admin.dashboard.drafts, value: drafts, href: "/admin/posts?status=draft" },
    { label: t.admin.dashboard.unread, value: unread, href: "/admin/messages" },
    { label: t.admin.dashboard.media, value: media, href: "/admin/media" },
    { label: t.admin.dashboard.shows, value: shows, href: "/admin/schedule" },
    { label: t.admin.dashboard.djs, value: djs, href: "/admin/djs" },
  ];

  return (
    <>
      <PageHeader
        title={t.admin.dashboard.title}
        actions={
          <Link href="/admin/posts/new" className="btn-primary">
            <Icon name="plus" className="size-4" />
            {t.admin.dashboard.newPost}
          </Link>
        }
      />
      <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_22rem]">
        <div className="space-y-6">
          <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3">
            {stats.map((s) => (
              <li key={s.label}>
                <Link href={s.href} className="card block p-4 hover:border-muted">
                  <p className="text-3xl font-bold tabular-nums">{s.value}</p>
                  <p className="text-sm text-muted">{s.label}</p>
                </Link>
              </li>
            ))}
          </ul>

          <section className="card p-5">
            <h2 className="mb-3 font-semibold">{t.admin.dashboard.recentPosts}</h2>
            {recentPosts.length === 0 ? (
              <p className="text-sm text-muted">{t.admin.dashboard.noPosts}</p>
            ) : (
              <ul className="divide-y divide-border">
                {recentPosts.map((p) => {
                  const scheduled = p.status === "published" && p.publishedAt && p.publishedAt > now;
                  return (
                    <li key={p.id} className="flex items-center justify-between gap-3 py-2.5">
                      <Link href={`/admin/posts/${p.id}`} className="truncate font-medium hover:underline">
                        {p.title || "—"}
                      </Link>
                      <div className="flex shrink-0 items-center gap-3 text-xs text-muted">
                        <span className="hidden sm:inline">{formatDate(p.updatedAt, locale, { dateStyle: "medium" })}</span>
                        <StatusPill kind={scheduled ? "scheduled" : p.status}>
                          {scheduled ? t.admin.posts.scheduled : p.status === "published" ? t.admin.posts.published : t.admin.posts.draft}
                        </StatusPill>
                      </div>
                    </li>
                  );
                })}
              </ul>
            )}
            {scheduledCount > 0 && (
              <p className="mt-3 text-xs text-muted">
                {t.admin.posts.scheduled}: {scheduledCount}
              </p>
            )}
          </section>
        </div>

        <div className="space-y-6">
          <LiveStatusCard />
          <section className="card p-5">
            <h2 className="mb-3 font-semibold">{t.admin.dashboard.recentMessages}</h2>
            {messages.length === 0 ? (
              <EmptyState icon="inbox" text={t.admin.dashboard.noMessages} />
            ) : (
              <ul className="divide-y divide-border">
                {messages.map((m) => (
                  <li key={m.id} className="py-2.5">
                    <Link href={`/admin/messages#m${m.id}`} className="block hover:underline">
                      <span className="font-medium">{m.name}</span>
                      <span className="block truncate text-sm text-muted">{m.subject || m.message}</span>
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>
      </div>
    </>
  );
}
