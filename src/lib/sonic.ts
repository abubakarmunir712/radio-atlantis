import { z } from "zod";

/*
 * Everything that knows about SonicPanel's undocumented now-playing JSON lives
 * in this file. If the upstream format changes, only this file should need to.
 *
 * Example upstream payload (all numbers are strings):
 * {"history":["1.) Artist - Title<br>", ...],"title":"Artist - Title",
 *  "art":"https://.../cover.png","ulistener":"0","listeners":"0","bitrate":"320",
 *  "djusername":"No DJ","djprofile":"https://.../nodj.png"}
 */

export type Track = { artist: string; title: string; text: string };

export type NowPlaying = {
  /** False when upstream could not be reached and there is no recent data. */
  ok: boolean;
  /** True when serving the last good response because upstream just failed. */
  stale: boolean;
  track: Track | null;
  art: string | null;
  listeners: number;
  uniqueListeners: number;
  bitrate: number;
  dj: { live: boolean; name: string; photo: string | null };
  history: Track[];
  fetchedAt: number;
};

// Lenient: every field is optional and of unknown type; we coerce below.
const upstreamSchema = z
  .object({
    title: z.unknown(),
    art: z.unknown(),
    listeners: z.unknown(),
    ulistener: z.unknown(),
    bitrate: z.unknown(),
    djusername: z.unknown(),
    djprofile: z.unknown(),
    history: z.unknown(),
  })
  .partial();

const ENTITIES: Record<string, string> = { amp: "&", lt: "<", gt: ">", quot: '"', apos: "'", nbsp: " " };

function decodeEntities(s: string): string {
  return s.replace(/&(#x[0-9a-f]+|#\d+|[a-z]+);/gi, (m, e: string) => {
    if (e[0] === "#") {
      const code = e[1].toLowerCase() === "x" ? parseInt(e.slice(2), 16) : parseInt(e.slice(1), 10);
      return Number.isFinite(code) && code > 0 && code < 0x110000 ? String.fromCodePoint(code) : "";
    }
    return ENTITIES[e.toLowerCase()] ?? m;
  });
}

/** Plain text only: upstream HTML is never rendered. */
function cleanText(v: unknown, max = 300): string {
  if (typeof v !== "string") return "";
  return decodeEntities(v.replace(/<br\s*\/?>/gi, " ").replace(/<[^>]*>/g, ""))
    .replace(/[\u0000-\u001f\u007f]/g, "")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, max);
}

function toInt(v: unknown): number {
  const n = typeof v === "number" ? v : parseInt(String(v ?? ""), 10);
  return Number.isFinite(n) && n >= 0 ? Math.floor(n) : 0;
}

function toUrl(v: unknown): string | null {
  if (typeof v !== "string") return null;
  const s = v.trim();
  try {
    const u = new URL(s);
    return u.protocol === "https:" || u.protocol === "http:" ? u.toString() : null;
  } catch {
    return null;
  }
}

// Station slogan some encoders put in front of every title, e.g.
// "Je luistert naar Radio Atlantis - Artist - Title".
const STATION_PREFIX = /^(je luistert naar|you(?:'re| are) listening to)\b[^-]*\s+-\s+(?=\S)/i;

export function splitTrack(raw: string): Track {
  const text = raw.replace(STATION_PREFIX, "").trim() || raw;
  const i = text.indexOf(" - ");
  if (i > 0) return { artist: text.slice(0, i).trim(), title: text.slice(i + 3).trim(), text };
  return { artist: "", title: text, text };
}

function parseHistory(v: unknown): Track[] {
  if (!Array.isArray(v)) return [];
  return v
    .map((item) => cleanText(item).replace(/^\d+\s*[.)]+\s*/, "")) // strip "1.) "
    .filter(Boolean)
    .slice(0, 20)
    .map(splitTrack);
}

function isPlaceholderArt(url: string | null): boolean {
  return !url || /\/(nocover|noart|nodj|default)[^/]*\.(png|jpe?g|gif|webp)$/i.test(url);
}

export function normalize(raw: unknown, now = Date.now()): NowPlaying {
  const r = upstreamSchema.parse(raw ?? {});
  const titleText = cleanText(r.title);
  const djName = cleanText(r.djusername, 80);
  const live = djName !== "" && djName.toLowerCase() !== "no dj";
  const art = toUrl(r.art);
  const djPhoto = toUrl(r.djprofile);
  return {
    ok: true,
    stale: false,
    track: titleText ? splitTrack(titleText) : null,
    art: isPlaceholderArt(art) ? null : art,
    listeners: toInt(r.listeners),
    uniqueListeners: toInt(r.ulistener),
    bitrate: toInt(r.bitrate),
    dj: { live, name: live ? djName : "", photo: live && !isPlaceholderArt(djPhoto) ? djPhoto : null },
    history: parseHistory(r.history),
    fetchedAt: now,
  };
}

export function offline(now = Date.now()): NowPlaying {
  return {
    ok: false,
    stale: false,
    track: null,
    art: null,
    listeners: 0,
    uniqueListeners: 0,
    bitrate: 0,
    dj: { live: false, name: "", photo: null },
    history: [],
    fetchedAt: now,
  };
}

export async function fetchSonic(url: string, timeoutMs = 8000): Promise<NowPlaying> {
  const res = await fetch(url, {
    cache: "no-store",
    headers: { Accept: "application/json" },
    signal: AbortSignal.timeout(timeoutMs),
  });
  if (!res.ok) throw new Error(`Upstream HTTP ${res.status}`);
  const text = await res.text();
  if (text.length > 200_000) throw new Error("Upstream response too large");
  return normalize(JSON.parse(text));
}
