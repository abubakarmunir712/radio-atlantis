import { isArtReady, prefetchArt, registerArt } from "@/lib/art";
import { cachedCover, coverSource, lookupNow, queueLookups, rememberArt } from "@/lib/cover-lookup";
import { env } from "@/lib/env";
import { displayListeners } from "@/lib/listeners";
import { logPlay, recentPlays } from "@/lib/plays";
import { radioDj, type AddedSong } from "@/lib/radiodj";
import { getSettings } from "@/lib/settings";
import { isHiddenTrack } from "@/lib/settings-shared";
import { fetchSonic, offline, type NowPlaying, type Track } from "@/lib/sonic";
import { findLiveDj } from "@/lib/queries/djs";

export type HistoryItem = Track & { art: string | null };

export type NowPlayingPayload = Omit<NowPlaying, "history"> & {
  history: HistoryItem[];
  /** Album of the current track (RadioDJ only). */
  album: string;
  /** The next tracks in RadioDJ's queue (empty without RadioDJ). */
  upNext: Track[];
  /** Songs recently added to the RadioDJ library. */
  added: AddedSong[];
  /** Our own DJ profile when the live DJ matches someone on the team page. */
  djProfile: { name: string; slug: string; photo: string | null } | null;
  /** Same-origin, resized copy of `art` (see lib/art.ts). */
  artLocal: string | null;
};

const TTL_MS = 5_000;
const STALE_MAX_MS = 5 * 60_000;

type Merged = NowPlaying & { album: string };
const offlineMerged = (now?: number): Merged => ({ ...offline(now), album: "" });

const cache = globalThis as unknown as {
  __np?: { data: Merged; at: number; lastGood: Merged | null; inflight: Promise<Merged> | null };
};
cache.__np ??= { data: offlineMerged(0), at: 0, lastGood: null, inflight: null };

/**
 * RadioDJ (when it has pushed recently) knows the current track better than
 * the stream metadata: clean artist/title fields, album and its own cover.
 */
function withRadioDj(data: NowPlaying): Merged {
  const current = radioDj().current;
  if (!current) return { ...data, album: "" };
  const track = { artist: current.artist, title: current.title, text: current.text };
  const sameTrack = data.track?.text.toLowerCase() === track.text.toLowerCase();
  return { ...data, ok: true, track, art: current.cover ?? (sameTrack ? data.art : null), album: current.album };
}

async function fetchSonicOrOffline(url: string): Promise<NowPlaying> {
  if (!url) return offline();
  try {
    return await fetchSonic(url);
  } catch (err) {
    // RadioDJ alone is enough to show what's playing.
    if (!radioDj().current) throw err;
    console.warn("[now-playing] upstream failed:", (err as Error).message);
    return offline();
  }
}

async function refresh(): Promise<Merged> {
  const url = env().SONIC_INFO_URL;
  const state = cache.__np!;
  if (!url && !radioDj().current) return offlineMerged();
  try {
    const data = withRadioDj(await fetchSonicOrOffline(url));
    if (data.track) {
      // Jingles aren't logged, so they never show up in the history or playlist.
      if (!isHiddenTrack(data.track, getSettings())) logPlay({ ...data.track, album: data.album }, radioDj().current ? "radiodj" : "sonic");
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
    return offlineMerged();
  }
}

/** Upstream now-playing, cached for ~5s and de-duplicated across concurrent requests. */
export async function getNowPlaying(): Promise<Merged> {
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

const HISTORY_SIZE = 20;
const textKey = (t: Track) => t.text.toLowerCase().replace(/\s+/g, " ").trim();

/**
 * Our own play log first (it has every track, also from RadioDJ), topped up
 * with SonicPanel's history while the log is still short (e.g. a fresh install).
 */
function mergedHistory(np: Merged): Track[] {
  if (!np.track) return np.history;
  const out: Track[] = recentPlays(HISTORY_SIZE).map((p) => ({ artist: p.artist, title: p.title, text: p.text }));
  const seen = new Set(out.map(textKey));
  for (const t of np.history) {
    if (out.length >= HISTORY_SIZE) break;
    if (!seen.has(textKey(t))) out.push(t);
  }
  return out;
}

export async function getNowPlayingPayload(): Promise<NowPlayingPayload> {
  const np = await getNowPlaying();
  const s = getSettings();
  const rdj = radioDj();
  // Covers are only handed to browsers once they're resized and cached, so a
  // slow radio host never leaves clients requesting images that aren't there.
  const current = np.art ? registerArt(np.art, np.track?.text ?? "") : null;
  if (current && !isArtReady(current)) prefetchArt(current);
  return {
    ...np,
    // RadioDJ covers only exist on this server, never hand out their pseudo-URL.
    art: np.art?.startsWith("radiodj:") ? current : np.art,
    listeners: displayListeners(np.listeners, s),
    uniqueListeners: displayListeners(np.uniqueListeners, s),
    upNext: rdj.upNext.map(({ artist, title, text }) => ({ artist, title, text })),
    added: rdj.added,
    djProfile: np.dj.live ? findLiveDj(np.dj.name) : null,
    artLocal: current && isArtReady(current) ? current : null,
    history: mergedHistory(np).filter((t) => !isHiddenTrack(t, s)).map((t) => {
      const url = cachedCover(t);
      if (!url) return { ...t, art: null };
      const path = registerArt(url, t.text);
      if (isArtReady(path, 96)) return { ...t, art: path };
      // Radio-server covers are often one file overwritten per song, so they're
      // only valid if captured while that song was playing. Lookup covers are
      // per-track URLs and safe to fetch now.
      if (coverSource(t) === "itunes" || url.startsWith("radiodj:")) prefetchArt(path);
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

/** Drop the cached response so the next request sees freshly pushed data. */
export function invalidateNowPlaying() {
  cache.__np!.at = 0;
}

/**
 * Polls in the background so the play log keeps filling even when nobody has
 * the site open. Started once from instrumentation.ts.
 */
export function startNowPlayingPoller(intervalMs = 15_000) {
  const g = globalThis as unknown as { __npPoller?: NodeJS.Timeout };
  if (g.__npPoller) return;
  g.__npPoller = setInterval(() => {
    getNowPlaying().catch((err) => console.warn("[now-playing] poll failed:", (err as Error).message));
  }, intervalMs);
  g.__npPoller.unref();
}
