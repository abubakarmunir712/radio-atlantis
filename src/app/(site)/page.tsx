import { getLocalizedSettings } from "@/lib/settings";
import { latestPosts } from "@/lib/queries/posts";
import { listShows } from "@/lib/queries/shows";
import { currentShow, nextShow, nowInZone } from "@/lib/schedule";
import { siteUrl } from "@/lib/env";
import { getNowPlayingFast } from "@/lib/now-playing";
import { JsonLd } from "@/components/site/json-ld";
import { BreezeHome } from "@/components/home/breeze-home";
import type { HomeData } from "@/components/home/types";

export default async function HomePage() {
  const s = await getLocalizedSettings();
  // Server-render the current track so the album art is in the initial HTML (LCP).
  const np = await getNowPlayingFast();
  const shows = listShows();
  const now = nowInZone(s.timezone);
  const data: HomeData = { s, np, onNow: currentShow(shows, now), upNext: nextShow(shows, now), posts: latestPosts(3) };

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
      <BreezeHome {...data} />
    </>
  );
}
