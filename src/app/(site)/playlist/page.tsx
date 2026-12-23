import type { Metadata } from "next";
import Link from "next/link";
import { fmt, formatDate } from "@/i18n/dictionary";
import { getLocale, getT } from "@/i18n/server";
import { playsPage } from "@/lib/plays";
import { addDays, dateInZone, startOfDayInZone } from "@/lib/schedule";
import { getSettings } from "@/lib/settings";
import { isHiddenTrack } from "@/lib/settings-shared";
import { Icon } from "@/components/icons";
import { LocalTime } from "@/components/local-time";
import { PageTitle } from "@/components/site/page-title";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getT();
  return { title: t.playlist.title, alternates: { canonical: "/playlist" } };
}

const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

export default async function PlaylistPage({ searchParams }: PageProps<"/playlist">) {
  const t = await getT();
  const p = t.playlist;
  const locale = await getLocale();
  const settings = getSettings();
  const { timezone } = settings;
  const today = dateInZone(timezone);
  const raw = (await searchParams).date;
  const asked = typeof raw === "string" && DATE_RE.test(raw) && !Number.isNaN(Date.parse(raw)) ? raw : today;
  const date = asked > today ? today : asked;

  const from = startOfDayInZone(date, timezone);
  const to = startOfDayInZone(addDays(date, 1), timezone);
  const items = playsPage({ from, to, perPage: 2000 }).items.filter((play) => !isHiddenTrack(play, settings));
  const total = items.length;
  const dayLabel = formatDate(from, locale, { weekday: "long", day: "numeric", month: "long", year: "numeric" }, timezone);

  const pill = "inline-flex items-center gap-1.5 rounded-full bg-card px-4 py-2 text-sm font-semibold shadow-(--shadow-sm) hover:bg-fg hover:text-bg";
  return (
    <div className="container-page py-10">
      <PageTitle title={p.title}>
        <p>{fmt(p.intro, { date: dayLabel })}</p>
      </PageTitle>

      <nav className="mb-8 flex flex-wrap items-center gap-2" aria-label={p.title}>
        <Link href={`/playlist?date=${addDays(date, -1)}`} className={pill} rel="nofollow">
          <Icon name="chevronLeft" className="size-4" />
          {p.previousDay}
        </Link>
        {date < today && (
          <>
            <Link href={`/playlist?date=${addDays(date, 1)}`} className={pill} rel="nofollow">
              {p.nextDay}
              <Icon name="chevronRight" className="size-4" />
            </Link>
            <Link href="/playlist" className={pill}>
              {p.today}
            </Link>
          </>
        )}
        <span className="ml-auto text-sm text-muted">{fmt(p.tracks, { n: total })}</span>
      </nav>

      {items.length === 0 ? (
        <p className="rounded-[28px] bg-card p-10 text-center text-muted shadow-(--shadow-sm)">{p.empty}</p>
      ) : (
        <ol className="space-y-2">
          {items.map((play) => (
            <li key={play.id} className="flex items-center gap-4 rounded-[28px] bg-card px-4 py-3 shadow-(--shadow-sm) sm:px-5">
              <LocalTime
                iso={play.playedAt.toISOString()}
                fallback={formatDate(play.playedAt, locale, { hour: "2-digit", minute: "2-digit", hourCycle: "h23" }, timezone)}
                className="w-14 shrink-0 rounded-full bg-surface-2 py-1 text-center text-xs font-bold tabular-nums"
              />
              <span className="min-w-0 flex-1">
                <span className="block truncate font-heading font-bold">{play.title}</span>
                {(play.artist || play.album) && (
                  <span className="block truncate text-xs text-muted">{[play.artist, play.album].filter(Boolean).join(" · ")}</span>
                )}
              </span>
            </li>
          ))}
        </ol>
      )}
    </div>
  );
}
