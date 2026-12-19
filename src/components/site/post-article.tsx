import Image from "next/image";
import Link from "next/link";
import { fmt, formatDate, t } from "@/i18n/dictionary";
import type { PostCard } from "@/lib/queries/posts";
import { renderContent } from "@/lib/sanitize";

export function PostArticle({ card, contentHtml }: { card: PostCard; contentHtml: string }) {
  const updated = card.publishedAt && card.updatedAt.getTime() - card.publishedAt.getTime() > 24 * 3600 * 1000;
  return (
    <article className="container-page max-w-3xl py-10">
      <Link href="/blog" className="text-sm text-muted hover:text-fg">
        ← {t.blog.backToBlog}
      </Link>
      <header className="mt-6 mb-8">
        <h1 className="text-3xl leading-tight font-bold sm:text-5xl">{card.title}</h1>
        <p className="mt-4 flex flex-wrap gap-x-4 text-sm text-muted">
          {card.publishedAt && (
            <time dateTime={card.publishedAt.toISOString()}>{fmt(t.blog.publishedOn, { date: formatDate(card.publishedAt) })}</time>
          )}
          {updated && <time dateTime={card.updatedAt.toISOString()}>{fmt(t.blog.updatedOn, { date: formatDate(card.updatedAt) })}</time>}
        </p>
      </header>
      {card.cover && (
        <Image
          src={card.cover.url}
          alt={card.cover.alt}
          width={card.cover.width}
          height={card.cover.height}
          priority
          sizes="(min-width: 768px) 768px, 100vw"
          className="mb-10 w-full rounded-2xl"
        />
      )}
      <div className="rt" dangerouslySetInnerHTML={{ __html: renderContent(contentHtml) }} />
      {card.tags.length > 0 && (
        <footer className="mt-12 border-t border-border pt-6">
          <h2 className="sr-only">{t.blog.tags}</h2>
          <ul className="flex flex-wrap gap-2">
            {card.tags.map((tag) => (
              <li key={tag.slug}>
                <Link href={`/blog?tag=${tag.slug}`} className="rounded-full bg-surface-2 px-3 py-1 text-sm text-muted hover:text-fg">
                  #{tag.name}
                </Link>
              </li>
            ))}
          </ul>
        </footer>
      )}
    </article>
  );
}
