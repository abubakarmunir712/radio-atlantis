import Image from "next/image";
import Link from "next/link";
import { fmt, formatDate, t } from "@/i18n/dictionary";
import { SketchNote, SketchPlay, SketchPolaroid, SketchSetlist } from "./sketch-live";
import { Turntable } from "@/components/player/turntable";
import { ArrowDoodle, Squiggle, StarDoodle, Tape } from "./sketch-doodles";
import type { HomeData } from "./types";

const TILTS = ["-rotate-2", "rotate-1", "-rotate-1"];

/** Sketch: brutalist hand-drawn home — marker type, tape, highlighter, notebook paper. */
export function SketchHome({ s, np, onNow, upNext, posts }: HomeData) {
  return (
    <>
      <section className="container-page relative overflow-x-clip pt-10 sm:pt-14" aria-labelledby="hero-title">
        <p className="kicker flex flex-wrap items-center gap-x-3">
          <span>{s.stationName}</span>
          <span aria-hidden="true">✶</span>
          <span>{s.tagline}</span>
          <span aria-hidden="true">✶</span>
          <span className="sk-highlight px-1">{t.home.live247}</span>
        </p>

        <div className="mt-6 grid grid-cols-1 items-center gap-14 lg:grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)]">
          <div className="relative">
            <h1 id="hero-title" className="hero-title display -rotate-2 text-[clamp(3.75rem,11vw,9rem)] leading-[0.9] break-words">
              <span className="sk-highlight-lg">{s.heroTitle}</span>
            </h1>
            <StarDoodle className="absolute -top-8 right-4 size-16 rotate-12 text-fg sm:right-16" />
            <p className="sk-box mt-10 max-w-lg rotate-1 bg-card p-4 text-sm leading-relaxed sm:text-base">{s.heroText}</p>
            <div className="mt-8">
              <SketchPlay />
            </div>
          </div>

          <div className="relative px-4 pt-6 pb-8">
            <SketchPolaroid initial={np} />
          </div>
        </div>
      </section>

      {/* The deck: same working turntable as Poster, drawn in marker. */}
      <section className="container-page mt-16 grid grid-cols-1 items-center gap-10 md:grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)]" aria-label={t.sketch.deck}>
        <div className="relative mx-auto w-[calc(100%-8px)] max-w-xl -rotate-1 md:w-full">
          <Turntable initial={np} />
        </div>
        <div className="relative -rotate-2 md:pl-6">
          <ArrowDoodle className="mb-2 h-12 w-24 text-fg max-md:rotate-90 md:mb-0" />
          <p className="sk-hand text-4xl leading-tight">{t.sketch.dropNeedle}</p>
          <p className="mt-3 max-w-xs text-sm text-muted">{t.sketch.deckNote}</p>
        </div>
      </section>

      <div className="container-page mt-20 grid grid-cols-1 gap-12 lg:grid-cols-[minmax(0,1fr)_20rem]">
        <SketchSetlist initial={np} />

        <div className="space-y-12">
          <SketchNote initial={np} />

          <section aria-labelledby="on-now" className="sk-ticket relative rotate-1 p-6">
            <p className="kicker text-muted">{t.sketch.ticket}</p>
            <h2 id="on-now" className="display mt-2 text-xl">
              {t.home.onNow}
            </h2>
            {onNow ? (
              <>
                <p className="display text-3xl leading-tight">{onNow.name}</p>
                <p className="kicker mt-1">
                  {onNow.startTime}–{onNow.endTime}
                  {onNow.dj && ` · ${fmt(t.schedule.hostedBy, { name: onNow.dj.name })}`}
                </p>
              </>
            ) : (
              <p className="mt-1 text-sm">{t.home.nothingScheduled}</p>
            )}
            {upNext && (
              <div className="mt-5 border-t-[3px] border-dashed border-fg pt-4">
                <h2 className="display text-xl">{t.home.upNext}</h2>
                <p className="display text-2xl leading-tight">{upNext.name}</p>
                <p className="kicker mt-1">
                  {t.schedule.daysShort[upNext.day]} {upNext.startTime}
                </p>
              </div>
            )}
            <Link href="/schedule" className="btn-primary mt-5 w-full">
              {t.home.fullSchedule} →
            </Link>
          </section>
        </div>
      </div>

      {posts.length > 0 && (
        <section aria-labelledby="latest" className="container-page mt-24">
          <div className="mb-10 flex flex-wrap items-end justify-between gap-4">
            <div>
              <h2 id="latest" className="display text-5xl">
                {t.home.latestNews}
              </h2>
              <Squiggle className="mt-1 h-4 w-56 text-brand" />
              <p className="sk-hand text-xl text-muted">{t.sketch.newsNote}</p>
            </div>
            <Link href="/blog" className="btn-ghost">
              {t.home.allNews} →
            </Link>
          </div>
          <ul className="grid gap-10 sm:grid-cols-2 lg:grid-cols-3">
            {posts.map((p, i) => (
              <li key={p.id} className={`sk-polaroid relative ${TILTS[i % TILTS.length]} transition-transform hover:rotate-0`}>
                <Tape className="-top-4 left-1/2 -translate-x-1/2" />
                <Link href={`/blog/${p.slug}`} className="block">
                  <div className="aspect-[4/3] overflow-hidden border-[3px] border-fg bg-brand">
                    {p.cover && <Image src={p.cover.width > 800 ? p.cover.url : p.cover.thumbUrl} alt="" width={p.cover.width} height={p.cover.height} className="size-full object-cover" />}
                  </div>
                  {p.publishedAt && <p className="sk-hand mt-3 text-lg text-muted">{formatDate(p.publishedAt)}</p>}
                  <h3 className="display text-2xl leading-tight">{p.title}</h3>
                  {p.excerpt && <p className="mt-2 line-clamp-2 text-sm text-muted">{p.excerpt}</p>}
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}
    </>
  );
}
