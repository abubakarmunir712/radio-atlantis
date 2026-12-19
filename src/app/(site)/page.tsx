import Link from "next/link";
import { fmt, t } from "@/i18n/dictionary";
import { latestPosts } from "@/lib/queries/posts";
import { listShows } from "@/lib/queries/shows";
import { currentShow, nextShow, nowInZone } from "@/lib/schedule";
import { getSettings } from "@/lib/settings";
import { NowPlayingCard } from "@/components/player/now-playing-card";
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
      {/* Poster hero: double-ruled frame with oversized condensed type. */}
      <section className="container-page pt-6 sm:pt-10">
        <div className="frame">
          <div className="frame-inner relative overflow-hidden bg-bg px-5 py-8 sm:px-10 sm:py-12">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b-2 border-fg pb-3">
              <p className="kicker">{s.stationName}</p>
              <p className="kicker text-brand-ink">{s.tagline}</p>
            </div>
            <h1 className="display mt-6 text-[clamp(4rem,15vw,12.5rem)] break-words">{s.heroTitle}</h1>
            <div className="mt-6 grid gap-6 border-t-2 border-fg pt-5 sm:grid-cols-[1fr_auto] sm:items-end">
              <p className="max-w-xl text-base sm:text-lg">{s.heroText}</p>
              <a href="#np-heading" className="btn-primary self-start">
                {t.player.listenLive} ↓
              </a>
            </div>
          </div>
        </div>
      </section>

      <div className="container-page mt-10">
        <NowPlayingCard stationName={s.stationName} initial={np} />
      </div>

      <div className="container-page mt-12 grid gap-10 lg:grid-cols-[1fr_22rem]">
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
