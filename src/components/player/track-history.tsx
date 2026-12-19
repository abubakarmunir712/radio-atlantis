"use client";

import { t } from "@/i18n/dictionary";
import type { NowPlayingPayload } from "@/lib/now-playing";
import { AlbumArt } from "./album-art";
import { useNowPlaying } from "./now-playing-context";

export function TrackHistory({ initial }: { initial?: NowPlayingPayload | null }) {
  const { data, loading } = useNowPlaying(initial);
  const items = data?.history ?? [];

  return (
    <section aria-labelledby="history-heading" className="flex min-w-0 flex-col">
      <h2 id="history-heading" className="section-title">
        {t.nowPlaying.history}
      </h2>
      {loading && !data ? (
        <ul aria-hidden="true" className="space-y-2">
          {Array.from({ length: 6 }, (_, i) => (
            <li key={i} className="h-14 animate-pulse bg-surface-2" />
          ))}
        </ul>
      ) : items.length === 0 ? (
        <p className="text-sm text-muted">{t.nowPlaying.historyEmpty}</p>
      ) : (
        <ol className="scroll-brand max-h-[31rem] overflow-y-auto pr-2">
          {items.map((tr, i) => (
            <li key={`${i}-${tr.text}`} className="flex items-center gap-3 border-b border-line-soft py-2.5 first:pt-0">
              <AlbumArt src={tr.art ? `${tr.art}?w=96` : null} alt="" size={48} lazy className="rounded-md border-(length:--bw) border-line" />
              <div className="min-w-0 flex-1">
                <p className="truncate font-condensed text-[0.95rem] leading-tight font-semibold tracking-wide uppercase">{tr.title}</p>
                {tr.artist && <p className="truncate text-xs text-muted">{tr.artist}</p>}
              </div>
              <span className={`display w-9 shrink-0 text-right text-2xl ${i === 0 ? "text-brand-ink" : "text-fg/30"}`} aria-hidden={i !== 0}>
                {String(i + 1).padStart(2, "0")}
              </span>
            </li>
          ))}
        </ol>
      )}
    </section>
  );
}
