"use client";

import { Icon } from "@/components/icons";
import { fmt, t } from "@/i18n/dictionary";
import { usePlayer } from "./player-context";

export function PlayButton({ size = "md", className = "" }: { size?: "md" | "lg"; className?: string }) {
  const { status, toggle, hasStream, attempt } = usePlayer();
  const active = status === "playing" || status === "loading" || status === "retrying";
  const busy = status === "loading" || status === "retrying";
  const label = !hasStream
    ? t.player.notConfigured
    : status === "retrying"
      ? fmt(t.player.retrying, { n: attempt })
      : busy
        ? t.player.loading
        : active
          ? t.player.pause
          : t.player.play;
  const dim = size === "lg" ? "size-16" : "size-12";
  const icon = size === "lg" ? "size-7" : "size-5";

  return (
    <button
      type="button"
      onClick={toggle}
      disabled={!hasStream}
      aria-label={label}
      title={label}
      aria-pressed={active}
      className={`relative grid ${dim} shrink-0 place-items-center rounded-full bg-brand text-brand-contrast shadow-lg shadow-brand/25 transition hover:scale-105 disabled:opacity-50 disabled:hover:scale-100 ${className}`}
    >
      {busy ? (
        <Icon name="spinner" className={`${icon} animate-spin`} />
      ) : (
        <Icon name={active ? "pause" : "play"} className={`${icon} ${active ? "" : "translate-x-px"}`} />
      )}
    </button>
  );
}
