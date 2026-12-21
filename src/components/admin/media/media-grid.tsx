"use client";

import Image from "next/image";
import { useT } from "@/i18n/client";
import type { MediaView } from "@/lib/queries/media";

export function MediaGrid({
  items,
  loading,
  hasMore,
  onLoadMore,
  onSelect,
  emptyText,
  selectedId,
}: {
  items: MediaView[];
  loading: boolean;
  hasMore: boolean;
  onLoadMore: () => void;
  onSelect: (m: MediaView) => void;
  emptyText: string;
  selectedId?: number | null;
}) {
  const t = useT();
  if (!loading && items.length === 0) return <p className="py-10 text-center text-sm text-muted">{emptyText}</p>;
  return (
    <div>
      <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4 xl:grid-cols-6">
        {items.map((m) => (
          <li key={m.id}>
            <button
              type="button"
              onClick={() => onSelect(m)}
              className={`group relative block aspect-square w-full overflow-hidden rounded-lg bg-surface-2 ring-offset-2 ring-offset-bg ${
                selectedId === m.id ? "ring-2 ring-brand" : "hover:ring-2 hover:ring-border"
              }`}
              aria-label={m.alt || m.originalName}
            >
              <Image src={m.thumbUrl} alt="" width={400} height={Math.round((400 * m.height) / Math.max(m.width, 1))} className="size-full object-cover" />
              {m.mime === "image/gif" && <span className="absolute top-1.5 left-1.5 rounded-full bg-black/70 px-1.5 text-[10px] font-bold text-white">GIF</span>}
              {!m.alt && (
                <span className="absolute right-1.5 bottom-1.5 rounded-full bg-amber-500/90 px-1.5 text-[10px] font-bold text-black" title={t.admin.editor.altMissing}>
                  ALT
                </span>
              )}
            </button>
          </li>
        ))}
        {loading &&
          Array.from({ length: 6 }, (_, i) => (
            <li key={`s${i}`} className="aspect-square animate-pulse rounded-lg bg-surface-2" aria-hidden="true" />
          ))}
      </ul>
      {hasMore && !loading && (
        <div className="mt-4 text-center">
          <button type="button" className="btn-ghost" onClick={onLoadMore}>
            {t.admin.media.loadMore}
          </button>
        </div>
      )}
    </div>
  );
}
