import { getSettings } from "@/lib/settings";
import { NowPlayingCard } from "@/components/player/now-playing-card";
import { TrackHistory } from "@/components/player/track-history";

export default function HomePage() {
  const s = getSettings();
  return (
    <>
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
          <NowPlayingCard stationName={s.stationName} />
        </div>
        <TrackHistory />
      </div>
    </>
  );
}
