import { and, eq, ne } from "drizzle-orm";
import type { z } from "zod";
import { db, schema } from "@/db";
import { HttpError } from "@/lib/api";
import { sanitizeContent } from "@/lib/sanitize";
import type { pageInput } from "@/lib/validators";

export function savePage(id: number | null, input: z.infer<typeof pageInput>) {
  const d = db();
  const clash = d
    .select({ id: schema.pages.id })
    .from(schema.pages)
    .where(id ? and(eq(schema.pages.slug, input.slug), ne(schema.pages.id, id)) : eq(schema.pages.slug, input.slug))
    .get();
  if (clash) throw new HttpError(409, "slug_taken", { fieldErrors: { slug: ["slug_taken"] } });
  const values = { ...input, contentHtml: sanitizeContent(input.contentHtml) };
  if (id) {
    const row = d.update(schema.pages).set({ ...values, updatedAt: new Date() }).where(eq(schema.pages.id, id)).returning().get();
    if (!row) throw new HttpError(404, "Not found");
    return row;
  }
  return d.insert(schema.pages).values(values).returning().get();
}
