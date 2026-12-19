import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { siteUrl } from "@/lib/env";
import { getPublishedPost } from "@/lib/queries/posts";
import { toPlainText } from "@/lib/sanitize";
import { getSettings } from "@/lib/settings";
import { JsonLd } from "@/components/site/json-ld";
import { PostArticle } from "@/components/site/post-article";

export async function generateMetadata({ params }: PageProps<"/blog/[slug]">): Promise<Metadata> {
  const post = getPublishedPost((await params).slug);
  if (!post) return {};
  const title = post.seoTitle || post.title;
  const description = post.seoDescription || post.excerpt || toPlainText(post.contentHtml, 160);
  const image = post.card.cover ? [{ url: post.card.cover.url, width: post.card.cover.width, height: post.card.cover.height, alt: post.card.cover.alt }] : undefined;
  return {
    title,
    description,
    alternates: { canonical: `/blog/${post.slug}` },
    openGraph: {
      type: "article",
      title,
      description,
      url: `/blog/${post.slug}`,
      publishedTime: post.publishedAt?.toISOString(),
      modifiedTime: post.updatedAt.toISOString(),
      tags: post.card.tags.map((t) => t.name),
      images: image,
    },
    twitter: { card: image ? "summary_large_image" : "summary", title, description, images: image?.map((i) => i.url) },
  };
}

export default async function PostPage({ params }: PageProps<"/blog/[slug]">) {
  const post = getPublishedPost((await params).slug);
  if (!post) notFound();
  const s = getSettings();
  const url = siteUrl(`/blog/${post.slug}`);

  return (
    <>
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@type": "BlogPosting",
          headline: post.title,
          description: post.seoDescription || post.excerpt || toPlainText(post.contentHtml, 160),
          datePublished: post.publishedAt?.toISOString(),
          dateModified: post.updatedAt.toISOString(),
          mainEntityOfPage: { "@type": "WebPage", "@id": url },
          url,
          image: post.card.cover ? [siteUrl(post.card.cover.url)] : undefined,
          keywords: post.card.tags.map((t) => t.name).join(", ") || undefined,
          author: { "@type": "Organization", name: s.stationName, url: siteUrl() },
          publisher: {
            "@type": "Organization",
            name: s.stationName,
            ...(s.logoUrl ? { logo: { "@type": "ImageObject", url: s.logoUrl.startsWith("/") ? siteUrl(s.logoUrl) : s.logoUrl } } : {}),
          },
        }}
      />
      <PostArticle card={post.card} contentHtml={post.contentHtml} />
    </>
  );
}
