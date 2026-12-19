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
    <section aria-label={t.player.label} className="fixed inset-x-0 bottom-0 z-50 h-[var(--player-h)] border-t-(length:--bw-accent) border-brand bg-panel text-on-panel">
      <div className="container-page flex h-full items-center gap-3">
        <PlayButton onPanel />
        <AlbumArt src={artOf(data)} alt="" size={44} className="border-(length:--bw) border-on-panel" />
        <div className="min-w-0 flex-1" aria-live="polite" aria-atomic="true">
          <p className="truncate font-condensed text-sm font-semibold tracking-wide uppercase">{title}</p>
          <p className="flex items-center gap-2 truncate text-xs text-panel-muted">
            {status === "playing" && (
              <span className="eq text-brand-on-panel" aria-hidden="true">
                <span />
                <span />
                <span />
              </span>
            )}
            {status === "error" ? <span className="text-red-300">{t.player.error}</span> : <span className="truncate">{artist}</span>}
          </p>
        </div>
        <span className="kicker hidden items-center gap-1.5 rounded-(--r-btn) bg-brand px-2.5 py-1 text-brand-contrast sm:inline-flex">
          <span className="size-1.5 rounded-full bg-current" aria-hidden="true" />
          {t.player.live}
        </span>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={toggleMute}
            className="grid size-10 place-items-center text-panel-muted hover:text-brand-on-panel"
            aria-label={muted ? t.player.unmute : t.player.mute}
            aria-pressed={muted}
          >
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
