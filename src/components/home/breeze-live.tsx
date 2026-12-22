"use client";

import Link from "next/link";
import { Fragment, useState } from "react";
import { Icon } from "@/components/icons";
import { fmt } from "@/i18n/dictionary";
import { useT } from "@/i18n/client";
import type { NowPlayingPayload } from "@/lib/now-playing";
import { AlbumArt } from "@/components/player/album-art";
import { artOf, useNowPlaying } from "@/components/player/now-playing-context";
import { PlayButton } from "@/components/player/play-button";
import { usePlayer } from "@/components/player/player-context";

/** Circular rotating text around the play button. */
function SpinBadge({ text }: { text: string }) {
  const { status } = usePlayer();
  return (
    <div className="relative grid size-32 place-items-center rounded-full bg-fg text-bg shadow-(--shadow-lg) sm:size-36">
      <svg viewBox="0 0 200 200" className={`bz-spin absolute inset-0 size-full ${status === "playing" ? "is-playing" : ""}`} aria-hidden="true">
        <defs>
          <path id="bz-circle" d="M100,100 m-74,0 a74,74 0 1,1 148,0 a74,74 0 1,1 -148,0" />
        </defs>
        <text className="fill-current font-heading text-[14px] font-bold uppercase">
          {/* Stretched to exactly one lap of the circle (2π × 74 ≈ 465). */}
          <textPath href="#bz-circle" textLength="462" lengthAdjust="spacing">
            {text}
          </textPath>
        </text>
      </svg>
      <PlayButton />
    </div>
  );
}

function Chip({ className = "", children }: { className?: string; children: React.ReactNode }) {
  return <span className={`bz-chip absolute z-10 inline-flex items-center gap-2 rounded-full bg-card px-4 py-2 text-sm font-semibold whitespace-nowrap shadow-(--shadow-sm) ${className}`}>{children}</span>;
}

/** Big round cover with a soft half-circle behind it, floating chips and the spinning play badge. */
export function BreezeStage({ initial, badge }: { initial?: NowPlayingPayload | null; badge: string }) {
  const t = useT();
  const { data } = useNowPlaying(initial);
  const track = data?.track;
  return (
    <div className="relative mx-auto aspect-square w-full max-w-[26rem]">
      <div className="absolute inset-x-[2%] bottom-0 h-1/2 rounded-b-full bg-brand" aria-hidden="true" />
      <div className="absolute inset-[6%] rounded-full border-[10px] border-card bg-card shadow-(--shadow-lg)">
        <div className="size-full overflow-hidden rounded-full">
          <AlbumArt src={artOf(data)} alt={track ? fmt(t.nowPlaying.albumArt, { title: track.text }) : ""} size={380} fill priority />
        </div>
      </div>

      {track?.artist && (
        <Chip className="top-[8%] -left-[4%] max-w-[60%] sm:-left-[12%]">
          <span className="size-2 shrink-0 rounded-full bg-brand" aria-hidden="true" />
          <span className="truncate">{track.artist}</span>
        </Chip>
      )}
      {data?.bitrate ? <Chip className="top-[42%] -right-[4%] sm:-right-[10%]">{fmt(t.nowPlaying.bitrate, { n: data.bitrate })}</Chip> : null}
      <Chip className="bottom-[16%] -left-[2%] sm:-left-[8%]">
        {data?.dj.live ? (
          <>
            <span className="size-2 animate-pulse rounded-full bg-accent" aria-hidden="true" />
            {t.nowPlaying.onAir}: {data.djProfile?.name ?? data.dj.name}
          </>
        ) : (
          <>
            <span className="size-2 rounded-full bg-fg/40" aria-hidden="true" />
            {t.nowPlaying.autoDj}
          </>
        )}
      </Chip>

      <div className="absolute -right-[2%] -bottom-[6%] z-20 sm:-right-[8%]">
        <SpinBadge text={badge} />
      </div>
    </div>
  );
}

/** Live listener count with avatar-style dots. */
export function BreezeListeners({ initial }: { initial?: NowPlayingPayload | null }) {
  const t = useT();
  const { data } = useNowPlaying(initial);
  return (
    <div className="flex items-center gap-3">
      <span className="flex -space-x-2" aria-hidden="true">
        {["bg-brand", "bg-accent", "bg-fg"].map((c) => (
          <span key={c} className={`size-8 rounded-full border-2 border-bg ${c}`} />
        ))}
      </span>
      <p className="text-sm">
        <span className="font-heading text-2xl font-extrabold">{data?.ok ? data.listeners : "–"}</span> <span className="text-muted">{t.breeze.listening}</span>
      </p>
    </div>
  );
}

/** Dark slanted ribbon scrolling the recently played titles and/or the admin's own lines. */
export function BreezeRibbon({ initial, mode = "tracks", custom = [] }: { initial?: NowPlayingPayload | null; mode?: "tracks" | "custom" | "both"; custom?: string[] }) {
  const t = useT();
  const { data } = useNowPlaying(initial);
  const titles = mode === "custom" && custom.length ? [] : (data?.history ?? []).slice(0, 8).map((h) => h.title);
  const lines = mode === "tracks" ? [] : custom;
  const items = [...lines, ...titles].length ? [...lines, ...titles] : [t.nowPlaying.unknown];
  const row = (
    <span className="flex shrink-0 items-center gap-8 pr-8">
      {items.map((it, i) => (
        <Fragment key={i}>
          <span className="whitespace-nowrap">{it}</span>
          <span className="text-brand">✦</span>
        </Fragment>
      ))}
    </span>
  );
  return (
    // Outer wrapper clips the tilted, edge-to-edge band so it never widens the page.
    <div className="overflow-x-clip py-16 sm:py-20" aria-hidden="true">
      <div className="relative -mx-4 -rotate-2 overflow-hidden bg-fg py-4 text-bg">
        <div className="marquee flex w-max font-heading text-xl font-bold sm:text-2xl">
          {row}
          {row}
          {row}
          {row}
        </div>
      </div>
    </div>
  );
}

/** Track history as a rounded accordion; the current track is the open dark row. */
export function BreezeHistory({ initial }: { initial?: NowPlayingPayload | null }) {
  const t = useT();
  const { data } = useNowPlaying(initial);
  const [open, setOpen] = useState(0);
  const items = data?.history ?? [];
  if (!items.length) return <p className="text-muted">{t.nowPlaying.historyEmpty}</p>;
  return (
    <ol className="space-y-3">
      {items.slice(0, 8).map((tr, i) => {
        const isOpen = open === i;
        return (
          <li key={`${i}-${tr.text}`} className={`overflow-hidden rounded-[28px] transition-colors ${isOpen ? "bg-fg text-bg shadow-(--shadow-lg)" : "bg-card shadow-(--shadow-sm)"}`}>
            <button type="button" onClick={() => setOpen(isOpen ? -1 : i)} aria-expanded={isOpen} className="flex w-full items-center gap-4 px-4 py-3 text-left sm:px-5">
              <span className={`grid size-9 shrink-0 place-items-center rounded-full text-xs font-bold ${isOpen ? "bg-brand text-brand-contrast" : "bg-surface-2"}`}>{String(i + 1).padStart(2, "0")}</span>
              <span className="min-w-0 flex-1">
                <span className="block truncate font-heading text-base font-bold sm:text-lg">{tr.title}</span>
                {!isOpen && tr.artist && <span className="block truncate text-xs text-muted">{tr.artist}</span>}
              </span>
              <span className={`grid size-9 shrink-0 place-items-center rounded-full ${isOpen ? "bg-brand text-brand-contrast" : "bg-surface-2"}`} aria-hidden="true">
                <Icon name={isOpen ? "chevronUp" : "chevronDown"} className="size-4" />
              </span>
            </button>
            {isOpen && (
              <div className="flex items-center gap-4 px-4 pb-4 sm:px-5">
                <AlbumArt src={tr.art ? `${tr.art}?w=96` : null} alt="" size={64} className="rounded-2xl" />
                <div className="min-w-0">
                  {tr.artist && <p className="truncate text-sm opacity-80">{tr.artist}</p>}
                  {i === 0 && (
                    <p className="mt-2 inline-flex items-center gap-2 rounded-full bg-brand px-3 py-1 text-xs font-bold text-brand-contrast">
                      <span className="size-1.5 animate-pulse rounded-full bg-current" aria-hidden="true" />
                      {t.breeze.nowPlaying}
                    </p>
                  )}
                </div>
              </div>
            )}
          </li>
        );
      })}
    </ol>
  );
}

/** The next tracks in RadioDJ's queue as numbered white bars; hidden without RadioDJ. */
export function BreezeUpNext({ initial }: { initial?: NowPlayingPayload | null }) {
  const t = useT();
  const { data } = useNowPlaying(initial);
  const items = (data?.upNext ?? []).slice(0, 3);
  if (!items.length) return null;
  return (
    <div className="mb-8">
      <p className="mb-3 inline-flex items-center gap-2 text-sm font-semibold">
        <span className="size-2 animate-pulse rounded-full bg-accent" aria-hidden="true" />
        {t.breeze.comingUp}
      </p>
      <ol className="space-y-3">
        {items.map((tr, i) => (
          <li key={`${i}-${tr.text}`} className="flex items-center gap-4 rounded-[28px] bg-card px-4 py-3 shadow-(--shadow-sm) sm:px-5">
            <span className="grid size-9 shrink-0 place-items-center rounded-full bg-brand text-sm font-bold text-brand-contrast">{i + 1}</span>
            <span className="min-w-0 flex-1">
              <span className="block truncate font-heading text-base font-bold sm:text-lg">{tr.title}</span>
              {tr.artist && <span className="block truncate text-xs text-muted">{tr.artist}</span>}
            </span>
          </li>
        ))}
      </ol>
    </div>
  );
}

/** Song on air, sized to fit inside the round badge of the "what's on now" block. */
export function BreezeOnAirTrack({ initial, fallback }: { initial?: NowPlayingPayload | null; fallback: string }) {
  const { data } = useNowPlaying(initial);
  const track = data?.track;
  if (!track) return <span className="display text-center text-4xl leading-none">{fallback}</span>;
  return (
    <span className="block min-w-0 px-7 text-center">
      <span className="line-clamp-3 font-heading text-xl leading-tight font-extrabold break-words sm:text-2xl">{track.title}</span>
      {track.artist && <span className="mt-2 line-clamp-2 text-sm leading-snug font-semibold opacity-75 break-words">{track.artist}</span>}
    </span>
  );
}

/** Link under the history to the full playlist page. */
export function BreezePlaylistLink() {
  const t = useT();
  return (
    <Link href="/playlist" className="mt-4 inline-flex items-center gap-2 rounded-full bg-card px-4 py-2 text-sm font-semibold shadow-(--shadow-sm) hover:bg-fg hover:text-bg">
      {t.breeze.fullPlaylist} →
    </Link>
  );
}

/** Songs newly added to the RadioDJ library; hidden without RadioDJ. */
export function BreezeAdded({ initial }: { initial?: NowPlayingPayload | null }) {
  const t = useT();
  const { data } = useNowPlaying(initial);
  const items = (data?.added ?? []).slice(0, 8);
  if (!items.length) return null;
  const b = t.breeze;
  return (
    <section className="container-page mt-20" aria-labelledby="added-heading">
      <p className="inline-flex items-center gap-2 text-sm font-semibold">
        <span className="size-2 rounded-full bg-brand" aria-hidden="true" />
        {b.addedKicker}
      </p>
      <h2 id="added-heading" className="display mt-3 text-4xl sm:text-5xl">
        {b.addedTitle} <span className="bz-mark">{b.addedTitle2}</span>
      </h2>
      <p className="mt-3 max-w-md text-muted">{b.addedIntro}</p>
      <ul className="mt-8 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {items.map((tr, i) => (
          <li key={`${i}-${tr.text}`} className="flex min-w-0 items-center gap-3 rounded-[28px] bg-card px-4 py-3 shadow-(--shadow-sm)">
            <span className="grid size-9 shrink-0 place-items-center rounded-full bg-surface-2" aria-hidden="true">
              <Icon name="headphones" className="size-4" />
            </span>
            <span className="min-w-0">
              <span className="block truncate font-heading font-bold">{tr.title}</span>
              {tr.artist && <span className="block truncate text-xs text-muted">{tr.artist}</span>}
            </span>
          </li>
        ))}
      </ul>
    </section>
  );
}

/** "Listen live" pill that toggles the stream. */
export function BreezeListen() {
  const t = useT();
  const { status, toggle, hasStream } = usePlayer();
  const on = status === "playing" || status === "loading" || status === "retrying";
  return (
    <button type="button" onClick={toggle} disabled={!hasStream} aria-pressed={on} className="inline-flex items-center gap-3 rounded-full bg-fg py-2 pr-6 pl-2 font-heading text-base font-bold text-bg shadow-(--shadow-lg) transition hover:-translate-y-0.5 disabled:opacity-50">
      <span className="grid size-10 place-items-center rounded-full bg-brand text-brand-contrast" aria-hidden="true">
        <Icon name={on ? "pause" : "play"} className="size-4" />
      </span>
      {on ? t.breeze.pause : t.player.listenLive}
    </button>
  );
}
