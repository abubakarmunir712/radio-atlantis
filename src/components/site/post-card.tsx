import Image from "next/image";
import Link from "next/link";
import { formatDate } from "@/i18n/dictionary";
import { getLocale } from "@/i18n/server";
import type { PostCard as PostCardData } from "@/lib/queries/posts";

export async function PostCard({ post, priority = false, as: H = "h3" }: { post: PostCardData; priority?: boolean; as?: "h2" | "h3" }) {
  const locale = await getLocale();
  return (
    <article className="group flex flex-col overflow-hidden rounded-xl border-(length:--bw) border-line bg-card transition-shadow hover:shadow-(--shadow-lg)">
      <Link href={`/blog/${post.slug}`} className="relative block aspect-[16/10] overflow-hidden border-b-(length:--bw) border-line bg-brand" tabIndex={-1} aria-hidden="true">
        {post.cover ? (
          <Image
            src={post.cover.width > 800 ? post.cover.url : post.cover.thumbUrl}
            alt=""
            width={post.cover.width}
            height={post.cover.height}
            priority={priority}
            sizes="(min-width: 1024px) 33vw, (min-width: 640px) 50vw, 100vw"
            className="size-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
          />
        ) : (
          <div className="size-full bg-[repeating-radial-gradient(circle_at_50%_120%,transparent_0_14px,color-mix(in_oklab,var(--brand-contrast),transparent_85%)_14px_16px)]" />
        )}
      </Link>
      <div className="flex flex-1 flex-col p-4">
        {post.publishedAt && (
          <time dateTime={post.publishedAt.toISOString()} className="kicker text-muted">
            {formatDate(post.publishedAt, locale)}
          </time>
        )}
        <H className="display mt-2 text-[1.75rem] leading-[0.95]">
          <Link href={`/blog/${post.slug}`} className="hover:text-brand-ink">
            {post.title}
          </Link>
        </H>
        {post.excerpt && <p className="mt-3 line-clamp-3 text-sm text-muted">{post.excerpt}</p>}
        {post.tags.length > 0 && (
          <ul className="mt-auto flex flex-wrap gap-1.5 pt-4">
            {post.tags.map((tag) => (
              <li key={tag.slug}>
                <Link href={`/blog?tag=${tag.slug}`} className="kicker inline-block rounded-full bg-surface-2 px-3 py-1 transition-colors hover:bg-fg hover:text-bg">
                  {tag.name}
                </Link>
              </li>
            ))}
          </ul>
        )}
      </div>
    </article>
  );
}
