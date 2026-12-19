import { inArray } from "drizzle-orm";
import { db, schema } from "@/db";
import type { Media } from "@/db/schema";
import { storage } from "@/lib/storage";

export type MediaView = {
  id: number;
  url: string;
  thumbUrl: string;
  width: number;
  height: number;
  alt: string;
  caption: string;
  originalName: string;
  mime: string;
  size: number;
  createdAt: number;
};

export function toMediaView(m: Media): MediaView {
  const s = storage();
  return {
    id: m.id,
    url: s.url(m.key),
    thumbUrl: s.url(m.thumbKey ?? m.key),
    width: m.width,
    height: m.height,
    alt: m.alt,
    caption: m.caption,
    originalName: m.originalName,
    mime: m.mime,
    size: m.size,
    createdAt: m.createdAt.getTime(),
  };
}

/** Batch-load media by id (avoids N+1 when rendering lists). */
export function mediaByIds(ids: (number | null | undefined)[]): Map<number, MediaView> {
  const unique = [...new Set(ids.filter((x): x is number => typeof x === "number"))];
  if (!unique.length) return new Map();
  const rows = db().select().from(schema.media).where(inArray(schema.media.id, unique)).all();
  return new Map(rows.map((r) => [r.id, toMediaView(r)]));
}

export function mediaById(id: number | null | undefined): MediaView | null {
  if (!id) return null;
  return mediaByIds([id]).get(id) ?? null;
}
