import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getPublishedPage } from "@/lib/queries/pages";
import { renderContent, toPlainText } from "@/lib/sanitize";
import { PageTitle } from "@/components/site/page-title";

export async function generateMetadata({ params }: PageProps<"/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  const page = getPublishedPage(slug);
  if (!page) return {};
  const description = page.seoDescription || toPlainText(page.contentHtml, 160);
  return {
    title: page.seoTitle || page.title,
    description,
    alternates: { canonical: `/${page.slug}` },
    openGraph: { title: page.seoTitle || page.title, description, url: `/${page.slug}` },
  };
}

export default async function SimplePage({ params }: PageProps<"/[slug]">) {
  const { slug } = await params;
  const page = getPublishedPage(slug);
  if (!page) notFound();
  return (
    <article className="container-page max-w-3xl py-12">
      <PageTitle title={page.title} />
      <div className="rt" dangerouslySetInnerHTML={{ __html: renderContent(page.contentHtml) }} />
    </article>
  );
}
