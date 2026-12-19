import { eq, sql } from "drizzle-orm";
import { z } from "zod";
import { db, schema } from "@/db";
import { adminRoute, HttpError, parseJson } from "@/lib/api";
import { hashPassword, verifyPassword } from "@/lib/auth/password";
import { revokeOtherSessions } from "@/lib/auth/session";
import { rateLimit } from "@/lib/rate-limit";

const body = z.object({
  currentPassword: z.string().min(1).max(500),
  newPassword: z.string().min(10).max(500),
});

export const POST = adminRoute(async (req, { user }) => {
  if (!rateLimit(`pwchange:${user.id}`, 5, 15 * 60 * 1000).ok) throw new HttpError(429, "Too many attempts");
  const { currentPassword, newPassword } = await parseJson(req, body);
  const row = db().select().from(schema.users).where(eq(schema.users.id, user.id)).get();
  if (!row || !(await verifyPassword(row.passwordHash, currentPassword))) {
    throw new HttpError(400, "wrong_current_password");
  }
  db()
    .update(schema.users)
    .set({ passwordHash: hashPassword(newPassword), updatedAt: sql`(unixepoch() * 1000)` })
    .where(eq(schema.users.id, user.id))
    .run();
  revokeOtherSessions(user.id, user.sessionId);
  return Response.json({ ok: true });
});
