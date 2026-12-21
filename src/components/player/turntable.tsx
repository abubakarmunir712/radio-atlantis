"use client";

import { fmt } from "@/i18n/dictionary";
import { useT } from "@/i18n/client";
import type { NowPlayingPayload } from "@/lib/now-playing";
import { artOf, useNowPlaying } from "./now-playing-context";
import { usePlayer } from "./player-context";
import { Vinyl } from "./vinyl";

/**
 * Hero turntable: the current cover spins on the platter while the stream
 * plays and the tonearm swings onto the record. The start/stop button really
 * toggles the stream.
 */
export function Turntable({ initial }: { initial?: NowPlayingPayload | null }) {
  const t = useT();
  const { data } = useNowPlaying(initial);
  const { status, toggle, hasStream } = usePlayer();
  const playing = status === "playing";
  const armDown = status === "playing" || status === "loading" || status === "retrying";
  const track = data?.track;

  return (
    <div className="deck relative w-full overflow-hidden rounded-xl border-(length:--bw) border-line bg-panel shadow-(--shadow-lg)">
      {/* Plinth */}
      <div className="relative aspect-[1.18/1] w-full">
        {/* Platter + record */}
        <div className="absolute top-[7%] left-[5%] aspect-square h-[86%]">
          <div className="absolute inset-[-3%] rounded-full bg-[color-mix(in_oklab,var(--panel),var(--on-panel)_12%)]" aria-hidden="true" />
          <Vinyl src={artOf(data)} alt={track ? fmt(t.nowPlaying.albumArt, { title: track.text }) : ""} spinning={playing} priority />
        </div>

        {/* Tonearm: pivots at its base, swings onto the record while playing. */}
        <svg
          viewBox="0 0 60 200"
          className="absolute top-[4%] right-[5%] h-[78%] origin-[70%_11%] transition-transform duration-700 ease-out"
          style={{ transform: `rotate(${armDown ? 24 : 2}deg)` }}
          aria-hidden="true"
        >
          <circle cx="42" cy="22" r="15" className="fill-[color-mix(in_oklab,var(--panel),var(--on-panel)_25%)] stroke-on-panel" strokeWidth="2.5" />
          <circle cx="42" cy="22" r="6" className="fill-brand" />
          <rect x="49" y="4" width="9" height="12" rx="1" className="fill-on-panel/70" />
          <path d="M42 22 L42 140 L30 168" fill="none" className="stroke-on-panel" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" />
          <rect x="17" y="162" width="20" height="30" rx="2" transform="rotate(25 27 177)" className="fill-brand stroke-on-panel" strokeWidth="2" />
        </svg>

        {/* Controls */}
        <div className="absolute right-[5%] bottom-[6%] flex items-center gap-3">
          <span className="flex flex-col items-end gap-1" aria-hidden="true">
            <span className="kicker text-[9px] text-panel-muted">33 · 45</span>
            <span className={`size-2 rounded-full ${playing ? "animate-pulse bg-brand shadow-[0_0_8px_var(--brand)]" : "bg-panel-muted"}`} />
          </span>
          <button
            type="button"
            onClick={toggle}
            disabled={!hasStream}
            aria-pressed={armDown}
            className="kicker rounded-(--r-btn) border-(length:--bw) border-on-panel bg-brand px-3 py-2 text-[10px] text-brand-contrast transition hover:-translate-y-px disabled:opacity-50 sm:text-xs"
          >
            <span aria-hidden="true">{armDown ? "■ " : "▶ "}</span>
            {armDown ? t.player.stop : t.player.start}
            <span className="sr-only"> {t.player.streamSuffix}</span>
          </button>
        </div>
      </div>
    </div>
  );
}
