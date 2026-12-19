import { eq } from "drizzle-orm";
import { z } from "zod";
import { db, schema } from "@/db";
import { adminRoute, parseId, parseJson } from "@/lib/api";

export const PATCH = adminRoute<{ id: string }>(async (req, { params }) => {
  const { read } = await parseJson(req, z.object({ read: z.boolean() }));
  db().update(schema.contactMessages).set({ read }).where(eq(schema.contactMessages.id, parseId(params.id))).run();
  return Response.json({ ok: true });
});

export const DELETE = adminRoute<{ id: string }>(async (_req, { params }) => {
  db().delete(schema.contactMessages).where(eq(schema.contactMessages.id, parseId(params.id))).run();
  return Response.json({ ok: true });
});
