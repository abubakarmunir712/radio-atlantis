"use client";

import { Icon } from "@/components/icons";
import { t } from "@/i18n/dictionary";
import { AlbumArt } from "./album-art";
import { artOf, useNowPlaying } from "./now-playing-context";
import { PlayButton } from "./play-button";
import { usePlayer } from "./player-context";

export function PlayerBar({ stationName }: { stationName: string }) {
  const { data } = useNowPlaying();
  const { status, volume, muted, setVolume, toggleMute } = usePlayer();
  const title = data?.track?.title || stationName;
  const artist = data?.track?.artist || (data?.dj.live ? data.dj.name : t.nowPlaying.unknown);

  return (
    <section
      aria-label={t.player.label}
      className="fixed inset-x-0 bottom-0 z-50 h-[var(--player-h)] border-t border-border bg-bg/90 backdrop-blur-md supports-[backdrop-filter]:bg-bg/75"
    >
      <div className="container-page flex h-full items-center gap-3">
        <PlayButton />
        <AlbumArt src={artOf(data)} alt="" size={44} className="hidden rounded-md sm:block" />
        <div className="min-w-0 flex-1" aria-live="polite" aria-atomic="true">
          <p className="truncate text-sm font-semibold">{title}</p>
          <p className="flex items-center gap-2 truncate text-xs text-muted">
            {status === "playing" && (
              <span className="eq text-brand" aria-hidden="true">
                <span />
                <span />
                <span />
              </span>
            )}
            {status === "error" ? <span className="text-red-400">{t.player.error}</span> : <span className="truncate">{artist}</span>}
          </p>
        </div>
        <span className="hidden items-center gap-1.5 rounded-full border border-brand/50 px-2 py-0.5 text-[11px] font-bold tracking-wider text-brand uppercase sm:inline-flex">
          <span className="size-1.5 rounded-full bg-brand" aria-hidden="true" />
          {t.player.live}
        </span>
        <div className="flex items-center gap-2">
          <button type="button" onClick={toggleMute} className="grid size-10 place-items-center rounded-full text-muted hover:bg-surface-2 hover:text-fg" aria-label={muted ? t.player.unmute : t.player.mute} aria-pressed={muted}>
            <Icon name={muted || volume === 0 ? "mute" : "volume"} />
          </button>
          <input
            type="range"
            min={0}
            max={1}
            step={0.01}
            value={muted ? 0 : volume}
            onChange={(e) => setVolume(Number(e.target.value))}
            aria-label={t.player.volume}
            className="hidden w-24 accent-[var(--brand)] md:block"
          />
        </div>
      </div>
    </section>
  );
}
