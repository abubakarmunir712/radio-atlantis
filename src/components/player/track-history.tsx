"use client";

import { t } from "@/i18n/dictionary";
import type { NowPlayingPayload } from "@/lib/now-playing";
import { useNowPlaying } from "./now-playing-context";

export function TrackHistory({ initial }: { initial?: NowPlayingPayload | null }) {
  const { data, loading } = useNowPlaying(initial);
  const items = data?.history ?? [];

  return (
    <section aria-labelledby="history-heading" className="card p-5 sm:p-6">
      <h2 id="history-heading" className="mb-4 text-lg font-bold">
        {t.nowPlaying.history}
      </h2>
      {loading && !data ? (
        <ul aria-hidden="true" className="space-y-3">
          {Array.from({ length: 6 }, (_, i) => (
            <li key={i} className="h-9 animate-pulse rounded bg-surface-2" />
          ))}
        </ul>
      ) : items.length === 0 ? (
        <p className="text-sm text-muted">{t.nowPlaying.historyEmpty}</p>
      ) : (
        <ol className="max-h-[28rem] divide-y divide-border overflow-y-auto pr-1">
          {items.map((tr, i) => (
            <li key={`${i}-${tr.text}`} className="flex items-baseline gap-3 py-2.5">
              <span className="w-6 shrink-0 text-right text-xs text-muted tabular-nums">{i + 1}</span>
              <div className="min-w-0">
                <p className="truncate text-sm font-medium">{tr.title}</p>
                {tr.artist && <p className="truncate text-xs text-muted">{tr.artist}</p>}
              </div>
            </li>
          ))}
        </ol>
      )}
    </section>
  );
}
