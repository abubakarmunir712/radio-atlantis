import type { Metadata } from "next";
import { t } from "@/i18n/dictionary";
import { PageHeader } from "@/components/admin/ui";
import { PageEditor } from "../page-editor";

export const metadata: Metadata = { title: t.admin.pages.new };

export default function NewPage() {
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
