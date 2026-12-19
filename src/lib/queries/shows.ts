import { asc } from "drizzle-orm";
import { db, schema } from "@/db";
import type { Show } from "@/db/schema";
import { listDjs, type DjView } from "./djs";

export type ShowView = Show & { dj: Pick<DjView, "id" | "name" | "slug"> | null };

export function listShows(): ShowView[] {
  const rows = db().select().from(schema.shows).orderBy(asc(schema.shows.day), asc(schema.shows.startTime)).all();
  const djs = new Map(listDjs({ activeOnly: false }).map((d) => [d.id, d]));
  return rows.map((r) => {
    const dj = r.djId ? djs.get(r.djId) : undefined;
    return { ...r, dj: dj ? { id: dj.id, name: dj.name, slug: dj.slug } : null };
  });
}
