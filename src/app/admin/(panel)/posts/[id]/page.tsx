import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { eq } from "drizzle-orm";
import { db, schema } from "@/db";
import { getT } from "@/i18n/server";
import { requireAdmin } from "@/lib/auth/session";
import { postInput, tagNamesForPost } from "@/lib/posts";
import { mediaById } from "@/lib/queries/media";
import { slugify } from "@/lib/slug";
import { PageHeader } from "@/components/admin/ui";
import { PostEditor, type PostForm } from "../post-editor";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getT();
  return { title: t.admin.posts.edit };
}

export default async function EditPostPage({ params }: PageProps<"/admin/posts/[id]">) {
  const t = await getT();
  await requireAdmin();
  const id = Number((await params).id);
  if (!Number.isSafeInteger(id)) notFound();
  const post = db().select().from(schema.posts).where(eq(schema.posts.id, id)).get();
  if (!post) notFound();

  const form: PostForm = {
    title: post.title,
    slug: post.slug,
    // Keep auto-slugging for drafts whose slug still matches the title.
    slugAuto: post.status === "draft" && post.slug === (slugify(post.title) || "untitled"),
    excerpt: post.excerpt,
    contentHtml: post.contentHtml,
    coverMediaId: post.coverMediaId,
    tags: tagNamesForPost(post.id),
    status: post.status,
    publishedAt: post.publishedAt?.getTime() ?? null,
    seoTitle: post.seoTitle,
    seoDescription: post.seoDescription,
  };

  let autosave: { form: PostForm; at: number } | null = null;
  if (post.autosave && post.autosavedAt && post.autosavedAt > post.updatedAt) {
    try {
      const parsed = postInput.safeParse(JSON.parse(post.autosave));
      if (parsed.success) autosave = { form: { ...parsed.data, status: post.status }, at: post.autosavedAt.getTime() };
    } catch {}
  }

  return (
    <>
      <PageHeader title={t.admin.posts.edit} />
      <PostEditor key={post.id} initial={{ id: post.id, form, cover: mediaById(post.coverMediaId), autosave }} />
    </>
  );
}
