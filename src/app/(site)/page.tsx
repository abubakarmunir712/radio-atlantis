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
      <section className="relative overflow-hidden">
        <div
          className="pointer-events-none absolute inset-0 bg-[radial-gradient(60%_80%_at_20%_0%,color-mix(in_oklab,var(--accent),transparent_70%),transparent),radial-gradient(50%_60%_at_90%_10%,color-mix(in_oklab,var(--brand),transparent_75%),transparent)]"
          aria-hidden="true"
        />
        <div className="container-page relative pt-12 pb-8 sm:pt-20">
          <p className="mb-3 text-sm font-semibold tracking-widest text-brand uppercase">{s.stationName}</p>
          <h1 className="max-w-3xl text-4xl leading-[1.05] font-bold sm:text-6xl">{s.heroTitle}</h1>
          <p className="mt-4 max-w-2xl text-lg text-muted">{s.heroText}</p>
        </div>
      </section>

      <div className="container-page grid gap-6 lg:grid-cols-[1fr_22rem]">
        <div className="space-y-6">
          <NowPlayingCard stationName={s.stationName} initial={np} />

          <section aria-labelledby="on-now" className="card grid gap-4 p-5 sm:grid-cols-2 sm:p-6">
            <div>
              <h2 id="on-now" className="text-xs font-bold tracking-widest text-muted uppercase">
                {t.home.onNow}
              </h2>
              {onNow ? (
                <>
                  <p className="mt-1 text-lg font-bold">{onNow.name}</p>
                  <p className="text-sm text-muted">
                    {onNow.startTime}–{onNow.endTime}
                    {onNow.dj && ` · ${fmt(t.schedule.hostedBy, { name: onNow.dj.name })}`}
                  </p>
                </>
              ) : (
                <p className="mt-1 text-sm text-muted">{t.home.nothingScheduled}</p>
              )}
            </div>
            {upNext && (
              <div>
                <h2 className="text-xs font-bold tracking-widest text-muted uppercase">{t.home.upNext}</h2>
                <p className="mt-1 text-lg font-bold">{upNext.name}</p>
                <p className="text-sm text-muted">
                  {t.schedule.daysShort[upNext.day]} {upNext.startTime}
                  {upNext.dj && ` · ${fmt(t.schedule.hostedBy, { name: upNext.dj.name })}`}
                </p>
              </div>
            )}
            <Link href="/schedule" className="text-sm font-medium text-brand hover:underline sm:col-span-2">
              {t.home.fullSchedule} →
            </Link>
          </section>
        </div>
        <TrackHistory initial={np} />
      </div>

      {posts.length > 0 && (
        <section aria-labelledby="latest" className="container-page mt-12">
          <div className="mb-5 flex items-end justify-between">
            <h2 id="latest" className="text-2xl font-bold">
              {t.home.latestNews}
            </h2>
            <Link href="/blog" className="text-sm font-medium text-brand hover:underline">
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
