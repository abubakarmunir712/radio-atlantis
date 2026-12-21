import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { eq } from "drizzle-orm";
import { db, schema } from "@/db";
import { getT } from "@/i18n/server";
import { PageHeader } from "@/components/admin/ui";
import { PageEditor } from "../page-editor";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getT();
  return { title: t.admin.pages.edit };
}

export default async function EditPage({ params }: PageProps<"/admin/pages/[id]">) {
  const t = await getT();
  const id = Number((await params).id);
  if (!Number.isSafeInteger(id)) notFound();
  const p = db().select().from(schema.pages).where(eq(schema.pages.id, id)).get();
  if (!p) notFound();
  return (
    <>
      <PageHeader title={t.admin.pages.edit} />
      <PageEditor
        key={p.id}
        id={p.id}
        initial={{
          title: p.title,
          slug: p.slug,
          contentHtml: p.contentHtml,
          seoTitle: p.seoTitle,
          seoDescription: p.seoDescription,
          published: p.published,
          showInNav: p.showInNav,
          sortOrder: p.sortOrder,
        }}
      />
    </>
  );
}
