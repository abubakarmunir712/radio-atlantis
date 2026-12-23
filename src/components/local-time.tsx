"use client";

import { useSyncExternalStore } from "react";
import { formatDate } from "@/i18n/dictionary";
import { useLocale } from "@/i18n/client";

const noop = () => () => {};

/**
 * A clock time in the visitor's own time zone. The server can't know that
 * zone, so it renders `fallback` (station time) and the browser swaps in the
 * local time after hydration.
 */
export function LocalTime({ iso, fallback, className }: { iso: string; fallback: string; className?: string }) {
  const locale = useLocale();
  const hydrated = useSyncExternalStore(noop, () => true, () => false);
  return (
    <time dateTime={iso} className={className}>
      {hydrated ? formatDate(new Date(iso), locale, { hour: "2-digit", minute: "2-digit", hourCycle: "h23" }) : fallback}
    </time>
  );
}
