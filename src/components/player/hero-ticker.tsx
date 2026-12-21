"use client";

import { Fragment } from "react";
import { fmt } from "@/i18n/dictionary";
import { useT } from "@/i18n/client";
import type { NowPlayingPayload } from "@/lib/now-playing";
import { useNowPlaying } from "./now-playing-context";

/** Scrolling "on air" strip under the hero. Decorative: the same info is announced by the player bar. */
export function HeroTicker({ initial, tagline }: { initial?: NowPlayingPayload | null; tagline: string }) {
  const t = useT();
  const { data } = useNowPlaying(initial);
  const items = [
    data?.dj.live ? `${t.nowPlaying.onAir}: ${data.djProfile?.name ?? data.dj.name}` : `${t.nowPlaying.onAir} · ${t.nowPlaying.autoDj}`,
    data?.track ? data.track.text : t.nowPlaying.unknown,
    data?.ok ? fmt(t.nowPlaying.listeners, { n: data.listeners }) : null,
    data?.bitrate ? fmt(t.nowPlaying.bitrate, { n: data.bitrate }) : null,
    tagline,
  ].filter(Boolean) as string[];

  const row = (
    <span className="flex shrink-0 items-center gap-6 pr-6">
      {items.map((it, i) => (
        <Fragment key={i}>
          <span className="whitespace-nowrap">{it}</span>
          <span className="text-brand-on-panel">✦</span>
        </Fragment>
      ))}
    </span>
  );

  return (
    <div className="group overflow-hidden border-t-(length:--bw) border-line bg-panel py-2.5 text-on-panel" aria-hidden="true">
      <div className="kicker marquee flex w-max group-hover:[animation-play-state:paused]">
        {row}
        {row}
        {row}
        {row}
      </div>
    </div>
  );
}
