import { eq, sql } from "drizzle-orm";
import { z } from "zod";
import { db, schema } from "@/db";
import { adminRoute, HttpError, parseId, parseJson } from "@/lib/api";
import { toMediaView } from "@/lib/queries/media";
import { findMediaUsage } from "@/lib/queries/media-usage";
import { storage } from "@/lib/storage";

function load(id: number) {
  const m = db().select().from(schema.media).where(eq(schema.media.id, id)).get();
  if (!m) throw new HttpError(404, "Not found");
  return m;
}

export const GET = adminRoute<{ id: string }>(async (_req, { params }) => {
  const m = load(parseId(params.id));
  return Response.json({ ...toMediaView(m), usage: findMediaUsage(m) });
});

const patch = z.object({
  alt: z.string().trim().max(300).optional(),
  caption: z.string().trim().max(500).optional(),
});

export const PATCH = adminRoute<{ id: string }>(async (req, { params }) => {
  const id = parseId(params.id);
  load(id);
  const body = await parseJson(req, patch);
  const row = db()
    .update(schema.media)
    .set({ ...body, updatedAt: sql`(unixepoch() * 1000)` })
    .where(eq(schema.media.id, id))
    .returning()
    .get();
  return Response.json(toMediaView(row));
});

export const DELETE = adminRoute<{ id: string }>(async (req, { params }) => {
  const m = load(parseId(params.id));
  const force = new URL(req.url).searchParams.get("force") === "1";
  const usage = findMediaUsage(m);
  if (usage.length && !force) {
    return Response.json({ error: "in_use", usage }, { status: 409 });
  }
  db().delete(schema.media).where(eq(schema.media.id, m.id)).run();
  const s = storage();
  await Promise.all([s.delete(m.key), m.thumbKey ? s.delete(m.thumbKey) : null]);
  return Response.json({ ok: true });
});
