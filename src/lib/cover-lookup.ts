import { env } from "@/lib/env";
import type { Track } from "@/lib/sonic";

// Cover art for tracks that SonicPanel doesn't give art for (the history list,
// or a current track without art). Sources, in order:
//   1. art SonicPanel reported while that track was playing (remembered here)
//   2. the public iTunes Search API (no key), looked up in the background,
//      throttled and cached. Disable with COVER_LOOKUP=off.

const HIT_TTL = 7 * 24 * 3600_000;
const MISS_TTL = 12 * 3600_000;
const MAX_ENTRIES = 2000;
const MIN_INTERVAL_MS = 1500; // stay well under iTunes' ~20 requests/minute

type Entry = { url: string | null; at: number; source: "upstream" | "itunes" };
type Store = { entries: Map<string, Entry>; queue: Track[]; queued: Set<string>; running: boolean; lastRequest: number };

const g = globalThis as unknown as { __covers?: Store };
g.__covers ??= { entries: new Map(), queue: [], queued: new Set(), running: false, lastRequest: 0 };
const store = g.__covers;

const keyOf = (t: Track) => `${t.artist}\n${t.title}`.toLowerCase().replace(/\s+/g, " ").trim();

function put(key: string, entry: Entry) {
  store.entries.delete(key);
  store.entries.set(key, entry);
  while (store.entries.size > MAX_ENTRIES) store.entries.delete(store.entries.keys().next().value as string);
}

/** Remember the art the radio server reported for a track. */
export function rememberArt(track: Track, url: string) {
  put(keyOf(track), { url, at: Date.now(), source: "upstream" });
}

function entry(track: Track): Entry | undefined {
  const e = store.entries.get(keyOf(track));
  if (!e) return undefined;
  if (e.source === "itunes" && Date.now() - e.at > (e.url ? HIT_TTL : MISS_TTL)) return undefined;
  return e;
}

/** Cached cover URL, `null` if known to have none, `undefined` if unknown. */
export function cachedCover(track: Track): string | null | undefined {
  return entry(track)?.url;
}

/** Where a cached cover came from (the radio server or the iTunes lookup). */
export function coverSource(track: Track): Entry["source"] | undefined {
  return entry(track)?.source;
}

const clean = (s: string) =>
  s
    .toLowerCase()
    .replace(/\s*[([].*?[)\]]/g, "") // (Radio Edit), [Remastered]
    .replace(/\s+(feat\.?|ft\.?|featuring)\s+.*$/i, "")
    .replace(/[^\p{L}\p{N} ]+/gu, " ")
    .replace(/\s+/g, " ")
    .trim();

async function itunes(track: Track): Promise<string | null> {
  const artist = clean(track.artist);
  const title = clean(track.title);
  if (!artist || !title) return null;
  const url = `https://itunes.apple.com/search?${new URLSearchParams({ term: `${artist} ${title}`, media: "music", entity: "song", limit: "5" })}`;
  const res = await fetch(url, { signal: AbortSignal.timeout(4000), headers: { Accept: "application/json" } });
  if (!res.ok) throw new Error(`iTunes HTTP ${res.status}`);
  const data = (await res.json()) as { results?: { artistName?: string; trackName?: string; artworkUrl100?: string }[] };
  // Only accept a result whose artist plausibly matches, to avoid wrong covers.
  const hit = data.results?.find((r) => {
    const a = clean(r.artistName ?? "");
    return a && r.artworkUrl100 && (a.includes(artist) || artist.includes(a));
  });
  return hit?.artworkUrl100 ? hit.artworkUrl100.replace(/\/\d+x\d+bb\./, "/600x600bb.") : null;
}

async function lookup(track: Track): Promise<string | null> {
  const wait = store.lastRequest + MIN_INTERVAL_MS - Date.now();
  if (wait > 0) await new Promise((r) => setTimeout(r, wait));
  store.lastRequest = Date.now();
  try {
    const url = await itunes(track);
    put(keyOf(track), { url, at: Date.now(), source: "itunes" });
    return url;
  } catch (err) {
    console.warn("[covers] lookup failed:", (err as Error).message);
    return null; // not cached: retried on a later poll
  }
}

async function drain() {
  if (store.running) return;
  store.running = true;
  try {
    for (let t = store.queue.shift(); t; t = store.queue.shift()) {
      store.queued.delete(keyOf(t));
      if (cachedCover(t) === undefined) await lookup(t);
    }
  } finally {
    store.running = false;
  }
}

export const coverLookupEnabled = () => env().COVER_LOOKUP !== "off";

/** Queue background lookups for tracks with no known cover. Never blocks. */
export function queueLookups(tracks: Track[]) {
  if (!coverLookupEnabled()) return;
  for (const t of tracks) {
    const k = keyOf(t);
    if (!t.artist || store.queued.has(k) || cachedCover(t) !== undefined) continue;
    store.queued.add(k);
    store.queue.push(t);
  }
  void drain();
}

/** Look up one track now (bounded by a timeout), e.g. the current song without art. */
export async function lookupNow(track: Track, timeoutMs = 2000): Promise<string | null> {
  const cached = cachedCover(track);
  if (cached !== undefined) return cached;
  if (!coverLookupEnabled() || !track.artist) return null;
  return Promise.race([lookup(track), new Promise<null>((r) => setTimeout(() => r(null), timeoutMs))]);
}
