import { asc, eq } from "drizzle-orm";
import { db, schema } from "@/db";
import type { Dj } from "@/db/schema";
import { mediaByIds, type MediaView } from "./media";

export type DjView = Dj & { photo: MediaView | null };

export function listDjs({ activeOnly = true } = {}): DjView[] {
  const q = db().select().from(schema.djs);
  const rows = (activeOnly ? q.where(eq(schema.djs.active, true)) : q)
    .orderBy(asc(schema.djs.sortOrder), asc(schema.djs.name))
    .all();
  const photos = mediaByIds(rows.map((r) => r.photoMediaId));
  return rows.map((r) => ({ ...r, photo: r.photoMediaId ? (photos.get(r.photoMediaId) ?? null) : null }));
}

/** Match SonicPanel's live `djusername` to a team member (by Sonic username, then name). */
export function findLiveDj(name: string): { name: string; slug: string; photo: string | null } | null {
  const needle = name.trim().toLowerCase();
  if (!needle) return null;
  const dj = listDjs().find(
    (d) => d.sonicUsername.trim().toLowerCase() === needle || d.name.trim().toLowerCase() === needle,
  );
  return dj ? { name: dj.name, slug: dj.slug, photo: dj.photo?.thumbUrl ?? null } : null;
}
