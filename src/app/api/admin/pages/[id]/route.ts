import { eq } from "drizzle-orm";
import { db, schema } from "@/db";
import { adminRoute, parseId, parseJson } from "@/lib/api";
import { savePage } from "@/lib/pages";
import { pageInput } from "@/lib/validators";

export const PUT = adminRoute<{ id: string }>(async (req, { params }) =>
  Response.json(savePage(parseId(params.id), await parseJson(req, pageInput))),
);

export const DELETE = adminRoute<{ id: string }>(async (_req, { params }) => {
  db().delete(schema.pages).where(eq(schema.pages.id, parseId(params.id))).run();
  return Response.json({ ok: true });
});
