import { eq } from "drizzle-orm";
import { db, schema } from "@/db";
import { adminRoute, parseId, parseJson } from "@/lib/api";
import { saveDj } from "@/lib/djs";
import { djInput } from "@/lib/validators";

export const PUT = adminRoute<{ id: string }>(async (req, { params }) => {
  return Response.json(saveDj(parseId(params.id), await parseJson(req, djInput)));
});

export const DELETE = adminRoute<{ id: string }>(async (_req, { params }) => {
  db().delete(schema.djs).where(eq(schema.djs.id, parseId(params.id))).run();
  return Response.json({ ok: true });
});
