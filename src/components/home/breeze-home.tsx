import Image from "next/image";
import Link from "next/link";
import { fmt, formatDate } from "@/i18n/dictionary";
import { getLocale, getT } from "@/i18n/server";
import { SOCIAL_KEYS } from "@/lib/settings-shared";
import { Turntable } from "@/components/player/turntable";
import { BreezeAdded, BreezeHistory, BreezeListen, BreezeListeners, BreezePlaylistLink, BreezeRibbon, BreezeStage, BreezeUpNext } from "./breeze-live";
import type { HomeData } from "./types";


/** Breeze: round, airy home — pill shapes, soft shadows, big friendly type. */
export async function BreezeHome({ s, np, onNow, upNext, posts }: HomeData) {
  const t = await getT();
  const b = t.breeze;
  const locale = await getLocale();
  const socials = SOCIAL_KEYS.filter((k) => s.socials[k]).slice(0, 4);
  const badge = `${s.stationName} • ${b.badge} • `;

  return (
    <>
      <section className="container-page overflow-x-clip pt-10 sm:pt-16" aria-labelledby="hero-title">
        <div className="text-center">
          <p className="inline-flex items-center gap-2 rounded-full bg-card py-1.5 pr-4 pl-1.5 text-sm font-semibold shadow-(--shadow-sm)">
            <span className="rounded-full bg-fg px-2.5 py-0.5 text-xs text-bg">● {b.badge}</span>
            {s.slogan || s.tagline}
          </p>
          <p className="mt-6 text-lg text-muted">
            {b.hello} <span className="font-semibold text-fg">{s.stationName}</span>
          </p>
          <h1 id="hero-title" className="hero-title display mx-auto mt-2 max-w-4xl text-[clamp(3rem,9vw,6.5rem)]">
            {s.heroTitle}
          </h1>
        </div>

        <div className="mt-10 grid grid-cols-1 items-center gap-10 lg:grid-cols-[1fr_minmax(0,26rem)_1fr] lg:gap-6">
          <div className="order-2 space-y-6 lg:order-1">
            <BreezeListeners initial={np} />
            {socials.length > 0 && (
              <div>
                <p className="text-sm font-semibold">{b.followUs}</p>
                <ul className="mt-2 flex flex-wrap gap-2">
                  {socials.map((k) => (
                    <li key={k}>
                      <a href={s.socials[k]} target="_blank" rel="noopener noreferrer" className="inline-block rounded-full bg-card px-3 py-1.5 text-xs font-semibold shadow-(--shadow-sm) hover:bg-fg hover:text-bg">
                        {t.socials[k]}
                      </a>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>

          <div className="order-1 px-6 lg:order-2 lg:px-0">
            <BreezeStage initial={np} badge={badge} />
          </div>

          <div className="order-3 space-y-6 lg:text-right">
            <p className="text-base text-muted sm:text-lg">{s.heroText}</p>
            <div className="flex flex-wrap gap-3 lg:justify-end">
              <BreezeListen />
              <Link href="/schedule" className="inline-flex items-center rounded-full border-2 border-fg px-6 py-3 font-heading font-bold transition hover:bg-fg hover:text-bg">
                {b.schedule}
              </Link>
            </div>
          </div>
        </div>
      </section>

      <BreezeRibbon initial={np} mode={s.tickerMode} custom={s.tickerText.split("\n").map((l) => l.trim()).filter(Boolean)} />

      <section className="container-page grid grid-cols-1 gap-10 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.4fr)]" aria-labelledby="history-heading">
        <div>
          <p className="inline-flex items-center gap-2 text-sm font-semibold">
            <span className="size-2 rounded-full bg-brand" aria-hidden="true" />
            {t.nowPlaying.history}
          </p>
          <h2 id="history-heading" className="display mt-3 text-5xl sm:text-6xl">
            {b.recently} <span className="bz-mark">{b.played}</span>
          </h2>
          <p className="mt-4 max-w-sm text-muted">{b.historyIntro}</p>
          {/* The working turntable, in a soft rounded style. */}
          <div className="mx-auto mt-10 max-w-md lg:mx-0">
            <Turntable initial={np} />
          </div>
        </div>
        <div>
          <BreezeUpNext initial={np} />
          <BreezeHistory initial={np} />
          <BreezePlaylistLink />
        </div>
      </section>

      <BreezeAdded initial={np} />

      <section className="container-page mt-20" aria-labelledby="on-now">
        <div className="grid grid-cols-1 items-center gap-8 rounded-[40px] bg-fg p-8 text-bg sm:p-12 lg:grid-cols-[auto_1fr]">
          <div className="mx-auto grid size-48 place-items-center rounded-full bg-brand text-brand-contrast sm:size-56" aria-hidden="true">
            <span className="display text-center text-4xl leading-none">
              {onNow ? onNow.startTime : "24/7"}
              {onNow && <span className="mt-1 block text-base font-semibold opacity-75">– {onNow.endTime}</span>}
            </span>
          </div>
          <div>
            <h2 id="on-now" className="display text-4xl sm:text-5xl">
              {b.whatsOn} <span className="text-brand">{b.now}</span>
            </h2>
            {onNow ? (
              <>
                <p className="mt-4 font-heading text-2xl font-bold">{onNow.name}</p>
                {onNow.dj && <p className="mt-1 opacity-75">{fmt(t.schedule.hostedBy, { name: onNow.dj.name })}</p>}
                {onNow.description && <p className="mt-3 max-w-xl opacity-75">{onNow.description}</p>}
              </>
            ) : (
              <p className="mt-4 opacity-75">{t.home.nothingScheduled}</p>
            )}
            <div className="mt-6 flex flex-wrap items-center gap-3">
              {upNext && (
                <span className="rounded-full border border-bg/30 px-4 py-2 text-sm">
                  {t.home.upNext}: <strong>{upNext.name}</strong> · {t.schedule.daysShort[upNext.day]} {upNext.startTime}
                </span>
              )}
              <Link href="/schedule" className="rounded-full bg-brand px-5 py-2 font-heading font-bold text-brand-contrast transition hover:-translate-y-0.5">
                {t.home.fullSchedule} →
              </Link>
            </div>
          </div>
        </div>
      </section>

      {posts.length > 0 && (
        <section className="container-page mt-20" aria-labelledby="latest">
          <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
            <h2 id="latest" className="display text-5xl">
              {b.newsTitle} <span className="bz-mark">{b.newsTitle2}</span>
            </h2>
            <Link href="/blog" className="rounded-full bg-card px-5 py-2.5 font-heading font-bold shadow-(--shadow-sm) hover:bg-fg hover:text-bg">
              {t.home.allNews} →
            </Link>
          </div>
          <ul className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {posts.map((p) => (
              <li key={p.id} className="group rounded-[32px] bg-card p-3 shadow-(--shadow-sm) transition hover:-translate-y-1 hover:shadow-(--shadow-lg)">
                <Link href={`/blog/${p.slug}`} className="block">
                  <div className="aspect-[4/3] overflow-hidden rounded-[24px] bg-brand">
                    {p.cover && <Image src={p.cover.width > 800 ? p.cover.url : p.cover.thumbUrl} alt="" width={p.cover.width} height={p.cover.height} className="size-full object-cover transition duration-500 group-hover:scale-105" />}
                  </div>
                  <div className="p-3 pt-4">
                    {p.publishedAt && <p className="text-xs font-semibold text-muted">{formatDate(p.publishedAt, locale)}</p>}
                    <h3 className="mt-1 font-heading text-xl leading-snug font-bold">{p.title}</h3>
                    {p.tags.length > 0 && (
                      <p className="mt-3 flex flex-wrap gap-1.5">
                        {p.tags.map((tag) => (
                          <span key={tag.slug} className="rounded-full bg-surface-2 px-2.5 py-0.5 text-xs font-semibold">
                            {tag.name}
                          </span>
                        ))}
                      </p>
                    )}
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
