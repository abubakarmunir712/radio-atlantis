import { and, eq, max, ne } from "drizzle-orm";
import type { z } from "zod";
import { db, schema } from "@/db";
import { HttpError } from "@/lib/api";
import { slugify } from "@/lib/slug";
import type { djInput } from "@/lib/validators";

export function saveDj(id: number | null, input: z.infer<typeof djInput>) {
  const d = db();
  const base = input.slug || slugify(input.name) || "dj";
  const taken = (s: string) =>
    !!d
      .select({ id: schema.djs.id })
      .from(schema.djs)
      .where(id ? and(eq(schema.djs.slug, s), ne(schema.djs.id, id)) : eq(schema.djs.slug, s))
      .get();
  let slug = base;
  if (input.slug && taken(slug)) throw new HttpError(409, "slug_taken", { fieldErrors: { slug: ["slug_taken"] } });
  for (let i = 2; taken(slug); i++) slug = `${base}-${i}`;
  const socials = Object.fromEntries(Object.entries(input.socials).filter(([, v]) => v));
  const values = { ...input, slug, socials };

  if (id) {
    const row = d.update(schema.djs).set({ ...values, updatedAt: new Date() }).where(eq(schema.djs.id, id)).returning().get();
    if (!row) throw new HttpError(404, "Not found");
    return row;
  }
  const [{ m }] = d.select({ m: max(schema.djs.sortOrder) }).from(schema.djs).all();
  return d.insert(schema.djs).values({ ...values, sortOrder: (m ?? -1) + 1 }).returning().get();
}
