"use client";

import { Icon } from "@/components/icons";
import { fmt } from "@/i18n/dictionary";
import { useT } from "@/i18n/client";
import { usePlayer } from "./player-context";

export function PlayButton({ size = "md", className = "", onPanel = false }: { size?: "md" | "lg"; className?: string; onPanel?: boolean }) {
  const t = useT();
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
  const dim = size === "lg" ? "size-20" : "size-12";
  const icon = size === "lg" ? "size-8" : "size-5";
  const ring = onPanel ? "border-on-panel" : "border-line shadow-(--shadow-sm) hover:shadow-(--shadow-sm-hover)";

  return (
    <button
      type="button"
      onClick={toggle}
      disabled={!hasStream}
      aria-label={label}
      title={label}
      aria-pressed={active}
      className={`relative grid ${dim} shrink-0 place-items-center rounded-full border-(length:--bw) bg-brand text-brand-contrast transition hover:-translate-y-px disabled:opacity-50 ${ring} ${className}`}
    >
      {busy ? (
        <Icon name="spinner" className={`${icon} animate-spin`} />
      ) : (
        <Icon name={active ? "pause" : "play"} className={`${icon} ${active ? "" : "translate-x-px"}`} />
      )}
    </button>
  );
}
