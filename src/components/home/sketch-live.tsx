"use client";

import { fmt, t } from "@/i18n/dictionary";
import type { NowPlayingPayload } from "@/lib/now-playing";
import { AlbumArt } from "@/components/player/album-art";
import { artOf, useNowPlaying } from "@/components/player/now-playing-context";
import { PlayButton } from "@/components/player/play-button";
import { usePlayer } from "@/components/player/player-context";
import { ArrowDoodle, RoughCircle, StarDoodle, Tape } from "./sketch-doodles";

/** Play button inside a scribbled circle, with a handwritten "press me" note. */
export function SketchPlay() {
  const { status } = usePlayer();
  return (
    <div className="flex items-center gap-2">
      <div className="relative grid size-28 shrink-0 place-items-center">
        <RoughCircle className="absolute inset-0 size-full text-fg" />
        <PlayButton size="lg" />
      </div>
      <div className="relative -rotate-3 pt-6">
        <ArrowDoodle className="absolute -top-2 -left-4 h-10 w-20 text-fg" />
        <p className="sk-hand text-3xl leading-none">{status === "playing" ? t.player.live + "!" : t.sketch.pressMe}</p>
      </div>
    </div>
  );
}

/** The current cover as a taped polaroid, with an ON AIR stamp. */
export function SketchPolaroid({ initial }: { initial?: NowPlayingPayload | null }) {
  const { data } = useNowPlaying(initial);
  const { status } = usePlayer();
  const track = data?.track;
  return (
    <figure className="sk-polaroid relative mx-auto w-full max-w-sm rotate-2">
      <Tape className="-top-4 left-8 -rotate-6" />
      <Tape className="-top-4 right-8 rotate-6" />
      <div className="aspect-square overflow-hidden border-[3px] border-fg">
        <AlbumArt src={artOf(data)} alt={track ? fmt(t.nowPlaying.albumArt, { title: track.text }) : ""} size={360} fill priority />
      </div>
      <figcaption className="px-1 pt-3 pb-1">
        <span className="sk-hand block text-xl leading-none text-muted">{t.sketch.nowSpinning}:</span>
        <span className="display mt-1 block text-2xl leading-tight break-words">{track?.title ?? "…"}</span>
        {track?.artist && <span className="kicker mt-1 block text-muted">{track.artist}</span>}
      </figcaption>
      <span
        className={`sk-stamp absolute -top-6 -right-2 grid size-20 sm:-right-5 sm:size-24 rotate-12 place-items-center rounded-full text-center ${status === "playing" ? "animate-pulse" : ""}`}
        aria-hidden="true"
      >
        <span className="display text-lg leading-none">
          {data?.dj.live ? t.sketch.onAirStamp : t.nowPlaying.autoDj}
        </span>
      </span>
      <StarDoodle className="absolute -bottom-6 -left-8 size-14 -rotate-12 text-brand" />
    </figure>
  );
}

/** Sticky note with the live numbers. */
export function SketchNote({ initial }: { initial?: NowPlayingPayload | null }) {
  const { data } = useNowPlaying(initial);
  return (
    <div className="sk-note relative -rotate-2 p-6">
      <Tape className="-top-3 left-1/2 -translate-x-1/2 rotate-2" />
      <p className="display text-2xl">{t.sketch.stats}</p>
      <ul className="sk-hand mt-3 space-y-1 text-2xl leading-tight">
        <li>✎ {data?.ok ? fmt(t.nowPlaying.listeners, { n: data.listeners }) : t.nowPlaying.offline}</li>
        {data?.bitrate ? <li>✎ {fmt(t.nowPlaying.bitrate, { n: data.bitrate })}</li> : null}
        <li>✎ {data?.dj.live ? `${t.nowPlaying.onAir}: ${data.djProfile?.name ?? data.dj.name}` : t.nowPlaying.autoDjLong}</li>
      </ul>
    </div>
  );
}

/** Track history as a handwritten setlist on lined paper. */
export function SketchSetlist({ initial }: { initial?: NowPlayingPayload | null }) {
  const { data } = useNowPlaying(initial);
  const items = data?.history ?? [];
  return (
    <section aria-labelledby="setlist-heading" className="sk-paper relative min-w-0 p-6 pl-14 sm:pl-16">
      <h2 id="setlist-heading" className="display text-4xl">
        {t.sketch.setlist}
      </h2>
      <p className="sk-hand -mt-1 text-xl text-muted">{t.sketch.setlistNote}</p>
      {items.length === 0 ? (
        <p className="sk-hand mt-4 text-2xl">{t.nowPlaying.historyEmpty}</p>
      ) : (
        <ol className="scroll-brand mt-4 max-h-[34rem] overflow-y-auto pr-2">
          {items.map((tr, i) => (
            <li key={`${i}-${tr.text}`} className="flex min-h-12 items-center gap-3 py-1">
              <span className="sk-hand w-8 shrink-0 text-2xl text-muted">{i + 1}.</span>
              <AlbumArt src={tr.art ? `${tr.art}?w=96` : null} alt="" size={36} lazy className="sk-wobble shrink-0 border-2 border-fg" />
              <div className="min-w-0">
                <p className={`sk-hand truncate text-2xl leading-tight ${i === 0 ? "sk-highlight" : ""}`}>{tr.title}</p>
                {tr.artist && <p className="truncate text-xs text-muted">{tr.artist}</p>}
              </div>
            </li>
          ))}
        </ol>
      )}
    </section>
  );
}
