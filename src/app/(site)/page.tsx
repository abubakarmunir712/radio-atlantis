import { getSettings } from "@/lib/settings";
import { latestPosts } from "@/lib/queries/posts";
import { listShows } from "@/lib/queries/shows";
import { currentShow, nextShow, nowInZone } from "@/lib/schedule";
import { siteUrl } from "@/lib/env";
import { resolveLook } from "@/lib/look";
import { getNowPlayingFast } from "@/lib/now-playing";
import { JsonLd } from "@/components/site/json-ld";
import { FutureHome } from "@/components/home/future-home";
import { PosterHome } from "@/components/home/poster-home";
import { SketchHome } from "@/components/home/sketch-home";
import type { HomeData } from "@/components/home/types";

const LAYOUTS = { poster: PosterHome, sketch: SketchHome, future: FutureHome };

export default async function HomePage() {
  const s = getSettings();
  // Server-render the current track so the album art is in the initial HTML (LCP).
  const np = await getNowPlayingFast();
  const shows = listShows();
  const now = nowInZone(s.timezone);
  const data: HomeData = { s, np, onNow: currentShow(shows, now), upNext: nextShow(shows, now), posts: latestPosts(3) };
  // Each design preset has its own home layout.
  const Layout = LAYOUTS[(await resolveLook()).preset];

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
      <Layout {...data} />
    </>
  );
}
