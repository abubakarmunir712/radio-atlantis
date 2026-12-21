import { createHash } from "node:crypto";
import sharp from "sharp";
import { detectImageType } from "@/lib/images";
import { pushedCover } from "@/lib/radiodj";

// Same-origin, resized copies of upstream album art. Only URLs that appeared
// in a now-playing response can be fetched (looked up by key), so this is not
// an open proxy.

const MAX_KNOWN = 300;
export const ART_SIZES = [96, 400] as const;
export type ArtSize = (typeof ART_SIZES)[number];
const MAX_CACHED = 120;
const MAX_BYTES = 12 * 1024 * 1024;

type Store = { known: Map<string, string>; cache: Map<string, Buffer> };
const g = globalThis as unknown as { __art?: Store };
g.__art ??= { known: new Map(), cache: new Map() };
const store = g.__art;

function trim<K, V>(m: Map<K, V>, max: number) {
  while (m.size > max) m.delete(m.keys().next().value as K);
}

// Cache-buster params some panels append on every request (SonicPanel: ?r=123456).
const BUSTERS = ["r", "_", "t", "ts", "rand", "nocache"];

function stableUrl(url: string): string {
  try {
    const u = new URL(url);
    for (const p of BUSTERS) u.searchParams.delete(p);
    return u.toString();
  } catch {
    return url;
  }
}

/**
 * Registers an upstream art URL and returns its local path. Keyed by the URL
 * without cache-busters + the track, since stations often reuse one file name
 * (e.g. nowplay_<station>.png) for every song.
 */
export function registerArt(url: string, track: string): string {
  const key = createHash("sha256").update(`${stableUrl(url)}\n${track}`).digest("hex").slice(0, 24);
  if (!store.known.has(key)) {
    store.known.set(key, url);
    trim(store.known, MAX_KNOWN);
  }
  return `/api/now-playing/art/${key}`;
}

const keyOfPath = (path: string) => path.slice(path.lastIndexOf("/") + 1);

/** Start downloading/resizing in the background (slow hosts can take tens of seconds). */
export function prefetchArt(path: string) {
  const key = keyOfPath(path);
  for (const size of ART_SIZES) void getArt(key, size);
}

/** True once the resized image is in memory, i.e. it can be served instantly. */
export function isArtReady(path: string, size: ArtSize = 400): boolean {
  return store.cache.has(`${keyOfPath(path)}:${size}`);
}

/** Download + validate the source once per key, shared by every size (and concurrent requests). */
const sources = new Map<string, Promise<Buffer | null>>();
function source(key: string, url: string): Promise<Buffer | null> {
  // Covers RadioDJ uploaded to us are already in memory.
  if (url.startsWith("radiodj:")) return Promise.resolve(pushedCover(url));
  let p = sources.get(key);
  if (!p) {
    p = (async () => {
      try {
        // Generous timeout: this runs in the background, and some panels serve
        // multi-megabyte covers from slow hosts.
        const res = await fetch(url, { signal: AbortSignal.timeout(60_000), redirect: "follow" });
        const expected = Number(res.headers.get("content-length") ?? 0);
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        if (expected > MAX_BYTES) throw new Error(`too large (${expected} bytes)`);
        const buf = Buffer.from(await res.arrayBuffer());
        if (expected && buf.length !== expected) throw new Error(`truncated ${buf.length}/${expected}`);
        if (buf.length > MAX_BYTES || !detectImageType(buf)) throw new Error("not an image");
        return buf;
      } catch (err) {
        console.warn(`[art] download failed (${url}):`, (err as Error).message);
        return null;
      }
    })();
    sources.set(key, p);
    // Keep briefly so the other size reuses it; drop failures quickly so they retry.
    p.then((b) => setTimeout(() => sources.delete(key), b ? 120_000 : 10_000));
  }
  return p;
}

export async function getArt(key: string, size: ArtSize = 400): Promise<Buffer | null> {
  const cacheKey = `${key}:${size}`;
  const cached = store.cache.get(cacheKey);
  if (cached) return cached;
  const url = store.known.get(key);
  if (!url) return null;
  const buf = await source(key, url);
  if (!buf) return null;
  try {
    const out = await sharp(buf, { limitInputPixels: 40_000_000 }).rotate().resize(size, size, { fit: "cover" }).webp({ quality: 78 }).toBuffer();
    store.cache.set(cacheKey, out);
    trim(store.cache, MAX_CACHED);
    return out;
  } catch (err) {
    console.warn(`[art] resize failed (${key}):`, (err as Error).message);
    return null;
  }
}
