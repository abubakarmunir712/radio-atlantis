"use client";

import { fmt } from "@/i18n/dictionary";
import { useT } from "@/i18n/client";
import { PlayButton } from "./play-button";
import { usePlayer } from "./player-context";

/** Big play control with a status line, for the hero. */
export function HeroListen() {
  const t = useT();
  const { status, attempt } = usePlayer();
  const line =
    status === "playing"
      ? t.player.live
      : status === "loading"
        ? t.player.loading
        : status === "retrying"
          ? fmt(t.player.retrying, { n: attempt })
          : status === "error"
            ? t.player.error
            : t.player.tapToPlay;
  return (
    <div className="flex items-center gap-4">
      <PlayButton size="lg" />
      <div>
        <p className="display text-3xl sm:text-4xl">{t.player.listenLive}</p>
        <p className={`kicker mt-1 flex items-center gap-2 ${status === "error" ? "text-danger" : "text-muted"}`} aria-live="polite">
          {status === "playing" && (
            <span className="eq text-brand-ink" aria-hidden="true">
              <span />
              <span />
              <span />
            </span>
          )}
          {line}
        </p>
      </div>
    </div>
  );
}
