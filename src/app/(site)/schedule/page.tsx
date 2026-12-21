import type { Metadata } from "next";
import Link from "next/link";
import { fmt } from "@/i18n/dictionary";
import { getT } from "@/i18n/server";
import { currentShow, nowInZone } from "@/lib/schedule";
import { listShows } from "@/lib/queries/shows";
import { getSettings } from "@/lib/settings";
import { PageTitle } from "@/components/site/page-title";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getT();
  return {
    title: t.schedule.title,
    description: t.schedule.description,
    alternates: { canonical: "/schedule" },
  };
}

export default async function SchedulePage() {
  const t = await getT();
  const { timezone } = getSettings();
  const shows = listShows();
  const now = nowInZone(timezone);
  const live = currentShow(shows, now);

  return (
    <div className="container-page py-10">
      <PageTitle title={t.schedule.title}>
        <p>{fmt(t.schedule.timezoneNote, { tz: timezone })}</p>
      </PageTitle>

      {shows.length === 0 ? (
        <p className="border-(length:--bw) border-dashed border-line-soft p-10 text-center text-muted">{t.schedule.empty}</p>
      ) : (
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-7 lg:gap-0 lg:overflow-hidden lg:rounded-xl lg:border-(length:--bw) lg:border-line">
          {t.schedule.days.map((day, i) => {
            const list = shows.filter((s) => s.day === i);
            const isToday = i === now.day;
            return (
              <section key={day} aria-labelledby={`day-${i}`} className="overflow-hidden rounded-xl border-(length:--bw) border-line bg-card lg:rounded-none lg:border-0 lg:border-r-(length:--bw) lg:last:border-r-0">
                <h2 id={`day-${i}`} className={`kicker flex items-center justify-between px-3 py-2.5 ${isToday ? "bg-brand text-brand-contrast" : "bg-panel text-on-panel"}`}>
                  <span>
                    <span className="lg:hidden">{day}</span>
                    <span className="hidden lg:inline">{t.schedule.daysShort[i]}</span>
                  </span>
                  {isToday && <span className="border border-current px-1.5 text-[10px]">{t.schedule.today}</span>}
                </h2>
                {list.length === 0 ? (
                  <p className="kicker p-3 text-muted">{t.schedule.dayEmpty}</p>
                ) : (
                  <ol className="divide-y divide-fg/25">
                    {list.map((s) => {
                      const onAir = live?.id === s.id;
                      return (
                        <li key={s.id} className={`p-3 ${onAir ? "bg-brand text-brand-contrast" : ""}`} aria-current={onAir ? "true" : undefined}>
                          <p className={`kicker tabular-nums ${onAir ? "" : "text-muted"}`}>
                            <time>{s.startTime}</time>–<time>{s.endTime}</time>
                            {onAir && <span className="ml-2 font-bold">● {t.schedule.onNow}</span>}
                          </p>
                          <p className="display mt-1 text-xl">{s.name}</p>
                          {s.dj && (
                            <Link href={`/djs#${s.dj.slug}`} className={`kicker hover:underline ${onAir ? "" : "text-brand-ink"}`}>
                              {fmt(t.schedule.hostedBy, { name: s.dj.name })}
                            </Link>
                          )}
                          {s.description && <p className={`mt-1 text-xs ${onAir ? "" : "text-muted"}`}>{s.description}</p>}
                        </li>
                      );
                    })}
                  </ol>
                )}
              </section>
            );
          })}
        </div>
      )}
    </div>
  );
}
