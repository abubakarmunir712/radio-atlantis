import Image from "next/image";
import Link from "next/link";
import { fmt, formatDate } from "@/i18n/dictionary";
import { getLocale, getT } from "@/i18n/server";
import type { PostCard } from "@/lib/queries/posts";
import { renderContent } from "@/lib/sanitize";

export async function PostArticle({ card, contentHtml }: { card: PostCard; contentHtml: string }) {
  const t = await getT();
  const locale = await getLocale();
  const updated = card.publishedAt && card.updatedAt.getTime() - card.publishedAt.getTime() > 24 * 3600 * 1000;
  return (
    <article className="container-page max-w-3xl py-10">
      <Link href="/blog" className="kicker text-brand-ink hover:underline">
        ← {t.blog.backToBlog}
      </Link>
      <header className="mt-6 mb-8 title-rule pb-6">
        <h1 className="display text-[clamp(2.75rem,8vw,5.5rem)]">{card.title}</h1>
        <p className="kicker mt-5 flex flex-wrap gap-x-5 gap-y-1 text-muted">
          {card.publishedAt && <time dateTime={card.publishedAt.toISOString()}>{fmt(t.blog.publishedOn, { date: formatDate(card.publishedAt, locale) })}</time>}
          {updated && <time dateTime={card.updatedAt.toISOString()}>{fmt(t.blog.updatedOn, { date: formatDate(card.updatedAt, locale) })}</time>}
        </p>
      </header>
      {card.cover && (
        <figure className="mb-10">
          <div className="frame">
            <Image
              src={card.cover.url}
              alt={card.cover.alt}
              width={card.cover.width}
              height={card.cover.height}
              priority
              sizes="(min-width: 768px) 768px, 100vw"
              className="frame-inner w-full"
            />
          </div>
          {/* The media caption holds the photo credit (required for CC BY images). */}
          {card.cover.caption && <figcaption className="kicker mt-2 text-center text-muted normal-case">{card.cover.caption}</figcaption>}
        </figure>
      )}
      <div className="rt" dangerouslySetInnerHTML={{ __html: renderContent(contentHtml) }} />
      {card.tags.length > 0 && (
        <footer className="mt-12 border-t-(length:--bw) border-line pt-6">
          <h2 className="sr-only">{t.blog.tags}</h2>
          <ul className="flex flex-wrap gap-2">
            {card.tags.map((tag) => (
              <li key={tag.slug || tag.name}>
                <Link href={`/blog?tag=${tag.slug}`} className="kicker inline-block rounded-full bg-surface-2 px-3.5 py-1.5 transition-colors hover:bg-fg hover:text-bg">
                  {tag.name}
                </Link>
              </li>
            ))}
          </ul>
        </footer>
      )}
    </article>
  );
}
