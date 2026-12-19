import type { Metadata } from "next";
import { t } from "@/i18n/dictionary";
import { PageHeader } from "@/components/admin/ui";
import { PostEditor } from "../post-editor";

export const metadata: Metadata = { title: t.admin.posts.new };

export default function NewPostPage() {
  return (
    <>
      <PageHeader title={t.admin.posts.new} />
      <PostEditor
        initial={{
          id: null,
          cover: null,
          autosave: null,
          form: {
            title: "",
            slug: "",
            slugAuto: true,
            excerpt: "",
            contentHtml: "",
            coverMediaId: null,
            tags: [],
            status: "draft",
            publishedAt: null,
            seoTitle: "",
            seoDescription: "",
          },
        }}
      />
    </>
  );
}
