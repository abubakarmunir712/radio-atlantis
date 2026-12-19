import { createHash } from "node:crypto";
import sharp from "sharp";
import { detectImageType } from "@/lib/images";

// Same-origin, resized copies of upstream album art. Only URLs that appeared
// in a now-playing response can be fetched (looked up by key), so this is not
// an open proxy.

const MAX_KNOWN = 100;
const MAX_CACHED = 40;
const MAX_BYTES = 5 * 1024 * 1024;

type Store = { known: Map<string, string>; cache: Map<string, Buffer> };
const g = globalThis as unknown as { __art?: Store };
g.__art ??= { known: new Map(), cache: new Map() };
const store = g.__art;

function trim<K, V>(m: Map<K, V>, max: number) {
  while (m.size > max) m.delete(m.keys().next().value as K);
}

/** Registers an upstream art URL and returns its local path. Keyed by URL + track, since stations often reuse one URL. */
export function registerArt(url: string, track: string): string {
  const key = createHash("sha256").update(`${url}\n${track}`).digest("hex").slice(0, 24);
  if (!store.known.has(key)) {
    store.known.set(key, url);
    trim(store.known, MAX_KNOWN);
  }
  return `/api/now-playing/art/${key}`;
}

export async function getArt(key: string): Promise<Buffer | null> {
  const cached = store.cache.get(key);
  if (cached) return cached;
  const url = store.known.get(key);
  if (!url) return null;
  try {
    const res = await fetch(url, { signal: AbortSignal.timeout(5000), redirect: "follow" });
    if (!res.ok) return null;
    if (Number(res.headers.get("content-length") ?? 0) > MAX_BYTES) return null;
    const buf = Buffer.from(await res.arrayBuffer());
    if (buf.length > MAX_BYTES || !detectImageType(buf)) return null;
    const out = await sharp(buf, { limitInputPixels: 25_000_000 }).rotate().resize(400, 400, { fit: "cover" }).webp({ quality: 78 }).toBuffer();
    store.cache.set(key, out);
    trim(store.cache, MAX_CACHED);
    return out;
  } catch {
    return null;
  }
}
