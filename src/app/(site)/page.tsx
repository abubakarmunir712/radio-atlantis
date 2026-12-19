import Link from "next/link";
import { fmt, t } from "@/i18n/dictionary";
import { latestPosts } from "@/lib/queries/posts";
import { listShows } from "@/lib/queries/shows";
import { currentShow, nextShow, nowInZone } from "@/lib/schedule";
import { getSettings } from "@/lib/settings";
import { HeroListen } from "@/components/player/hero-listen";
import { HeroTicker } from "@/components/player/hero-ticker";
import { NowPlayingCard } from "@/components/player/now-playing-card";
import { Turntable } from "@/components/player/turntable";
import { TrackHistory } from "@/components/player/track-history";
import { PostCard } from "@/components/site/post-card";
import { JsonLd } from "@/components/site/json-ld";
import { siteUrl } from "@/lib/env";
import { getNowPlayingFast } from "@/lib/now-playing";

export default async function HomePage() {
  const s = getSettings();
  // Server-render the current track so the album art is in the initial HTML (LCP).
  const np = await getNowPlayingFast();
  const shows = listShows();
  const now = nowInZone(s.timezone);
  const onNow = currentShow(shows, now);
  const upNext = nextShow(shows, now);
  const posts = latestPosts(3);

  return (
    <>
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@type": "RadioStation",
          name: s.stationName,
          description: s.tagline,
          url: siteUrl(),
          ...(s.logoUrl ? { logo: s.logoUrl.startsWith("/") ? siteUrl(s.logoUrl) : s.logoUrl } : {}),
          sameAs: Object.values(s.socials).filter(Boolean),
        }}
      />
      {/* Poster hero: double-ruled frame, oversized condensed type, a working turntable. */}
      <section className="container-page pt-6 sm:pt-10" aria-labelledby="hero-title">
        <div className="frame">
          <div className="frame-inner relative overflow-hidden bg-bg">
            <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-2 border-b-2 border-fg px-5 py-3 sm:px-8">
              <p className="kicker">{s.stationName}</p>
              <p className="kicker hidden text-brand-ink sm:block">{s.tagline}</p>
              <p className="kicker flex items-center gap-2">
                <span className="relative flex size-2" aria-hidden="true">
                  <span className="absolute inline-flex size-full animate-ping rounded-full bg-brand opacity-75" />
                  <span className="relative inline-flex size-2 rounded-full bg-brand ring-1 ring-fg" />
                </span>
                {t.home.live247}
              </p>
            </div>

            <div className="relative grid grid-cols-1 gap-10 px-5 py-8 sm:px-8 sm:py-10 lg:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)] lg:items-center lg:gap-6 lg:py-14">
              <div className="relative z-10">
                <h1 id="hero-title" className="display text-[clamp(4.25rem,13vw,10.5rem)] leading-[0.82] break-words">
                  {s.heroTitle}
                </h1>
                <div className="mt-8 grid grid-cols-1 gap-6 border-t-2 border-fg pt-6">
                  <HeroListen />
                  <p className="max-w-md text-base text-muted sm:text-lg">{s.heroText}</p>
                </div>
              </div>

              <div className="relative mx-auto mb-2 w-[calc(100%-6px)] max-w-md sm:w-full lg:max-w-none">
                {/* Antenna rays from the logo, radiating behind the deck. */}
                <svg viewBox="0 0 400 400" className="pointer-events-none absolute -inset-[18%] -z-0 size-[136%] text-brand" aria-hidden="true">
                  <g stroke="currentColor" strokeWidth="6" strokeLinecap="round">
                    {Array.from({ length: 12 }, (_, i) => {
                      const a = (i / 12) * Math.PI * 2 + 0.26;
                      return <line key={i} x1={200 + Math.cos(a) * 120} y1={200 + Math.sin(a) * 120} x2={200 + Math.cos(a) * 195} y2={200 + Math.sin(a) * 195} />;
                    })}
                  </g>
                </svg>
                <div className="relative lg:rotate-[-2deg]">
                  <Turntable initial={np} />
                </div>
              </div>
            </div>

            <HeroTicker initial={np} tagline={s.tagline} />
          </div>
        </div>
      </section>

      <div className="container-page mt-10">
        <NowPlayingCard stationName={s.stationName} initial={np} />
      </div>

      <div className="container-page mt-12 grid grid-cols-1 gap-10 lg:grid-cols-[minmax(0,1fr)_22rem]">
        <TrackHistory initial={np} />

        <section aria-labelledby="on-now" className="self-start border-2 border-fg bg-panel p-6 text-on-panel">
          <h2 id="on-now" className="kicker mb-2 text-brand">
            {t.home.onNow}
          </h2>
          {onNow ? (
            <>
              <p className="display text-4xl">{onNow.name}</p>
              <p className="kicker mt-2 text-panel-muted">
                {onNow.startTime}–{onNow.endTime}
                {onNow.dj && ` · ${fmt(t.schedule.hostedBy, { name: onNow.dj.name })}`}
              </p>
            </>
          ) : (
            <p className="text-sm text-panel-muted">{t.home.nothingScheduled}</p>
          )}
          {upNext && (
            <div className="mt-6 border-t-2 border-panel-border pt-5">
              <h2 className="kicker mb-2 text-brand">{t.home.upNext}</h2>
              <p className="display text-2xl">{upNext.name}</p>
              <p className="kicker mt-2 text-panel-muted">
                {t.schedule.daysShort[upNext.day]} {upNext.startTime}
                {upNext.dj && ` · ${fmt(t.schedule.hostedBy, { name: upNext.dj.name })}`}
              </p>
            </div>
          )}
          <Link href="/schedule" className="btn mt-6 w-full border-brand text-brand hover:bg-brand hover:text-brand-contrast">
            {t.home.fullSchedule} →
          </Link>
        </section>
      </div>

      {posts.length > 0 && (
        <section aria-labelledby="latest" className="container-page mt-16">
          <div className="section-title flex items-end justify-between gap-4">
            <h2 id="latest">{t.home.latestNews}</h2>
            <Link href="/blog" className="kicker pb-1 text-brand-ink hover:underline">
              {t.home.allNews} →
            </Link>
          </div>
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {posts.map((p) => (
              <PostCard key={p.id} post={p} />
            ))}
          </div>
        </section>
      )}
    </>
  );
}
