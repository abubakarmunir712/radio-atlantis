"use client";

import Link from "next/link";
import { fmt, t } from "@/i18n/dictionary";
import { useNowPlaying } from "./now-playing-context";

export function OnAirBadge({ compact = false }: { compact?: boolean }) {
  const { data, loading } = useNowPlaying();
  if (loading && !data) return <span className="inline-block h-8 w-24 animate-pulse rounded-full bg-surface-2" aria-hidden="true" />;
  if (!data?.dj.live) {
    return (
      <span className="inline-flex items-center gap-2 rounded-full bg-surface-2 px-3 py-1 text-xs font-semibold text-muted">
        <span className="size-2 rounded-full bg-muted" aria-hidden="true" />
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
        <img src={photo} alt={fmt(t.nowPlaying.djPhoto, { name })} width={24} height={24} className="size-6 rounded-full object-cover" />
      ) : (
        <span className="relative flex size-2" aria-hidden="true">
          <span className="absolute inline-flex size-full animate-ping rounded-full bg-brand-contrast opacity-75" />
          <span className="relative inline-flex size-2 rounded-full bg-brand-contrast" />
        </span>
      )}
      <span>
        {t.nowPlaying.onAir}: <span className="font-bold">{name}</span>
      </span>
    </>
  );
  const cls = "inline-flex items-center gap-2 rounded-full bg-brand py-1 pr-3 pl-1.5 text-xs font-semibold text-brand-contrast";
  return data.djProfile ? (
    <Link href={`/djs#${data.djProfile.slug}`} className={cls}>
      {inner}
    </Link>
  ) : (
    <span className={cls}>{inner}</span>
  );
}
