import { eq } from "drizzle-orm";
import { db, schema } from "@/db";
import { adminRoute, HttpError, parseId, parseJson } from "@/lib/api";
import { postInput } from "@/lib/posts";
import { sanitizeContent } from "@/lib/sanitize";

// Stores an unsaved-edits snapshot for a published post without touching the
// live content. Drafts are autosaved by a normal PUT instead.
export const PUT = adminRoute<{ id: string }>(async (req, { params }) => {
  const id = parseId(params.id);
  const input = await parseJson(req, postInput);
  const snapshot = JSON.stringify({ ...input, contentHtml: sanitizeContent(input.contentHtml) });
  const res = db()
    .update(schema.posts)
    .set({ autosave: snapshot, autosavedAt: new Date() })
    .where(eq(schema.posts.id, id))
    .run();
  if (res.changes === 0) throw new HttpError(404, "Not found");
  return Response.json({ ok: true, at: Date.now() });
});

export const DELETE = adminRoute<{ id: string }>(async (_req, { params }) => {
  db().update(schema.posts).set({ autosave: null, autosavedAt: null }).where(eq(schema.posts.id, parseId(params.id))).run();
  return Response.json({ ok: true });
});
