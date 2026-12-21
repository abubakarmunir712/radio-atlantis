import type { Metadata } from "next";
import { getT } from "@/i18n/server";
import { PageHeader } from "@/components/admin/ui";
import { PostEditor } from "../post-editor";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getT();
  return { title: t.admin.posts.new };
}

export default async function NewPostPage() {
  const t = await getT();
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
