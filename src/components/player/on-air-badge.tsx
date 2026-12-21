"use client";

import Link from "next/link";
import { fmt } from "@/i18n/dictionary";
import { useT } from "@/i18n/client";
import { useNowPlaying } from "./now-playing-context";

/** "ON AIR: <DJ>" tag (cyan) vs an outlined "AUTODJ" tag. `onPanel` = used on a dark ink bar. */
export function OnAirBadge({ compact = false, onPanel = false }: { compact?: boolean; onPanel?: boolean }) {
  const t = useT();
  const { data, loading } = useNowPlaying();
  const base = "kicker inline-flex items-center gap-2 rounded-(--r-btn) border-(length:--bw) px-2.5 py-1 leading-none";
  if (loading && !data) return <span className={`inline-block h-7 w-24 animate-pulse ${onPanel ? "bg-panel-border" : "bg-surface-2"}`} aria-hidden="true" />;
  if (!data?.dj.live) {
    return (
      <span className={`${base} ${onPanel ? "border-panel-muted text-panel-muted" : "border-line-soft text-muted"}`}>
        <span className="size-1.5 rounded-full bg-current" aria-hidden="true" />
        {t.nowPlaying.autoDj}
      </span>
    );
  }
  const name = data.djProfile?.name ?? data.dj.name;
  const photo = data.djProfile?.photo ?? data.dj.photo;
  const inner = (
    <>
      {photo && !compact ? (
        // eslint-disable-next-line @next/next/no-img-element -- may be an upstream URL
        <img src={photo} alt={fmt(t.nowPlaying.djPhoto, { name })} width={20} height={20} className="-my-0.5 size-5 rounded-full border border-brand-contrast object-cover" />
      ) : (
        <span className="relative flex size-2" aria-hidden="true">
          <span className="absolute inline-flex size-full animate-ping rounded-full bg-brand-contrast opacity-60" />
          <span className="relative inline-flex size-2 rounded-full bg-brand-contrast" />
        </span>
      )}
      <span>
        {t.nowPlaying.onAir}: <span className="font-bold">{name}</span>
      </span>
    </>
  );
  const cls = `${base} border-brand bg-brand text-brand-contrast`;
  return data.djProfile ? (
    <Link href={`/djs#${data.djProfile.slug}`} className={cls}>
      {inner}
    </Link>
  ) : (
    <span className={cls}>{inner}</span>
  );
}
