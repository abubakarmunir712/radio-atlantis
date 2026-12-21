import { and, count, desc, gte, lt } from "drizzle-orm";
import { db, schema } from "@/db";
import type { Play } from "@/db/schema";

// The full on-air log ("everything that was played"), written whenever the
// now-playing poller sees a new track. SonicPanel itself only keeps ~10.

const KEEP_DAYS = 400;

const g = globalThis as unknown as { __lastPlay?: { key: string; at: number } | null };

const keyOf = (text: string) => text.toLowerCase().replace(/\s+/g, " ").trim();

function lastPlay(): { key: string; at: number } | null {
  if (g.__lastPlay === undefined) {
    const row = db().select().from(schema.plays).orderBy(desc(schema.plays.playedAt)).limit(1).get();
    g.__lastPlay = row ? { key: keyOf(row.text), at: row.playedAt.getTime() } : null;
  }
  return g.__lastPlay;
}

/** Logs a track if it differs from the last one logged. */
export function logPlay(
  track: { artist: string; title: string; text: string; album?: string },
  source: Play["source"],
  now = Date.now(),
) {
  const key = keyOf(track.text);
  if (!key || lastPlay()?.key === key) return;
  db()
    .insert(schema.plays)
    .values({ artist: track.artist, title: track.title, album: track.album ?? "", text: track.text, source, playedAt: new Date(now) })
    .run();
  g.__lastPlay = { key, at: now };
  // Occasional cleanup of very old rows.
  if (Math.random() < 0.01) {
    db().delete(schema.plays).where(lt(schema.plays.playedAt, new Date(now - KEEP_DAYS * 86_400_000))).run();
  }
}

/** Newest first. */
export function recentPlays(limit = 20): Play[] {
  return db().select().from(schema.plays).orderBy(desc(schema.plays.playedAt)).limit(limit).all();
}

/** One page of the playlist archive, newest first, optionally limited to [from, to). */
export function playsPage({ page = 1, perPage = 50, from, to }: { page?: number; perPage?: number; from?: Date; to?: Date }) {
  const where = and(from ? gte(schema.plays.playedAt, from) : undefined, to ? lt(schema.plays.playedAt, to) : undefined);
  const total = db().select({ n: count() }).from(schema.plays).where(where).get()?.n ?? 0;
  const items = db()
    .select()
    .from(schema.plays)
    .where(where)
    .orderBy(desc(schema.plays.playedAt))
    .limit(perPage)
    .offset((page - 1) * perPage)
    .all();
  return { items, total, pages: Math.max(1, Math.ceil(total / perPage)) };
}
