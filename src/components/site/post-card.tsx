import Image from "next/image";
import Link from "next/link";
import { formatDate } from "@/i18n/dictionary";
import type { PostCard as PostCardData } from "@/lib/queries/posts";

export function PostCard({ post, priority = false, as: H = "h3" }: { post: PostCardData; priority?: boolean; as?: "h2" | "h3" }) {
  return (
    <article className="card group flex flex-col overflow-hidden transition-colors hover:border-muted">
      <Link href={`/blog/${post.slug}`} className="relative block aspect-[16/9] overflow-hidden bg-surface-2" tabIndex={-1} aria-hidden="true">
        {post.cover ? (
          <Image
            src={post.cover.width > 800 ? post.cover.url : post.cover.thumbUrl}
            alt=""
            width={post.cover.width}
            height={post.cover.height}
            priority={priority}
            className="size-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
          />
        ) : (
          <div className="size-full bg-gradient-to-br from-brand/30 to-accent/30" />
        )}
      </Link>
      <div className="flex flex-1 flex-col p-4">
        {post.publishedAt && (
          <time dateTime={post.publishedAt.toISOString()} className="text-xs text-muted">
            {formatDate(post.publishedAt)}
          </time>
        )}
        <H className="mt-1 text-lg leading-snug font-bold">
          <Link href={`/blog/${post.slug}`} className="hover:text-brand">
            {post.title}
          </Link>
        </H>
        {post.excerpt && <p className="mt-2 line-clamp-3 text-sm text-muted">{post.excerpt}</p>}
        {post.tags.length > 0 && (
          <ul className="mt-auto flex flex-wrap gap-1.5 pt-3">
            {post.tags.map((tag) => (
              <li key={tag.slug}>
                <Link href={`/blog?tag=${tag.slug}`} className="rounded-full bg-surface-2 px-2.5 py-0.5 text-xs text-muted hover:text-fg">
                  #{tag.name}
                </Link>
              </li>
            ))}
          </ul>
        )}
      </div>
    </article>
  );
}
