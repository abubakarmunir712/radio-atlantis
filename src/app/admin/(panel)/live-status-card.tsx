"use client";

import { AlbumArt } from "@/components/player/album-art";
import { artOf, useNowPlaying } from "@/components/player/now-playing-context";
import { OnAirBadge } from "@/components/player/on-air-badge";
import { PlayButton } from "@/components/player/play-button";
import { fmt, formatDate } from "@/i18n/dictionary";
import { useLocale, useT } from "@/i18n/client";

export function LiveStatusCard() {
  const t = useT();
  const locale = useLocale();
  const { data, loading } = useNowPlaying();
  return (
    <section className="card p-5">
      <div className="mb-3 flex items-center justify-between gap-2">
        <h2 className="font-semibold">{t.admin.dashboard.liveStatus}</h2>
        <OnAirBadge />
      </div>
      {loading && !data ? (
        <div className="h-20 animate-pulse rounded-xl bg-surface-2" />
      ) : !data?.ok ? (
        <p role="status" className="rounded-lg bg-red-500/10 p-3 text-sm text-danger">
          {t.admin.dashboard.upstreamDown}
        </p>
      ) : (
        <div className="flex items-center gap-3">
          <AlbumArt src={artOf(data)} alt="" size={64} className="rounded-lg" />
          <div className="min-w-0 flex-1">
            <p className="truncate font-medium">{data.track?.title ?? "—"}</p>
            <p className="truncate text-sm text-muted">{data.track?.artist}</p>
            <p className="mt-1 text-xs text-muted">
              {fmt(t.nowPlaying.listeners, { n: data.listeners })} · {fmt(t.nowPlaying.bitrate, { n: data.bitrate })} ·{" "}
              {formatDate(data.fetchedAt, locale, { timeStyle: "medium" })}
              {data.stale && ` (${t.admin.dashboard.stale})`}
            </p>
          </div>
          <PlayButton />
        </div>
      )}
    </section>
  );
}
