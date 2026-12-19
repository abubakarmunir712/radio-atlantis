import { and, desc, lt, or, sql } from "drizzle-orm";
import { z } from "zod";
import { db, schema } from "@/db";
import { adminRoute, HttpError } from "@/lib/api";
import { detectImageType, MAX_UPLOAD_BYTES, newKeys, processImage } from "@/lib/images";
import { toMediaView } from "@/lib/queries/media";
import { storage } from "@/lib/storage";

const PAGE = 40;

const listQuery = z.object({
  q: z.string().trim().max(100).optional(),
  before: z.coerce.number().int().positive().optional(),
});

export const GET = adminRoute(async (req) => {
  const { q, before } = listQuery.parse(Object.fromEntries(new URL(req.url).searchParams));
  const conds = [];
  if (q) {
    const pattern = `%${q.replace(/[%_\\]/g, (c) => `\\${c}`)}%`;
    conds.push(
      or(
        sql`${schema.media.originalName} LIKE ${pattern} ESCAPE '\\'`,
        sql`${schema.media.alt} LIKE ${pattern} ESCAPE '\\'`,
      ),
    );
  }
  if (before) conds.push(lt(schema.media.id, before));
  const rows = db()
    .select()
    .from(schema.media)
    .where(conds.length ? and(...conds) : undefined)
    .orderBy(desc(schema.media.id))
    .limit(PAGE + 1)
    .all();
  const items = rows.slice(0, PAGE).map(toMediaView);
  return Response.json({ items, nextBefore: rows.length > PAGE ? items[items.length - 1].id : null });
});

const altSchema = z.string().trim().max(300).default("");

export const POST = adminRoute(async (req) => {
  const len = Number(req.headers.get("content-length") ?? 0);
  if (len > MAX_UPLOAD_BYTES + 64 * 1024) throw new HttpError(413, "File too large (max 8 MB)");

  let form: FormData;
  try {
    form = await req.formData();
  } catch {
    throw new HttpError(400, "Expected multipart/form-data");
  }
  const file = form.get("file");
  if (!(file instanceof File)) throw new HttpError(400, "No file provided");
  if (file.size === 0) throw new HttpError(400, "Empty file");
  if (file.size > MAX_UPLOAD_BYTES) throw new HttpError(413, "File too large (max 8 MB)");
  const alt = altSchema.parse(form.get("alt") ?? undefined);

  const buf = Buffer.from(await file.arrayBuffer());
  const type = detectImageType(buf);
  if (!type) throw new HttpError(415, "Unsupported file type. Use JPEG, PNG, WebP or GIF.");

  let processed;
  try {
    processed = await processImage(buf, type);
  } catch (err) {
    console.warn("[media] processing failed:", (err as Error).message);
    throw new HttpError(422, "Could not process this image");
  }

  const { key, thumbKey } = newKeys(processed.main.ext);
  const s = storage();
  await s.put(key, processed.main.buf, { contentType: processed.main.mime });
  await s.put(thumbKey, processed.thumb.buf, { contentType: "image/webp" });

  const originalName = file.name.replace(/[^\w.\- ]+/g, "_").slice(0, 200) || "upload";
  try {
    const row = db()
      .insert(schema.media)
      .values({
        key,
        thumbKey,
        originalName,
        mime: processed.main.mime,
        width: processed.main.width,
        height: processed.main.height,
        size: processed.main.buf.length,
        alt,
      })
      .returning()
      .get();
    return Response.json(toMediaView(row), { status: 201 });
  } catch (err) {
    await Promise.all([s.delete(key), s.delete(thumbKey)]);
    throw err;
  }
});
