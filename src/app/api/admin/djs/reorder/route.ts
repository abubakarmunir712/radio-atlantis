import { eq } from "drizzle-orm";
import { z } from "zod";
import { db, schema } from "@/db";
import { adminRoute, parseJson } from "@/lib/api";

const body = z.object({ ids: z.array(z.number().int().positive()).max(500) });

export const POST = adminRoute(async (req) => {
  const { ids } = await parseJson(req, body);
  db().transaction((tx) => {
    ids.forEach((id, i) => tx.update(schema.djs).set({ sortOrder: i }).where(eq(schema.djs.id, id)).run());
  });
  return Response.json({ ok: true });
});
