import { createHash, timingSafeEqual } from "node:crypto";
import { z } from "zod";
import { env } from "@/lib/env";
import { detectImageType } from "@/lib/images";
import type { Track } from "@/lib/sonic";

/*
 * Data pushed by the RadioDJ PC (deploy/radiodj/radiodj-sync.ps1, or RadioDJ's
 * "Now Playing Info" plugin for the current track only). Kept in memory: the
 * sync script re-sends everything every few seconds, so nothing is lost on a
 * restart for longer than one push.
 */

export type RadioDjTrack = Track & { album: string };
export type AddedSong = RadioDjTrack & { addedAt: number | null };

type State = {
  at: number;
  current: (RadioDjTrack & { cover: string | null }) | null;
  upNext: RadioDjTrack[];
  upNextAt: number;
  added: AddedSong[];
  addedAt: number;
};

/** After this long without a push, RadioDJ data is ignored and SonicPanel is used again. */
const FRESH_MS = 90_000;
const MAX_COVER_BYTES = 4 * 1024 * 1024;
const MAX_COVERS = 40;

const g = globalThis as unknown as { __radiodj?: State; __radiodjCovers?: Map<string, Buffer> };
g.__radiodj ??= { at: 0, current: null, upNext: [], upNextAt: 0, added: [], addedAt: 0 };
g.__radiodjCovers ??= new Map();
const state = g.__radiodj;
const covers = g.__radiodjCovers;

/** Constant-time check of the shared token. */
export function validToken(given: string | null | undefined): boolean {
  const want = env().RADIODJ_TOKEN;
  if (!want || !given) return false;
  const a = createHash("sha256").update(given).digest();
  const b = createHash("sha256").update(want).digest();
  return timingSafeEqual(a, b);
}

const str = (max: number) =>
  z
    .string()
    .max(max * 4)
    .transform((s) => s.replace(/[\u0000-\u001f\u007f]/g, " ").replace(/\s+/g, " ").trim().slice(0, max))
    .default("");

const trackInput = z.object({ artist: str(200), title: str(300), album: str(200) });

export const pushInput = z.object({
  current: trackInput.extend({ cover: z.string().max(MAX_COVER_BYTES * 1.4).optional() }).nullable().optional(),
  upNext: z.array(trackInput).max(20).optional(),
  added: z.array(trackInput.extend({ addedAt: z.string().max(40).optional() })).max(50).optional(),
});

function toTrack(t: { artist: string; title: string; album: string }): RadioDjTrack | null {
  if (!t.title && !t.artist) return null;
  const text = t.artist && t.title ? `${t.artist} - ${t.title}` : t.title || t.artist;
  return { artist: t.artist, title: t.title || t.artist, album: t.album, text };
}

/** Stores a base64 cover and returns its pseudo-URL for lib/art.ts, or null if it isn't an image. */
function storeCover(b64: string): string | null {
  const buf = Buffer.from(b64.replace(/^data:[^,]*,/, ""), "base64");
  if (!buf.length || buf.length > MAX_COVER_BYTES || !detectImageType(buf)) return null;
  const url = `radiodj:${createHash("sha256").update(buf).digest("hex").slice(0, 32)}`;
  if (!covers.has(url)) {
    covers.set(url, buf);
    while (covers.size > MAX_COVERS) covers.delete(covers.keys().next().value as string);
  }
  return url;
}

/** Cover bytes for a `radiodj:` pseudo-URL (used by lib/art.ts). */
export function pushedCover(url: string): Buffer | null {
  return covers.get(url) ?? null;
}

/** Applies one push. Fields that aren't sent keep their previous value. */
export function applyPush(input: z.infer<typeof pushInput>, now = Date.now()) {
  state.at = now;
  if (input.current !== undefined) {
    const track = input.current ? toTrack(input.current) : null;
    const same = track && state.current?.text === track.text;
    const cover = input.current?.cover ? storeCover(input.current.cover) : same ? state.current!.cover : null;
    state.current = track ? { ...track, cover } : null;
  }
  if (input.upNext) {
    state.upNext = input.upNext.map(toTrack).filter((t): t is RadioDjTrack => !!t).slice(0, 10);
    state.upNextAt = now;
  }
  if (input.added) {
    state.added = input.added
      .map((a) => {
        const t = toTrack(a);
        const at = a.addedAt ? Date.parse(a.addedAt.replace(" ", "T")) : NaN;
        return t ? { ...t, addedAt: Number.isFinite(at) ? at : null } : null;
      })
      .filter((t): t is AddedSong => !!t)
      .slice(0, 20);
    state.addedAt = now;
  }
}

const fresh = (at: number) => at > 0 && Date.now() - at < FRESH_MS;

/** What RadioDJ last reported, or empty values when it hasn't pushed recently. */
export function radioDj() {
  return {
    current: fresh(state.at) ? state.current : null,
    upNext: fresh(state.upNextAt) ? state.upNext : [],
    // New songs don't go stale quickly; keep showing them for a day.
    added: state.addedAt && Date.now() - state.addedAt < 24 * 3600_000 ? state.added : [],
  };
}
