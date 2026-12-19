"use client";

import { fmt, t } from "@/i18n/dictionary";
import type { NowPlayingPayload } from "@/lib/now-playing";
import { artOf, useNowPlaying } from "./now-playing-context";
import { OnAirBadge } from "./on-air-badge";
import { PlayButton } from "./play-button";
import { usePlayer } from "./player-context";
import { Vinyl } from "./vinyl";

/** The "record deck": cover on a spinning vinyl (cyan panel) + big track info. */
export function NowPlayingCard({ stationName, initial }: { stationName: string; initial?: NowPlayingPayload | null }) {
  const { data, loading, failed } = useNowPlaying(initial);
  const { status } = usePlayer();
  const track = data?.track;
  const title = track?.title || stationName;

  return (
    <section aria-labelledby="np-heading" className="grid border-2 border-fg md:grid-cols-[minmax(0,22rem)_1fr]">
      <div className="relative grid place-items-center overflow-hidden border-b-2 border-fg bg-brand p-6 sm:p-8 md:border-r-2 md:border-b-0">
        {/* Concentric rings echo the record behind it. */}
        <div className="pointer-events-none absolute inset-0 bg-[repeating-radial-gradient(circle_at_50%_50%,transparent_0_22px,color-mix(in_oklab,var(--brand-contrast),transparent_88%)_22px_24px)]" aria-hidden="true" />
        <div className="relative w-[min(100%,17rem)]">
          <div className="aspect-square w-full">
            <Vinyl src={artOf(data)} alt={track ? fmt(t.nowPlaying.albumArt, { title: track.text }) : ""} spinning={status === "playing"} priority />
          </div>
        </div>
      </div>

      <div className="flex min-w-0 flex-col justify-between gap-6 bg-bg p-5 sm:p-8">
        <div>
          <div className="mb-4 flex flex-wrap items-center gap-3">
            <h2 id="np-heading" className="kicker border-b-2 border-fg pb-0.5">
              {t.nowPlaying.heading}
            </h2>
            <OnAirBadge />
          </div>
          {loading && !data ? (
            <div aria-hidden="true" className="space-y-3">
              <div className="h-12 w-3/4 animate-pulse bg-surface-2" />
              <div className="h-6 w-1/2 animate-pulse bg-surface-2" />
            </div>
          ) : (
            <>
              <p className="display text-[clamp(2.2rem,5.5vw,4rem)] break-words">{title}</p>
              <p className="mt-3 font-condensed text-lg font-semibold tracking-wide text-muted uppercase">
                {track?.artist || (data?.dj.live ? data.dj.name : t.nowPlaying.autoDjLong)}
              </p>
            </>
          )}
          {failed && !data?.ok && <p className="mt-3 text-sm text-muted">{t.nowPlaying.offline}</p>}
        </div>

        <div className="flex flex-wrap items-center gap-5 border-t-2 border-fg pt-5">
          <PlayButton size="lg" />
          {data?.ok && (
            <dl className="flex gap-6">
              <div>
                <dt className="kicker text-muted">{t.nowPlaying.listenersLabel}</dt>
                <dd className="display text-3xl">{data.listeners}</dd>
              </div>
              {data.bitrate > 0 && (
                <div>
                  <dt className="kicker text-muted">{t.nowPlaying.bitrateLabel}</dt>
                  <dd className="display text-3xl">
                    {data.bitrate}
                    <span className="ml-1 font-condensed text-sm">kbps</span>
                  </dd>
                </div>
              )}
            </dl>
          )}
        </div>
      </div>
    </section>
  );
}
