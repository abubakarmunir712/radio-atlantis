import type { Metadata } from "next";
import Link from "next/link";
import { fmt, t } from "@/i18n/dictionary";
import { currentShow, nowInZone } from "@/lib/schedule";
import { listShows } from "@/lib/queries/shows";
import { getSettings } from "@/lib/settings";

export const metadata: Metadata = {
  title: t.schedule.title,
  description: t.schedule.description,
  alternates: { canonical: "/schedule" },
};

export default function SchedulePage() {
  const { timezone } = getSettings();
  const shows = listShows();
  const now = nowInZone(timezone);
  const live = currentShow(shows, now);

  return (
    <div className="container-page py-10">
      <h1 className="text-4xl font-bold">{t.schedule.title}</h1>
      <p className="mt-2 text-muted">{fmt(t.schedule.timezoneNote, { tz: timezone })}</p>

      {shows.length === 0 ? (
        <p className="card mt-8 p-10 text-center text-muted">{t.schedule.empty}</p>
      ) : (
        <div className="mt-8 grid gap-4 md:grid-cols-2 lg:grid-cols-7 lg:gap-2">
          {t.schedule.days.map((day, i) => {
            const list = shows.filter((s) => s.day === i);
            const isToday = i === now.day;
            return (
              <section key={day} aria-labelledby={`day-${i}`} className={`card p-3 ${isToday ? "border-brand/60" : ""}`}>
                <h2 id={`day-${i}`} className="mb-3 flex items-center justify-between text-sm font-bold">
                  <span>
                    <span className="lg:hidden">{day}</span>
                    <span className="hidden lg:inline">{t.schedule.daysShort[i]}</span>
                  </span>
                  {isToday && <span className="rounded-full bg-brand px-2 py-0.5 text-[10px] text-brand-contrast uppercase">{t.schedule.today}</span>}
                </h2>
                {list.length === 0 ? (
                  <p className="text-xs text-muted">{t.schedule.dayEmpty}</p>
                ) : (
                  <ol className="space-y-2">
                    {list.map((s) => {
                      const onAir = live?.id === s.id;
                      return (
                        <li key={s.id} className={`rounded-lg p-2.5 ${onAir ? "bg-brand text-brand-contrast" : "bg-surface-2"}`} aria-current={onAir ? "true" : undefined}>
                          <p className={`font-mono text-xs tabular-nums ${onAir ? "" : "text-muted"}`}>
                            <time>{s.startTime}</time>–<time>{s.endTime}</time>
                            {onAir && <span className="ml-2 font-sans font-bold uppercase">· {t.schedule.onNow}</span>}
                          </p>
                          <p className="mt-0.5 text-sm leading-snug font-semibold">{s.name}</p>
                          {s.dj && (
                            <Link href={`/djs#${s.dj.slug}`} className={`text-xs hover:underline ${onAir ? "" : "text-muted"}`}>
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
