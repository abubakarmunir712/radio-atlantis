import { isArtReady, prefetchArt, registerArt } from "@/lib/art";
import { cachedCover, coverSource, lookupNow, queueLookups, rememberArt } from "@/lib/cover-lookup";
import { env } from "@/lib/env";
import { fetchSonic, offline, type NowPlaying, type Track } from "@/lib/sonic";
import { findLiveDj } from "@/lib/queries/djs";

export type HistoryItem = Track & { art: string | null };

export type NowPlayingPayload = Omit<NowPlaying, "history"> & {
  history: HistoryItem[];
  /** Our own DJ profile when the live DJ matches someone on the team page. */
  djProfile: { name: string; slug: string; photo: string | null } | null;
  /** Same-origin, resized copy of `art` (see lib/art.ts). */
  artLocal: string | null;
};

const TTL_MS = 5_000;
const STALE_MAX_MS = 5 * 60_000;

const cache = globalThis as unknown as {
  __np?: { data: NowPlaying; at: number; lastGood: NowPlaying | null; inflight: Promise<NowPlaying> | null };
};
cache.__np ??= { data: offline(0), at: 0, lastGood: null, inflight: null };

async function refresh(): Promise<NowPlaying> {
  const url = env().SONIC_INFO_URL;
  const state = cache.__np!;
  if (!url) return offline();
  try {
    const data = await fetchSonic(url);
    if (data.track) {
      if (data.art) rememberArt(data.track, data.art);
      // No art from the radio server: try the cover lookup (bounded wait).
      else data.art = await lookupNow(data.track);
    }
    queueLookups(data.history);
    // Warm the cover cache as soon as a track starts.
    if (data.art) prefetchArt(registerArt(data.art, data.track?.text ?? ""));
    state.lastGood = data;
    return data;
  } catch (err) {
    console.warn("[now-playing] upstream failed:", (err as Error).message);
    const last = state.lastGood;
    if (last && Date.now() - last.fetchedAt < STALE_MAX_MS) return { ...last, stale: true };
    return offline();
  }
}

/** Upstream now-playing, cached for ~5s and de-duplicated across concurrent requests. */
export async function getNowPlaying(): Promise<NowPlaying> {
  const state = cache.__np!;
  if (Date.now() - state.at < TTL_MS) return state.data;
  state.inflight ??= refresh().finally(() => {
    state.inflight = null;
  });
  const data = await state.inflight;
  state.data = data;
  state.at = Date.now();
  return data;
}

export async function getNowPlayingPayload(): Promise<NowPlayingPayload> {
  const np = await getNowPlaying();
  // Covers are only handed to browsers once they're resized and cached, so a
  // slow radio host never leaves clients requesting images that aren't there.
  const current = np.art ? registerArt(np.art, np.track?.text ?? "") : null;
  if (current && !isArtReady(current)) prefetchArt(current);
  return {
    ...np,
    djProfile: np.dj.live ? findLiveDj(np.dj.name) : null,
    artLocal: current && isArtReady(current) ? current : null,
    history: np.history.map((t) => {
      const url = cachedCover(t);
      if (!url) return { ...t, art: null };
      const path = registerArt(url, t.text);
      if (isArtReady(path, 96)) return { ...t, art: path };
      // Radio-server covers are often one file overwritten per song, so they're
      // only valid if captured while that song was playing. Lookup covers are
      // per-track URLs and safe to fetch now.
      if (coverSource(t) === "itunes") prefetchArt(path);
      return { ...t, art: null };
    }),
  };
}

/** For server rendering: never let a slow upstream hold up the HTML. */
export async function getNowPlayingFast(timeoutMs = 800): Promise<NowPlayingPayload | null> {
  return Promise.race([
    getNowPlayingPayload().catch(() => null),
    new Promise<null>((r) => setTimeout(() => r(null), timeoutMs)),
  ]);
}
