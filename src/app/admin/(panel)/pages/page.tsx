import type { Metadata } from "next";
import Link from "next/link";
import { asc } from "drizzle-orm";
import { db, schema } from "@/db";
import { getT } from "@/i18n/server";
import { Icon } from "@/components/icons";
import { EmptyState, PageHeader, StatusPill } from "@/components/admin/ui";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getT();
  return { title: t.admin.pages.title };
}

export default async function PagesPage() {
  const t = await getT();
  const pages = db().select().from(schema.pages).orderBy(asc(schema.pages.sortOrder), asc(schema.pages.title)).all();
  const pg = t.admin.pages;
  return (
    <>
      <PageHeader
        title={pg.title}
        actions={
          <Link href="/admin/pages/new" className="btn-primary">
            <Icon name="plus" className="size-4" />
            {pg.new}
          </Link>
        }
      />
      {pages.length === 0 ? (
        <EmptyState icon="file" text={pg.empty} />
      ) : (
        <ul className="card divide-y divide-border">
          {pages.map((p) => (
            <li key={p.id} className="flex items-center justify-between gap-3 p-4">
              <div className="min-w-0">
                <Link href={`/admin/pages/${p.id}`} className="font-medium hover:underline">
                  {p.title}
                </Link>
                <p className="text-xs text-muted">/{p.slug}</p>
              </div>
              <div className="flex shrink-0 gap-2">
                {p.showInNav && <StatusPill kind="muted">{pg.showInNav}</StatusPill>}
                <StatusPill kind={p.published ? "published" : "draft"}>{p.published ? pg.published : t.admin.posts.draft}</StatusPill>
              </div>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
