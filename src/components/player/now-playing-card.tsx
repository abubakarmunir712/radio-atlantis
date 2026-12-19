"use client";

import { fmt, t } from "@/i18n/dictionary";
import { AlbumArt } from "./album-art";
import type { NowPlayingPayload } from "@/lib/now-playing";
import { artOf, useNowPlaying } from "./now-playing-context";
import { OnAirBadge } from "./on-air-badge";
import { PlayButton } from "./play-button";

export function NowPlayingCard({ stationName, initial }: { stationName: string; initial?: NowPlayingPayload | null }) {
  const { data, loading, failed } = useNowPlaying(initial);
  const track = data?.track;
  const title = track?.title || stationName;

  return (
    <div className="card relative overflow-hidden p-5 sm:p-6">
      <div className="pointer-events-none absolute -top-24 -right-24 size-64 rounded-full bg-brand/20 blur-3xl" aria-hidden="true" />
      <div className="relative flex flex-col gap-5 sm:flex-row sm:items-center">
        <AlbumArt
          src={artOf(data)}
          priority
          alt={track ? fmt(t.nowPlaying.albumArt, { title: track.text }) : ""}
          size={176}
          className="rounded-xl shadow-2xl shadow-black/40"
        />
        <div className="min-w-0 flex-1">
          <div className="mb-3 flex flex-wrap items-center gap-2">
            <h2 className="text-xs font-bold tracking-widest text-muted uppercase">{t.nowPlaying.heading}</h2>
            <OnAirBadge />
          </div>
          {loading && !data ? (
            <div aria-hidden="true" className="space-y-2">
              <div className="h-7 w-3/4 animate-pulse rounded bg-surface-2" />
              <div className="h-5 w-1/2 animate-pulse rounded bg-surface-2" />
            </div>
          ) : (
            <>
              <p className="font-heading text-2xl leading-tight font-bold break-words sm:text-3xl">{title}</p>
              <p className="mt-1 text-lg text-muted">{track?.artist || (data?.dj.live ? data.dj.name : t.nowPlaying.autoDjLong)}</p>
            </>
          )}
          <div className="mt-5 flex flex-wrap items-center gap-4">
            <PlayButton size="lg" />
            <dl className="flex gap-4 text-sm text-muted">
              {data?.ok && (
                <>
                  <div>
                    <dt className="sr-only">{t.nowPlaying.listenersLabel}</dt>
                    <dd className="flex items-center gap-1.5">
                      <span className="size-2 rounded-full bg-emerald-400" aria-hidden="true" />
                      {data.listeners === 1 ? t.nowPlaying.listenersOne : fmt(t.nowPlaying.listeners, { n: data.listeners })}
                    </dd>
                  </div>
                  {data.bitrate > 0 && (
                    <div>
                      <dt className="sr-only">{t.nowPlaying.bitrateLabel}</dt>
                      <dd>{fmt(t.nowPlaying.bitrate, { n: data.bitrate })}</dd>
                    </div>
                  )}
                </>
              )}
            </dl>
          </div>
          {failed && !data?.ok && <p className="mt-3 text-sm text-muted">{t.nowPlaying.offline}</p>}
        </div>
      </div>
    </div>
  );
}
