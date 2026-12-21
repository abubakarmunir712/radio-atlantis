import type { Metadata } from "next";
import { getT } from "@/i18n/server";
import { PageHeader } from "@/components/admin/ui";
import { PageEditor } from "../page-editor";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getT();
  return { title: t.admin.pages.new };
}

export default async function NewPage() {
  const t = await getT();
  return (
    <>
      <PageHeader title={t.admin.pages.new} />
      <PageEditor
        id={null}
        initial={{ title: "", slug: "", contentHtml: "", seoTitle: "", seoDescription: "", published: true, showInNav: false, sortOrder: 0 }}
      />
    </>
  );
}
