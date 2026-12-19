import { eq } from "drizzle-orm";
import { db, schema } from "@/db";
import { adminRoute, HttpError, parseId, parseJson } from "@/lib/api";
import { showInput } from "@/lib/validators";

export const PUT = adminRoute<{ id: string }>(async (req, { params }) => {
  const input = await parseJson(req, showInput);
  const row = db()
    .update(schema.shows)
    .set({ ...input, updatedAt: new Date() })
    .where(eq(schema.shows.id, parseId(params.id)))
    .returning()
    .get();
  if (!row) throw new HttpError(404, "Not found");
  return Response.json(row);
});

export const DELETE = adminRoute<{ id: string }>(async (_req, { params }) => {
  db().delete(schema.shows).where(eq(schema.shows.id, parseId(params.id))).run();
  return Response.json({ ok: true });
});
