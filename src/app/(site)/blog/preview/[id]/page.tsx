import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getT } from "@/i18n/server";
import { requireAdmin } from "@/lib/auth/session";
import { postInput } from "@/lib/posts";
import { getPostForPreview } from "@/lib/queries/posts";
import { mediaById } from "@/lib/queries/media";
import { PostArticle } from "@/components/site/post-article";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getT();
  return { title: t.blog.preview, robots: { index: false, follow: false } };
}

// Admin-only (also guarded by proxy.ts). Shows unsaved autosaved edits when newer.
export default async function PreviewPage({ params }: PageProps<"/blog/preview/[id]">) {
  const t = await getT();
  await requireAdmin();
  const id = Number((await params).id);
  if (!Number.isSafeInteger(id)) notFound();
  const post = getPostForPreview(id);
  if (!post) notFound();

  let card = post.card;
  let html = post.contentHtml;
  if (post.autosave && post.autosavedAt && post.autosavedAt > post.updatedAt) {
    const snap = postInput.safeParse(JSON.parse(post.autosave));
    if (snap.success) {
      html = snap.data.contentHtml;
      card = {
        ...card,
        title: snap.data.title,
        excerpt: snap.data.excerpt,
        cover: mediaById(snap.data.coverMediaId),
        tags: snap.data.tags.map((name) => ({ name, slug: "" })),
      };
    }
  }

  return (
    <>
      <div role="status" className="bg-amber-500 px-4 py-2 text-center text-sm font-semibold text-black">
        {t.blog.preview}
      </div>
      <PostArticle card={{ ...card, publishedAt: card.publishedAt ?? new Date() }} contentHtml={html} />
    </>
  );
}
