"use client";

import { NowPlayingProvider } from "./now-playing-context";
import { PlayerProvider } from "./player-context";

/**
 * Mounted once in the root layout so the <audio> element and the now-playing
 * poller survive client-side navigation.
 */
export function RadioProviders({
  children,
  streamUrl,
  stationName,
  artwork,
}: {
  children: React.ReactNode;
  streamUrl: string;
  stationName: string;
  artwork: string;
}) {
  return (
    <NowPlayingProvider>
      <PlayerProvider streamUrl={streamUrl} stationName={stationName} artwork={artwork}>
        {children}
      </PlayerProvider>
    </NowPlayingProvider>
  );
}
