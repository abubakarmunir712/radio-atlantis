import Image from "next/image";
import Link from "next/link";
import { fmt, formatDate, t } from "@/i18n/dictionary";
import { HudStatus, LocalClock, SignalCore, Telemetry, TerminalLog, TrackReadout, TransmitButton } from "./future-live";
import type { HomeData } from "./types";

const f = t.future;

/** Future: sci-fi HUD home — grid space, signal core, telemetry and terminal log. */
export function FutureHome({ s, np, onNow, upNext, posts }: HomeData) {
  return (
    <>
      <section className="fx-hero relative overflow-hidden" aria-labelledby="hero-title">
        <div className="fx-floor" aria-hidden="true" />
        <div className="container-page relative pt-8 pb-16 sm:pt-12">
          {/* HUD status bar */}
          <div className="fx-mono flex flex-wrap items-center gap-x-6 gap-y-1 border-y border-line py-2 text-[11px] text-muted">
            <span className="text-brand">◢ {s.stationName.toUpperCase().replace(/\s+/g, "//")}</span>
            <HudStatus initial={np} />
            <span className="hidden sm:inline">▸ {s.tagline.toUpperCase()}</span>
            <span className="ml-auto">
              {f.localTime} <LocalClock timeZone={s.timezone} />
            </span>
          </div>

          <div className="mt-10 grid grid-cols-1 items-center gap-12 lg:grid-cols-[minmax(0,1.05fr)_minmax(0,1fr)]">
            <div className="fx-brackets relative p-6 sm:p-8">
              <p className="kicker text-brand-ink">[ {f.broadcast} ]</p>
              <h1 id="hero-title" data-text={s.heroTitle} className="fx-glitch hero-title display mt-4 text-[clamp(2.75rem,7.5vw,6.25rem)] break-words">
                {s.heroTitle}
              </h1>
              <p className="mt-6 max-w-lg text-base text-muted sm:text-lg">{s.heroText}</p>
              <div className="mt-8">
                <TransmitButton />
              </div>
            </div>
            <SignalCore initial={np} />
          </div>
        </div>
      </section>

      <div className="container-page -mt-6 space-y-4">
        <TrackReadout initial={np} />
        <Telemetry initial={np} />
      </div>

      <div className="container-page mt-12 grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1fr)_22rem]">
        <TerminalLog initial={np} />

        <section aria-labelledby="on-now" className="fx-panel fx-cut self-start p-6">
          <p className="fx-mono text-xs text-muted">{f.scheduleSys}</p>
          <h2 id="on-now" className="kicker mt-4 text-brand-ink">
            ◉ {t.home.onNow}
          </h2>
          {onNow ? (
            <>
              <p className="mt-1 font-heading text-2xl tracking-wide">{onNow.name}</p>
              <p className="fx-mono mt-1 text-xs text-muted">
                {onNow.startTime}–{onNow.endTime}
                {onNow.dj && ` // ${fmt(t.schedule.hostedBy, { name: onNow.dj.name })}`}
              </p>
            </>
          ) : (
            <p className="mt-1 text-sm text-muted">{t.home.nothingScheduled}</p>
          )}
          {upNext && (
            <div className="mt-5 border-t border-line pt-4">
              <h2 className="kicker text-muted">▸ {t.home.upNext}</h2>
              <p className="mt-1 font-heading text-xl tracking-wide">{upNext.name}</p>
              <p className="fx-mono mt-1 text-xs text-muted">
                {t.schedule.daysShort[upNext.day].toUpperCase()} {upNext.startTime}
              </p>
            </div>
          )}
          <Link href="/schedule" className="btn-primary mt-6 w-full">
            {t.home.fullSchedule} →
          </Link>
        </section>
      </div>

      {posts.length > 0 && (
        <section aria-labelledby="latest" className="container-page mt-16">
          <div className="mb-6 flex items-end justify-between gap-4 border-b border-line pb-3">
            <h2 id="latest" className="display text-3xl">
              {t.home.latestNews}
            </h2>
            <Link href="/blog" className="kicker text-brand-ink hover:underline">
              {t.home.allNews} →
            </Link>
          </div>
          <ul className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {posts.map((p, i) => (
              <li key={p.id} className="fx-panel fx-cut fx-holo group relative">
                <Link href={`/blog/${p.slug}`} className="block">
                  <div className="relative aspect-video overflow-hidden border-b border-line">
                    {p.cover && (
                      <Image src={p.cover.width > 800 ? p.cover.url : p.cover.thumbUrl} alt="" width={p.cover.width} height={p.cover.height} className="size-full object-cover opacity-90 transition group-hover:scale-105 group-hover:opacity-100" />
                    )}
                    <span className="fx-mono absolute top-2 left-2 bg-bg/80 px-1.5 text-[10px] text-brand">{`${f.feed.toUpperCase()}_${String(i + 1).padStart(2, "0")}`}</span>
                  </div>
                  <div className="p-5">
                    {p.publishedAt && <p className="fx-mono text-[11px] text-muted">{formatDate(p.publishedAt)}</p>}
                    <h3 className="mt-2 font-heading text-lg leading-snug tracking-wide group-hover:text-brand-ink">{p.title}</h3>
                    {p.excerpt && <p className="mt-2 line-clamp-2 text-sm text-muted">{p.excerpt}</p>}
                  </div>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}
    </>
  );
}
