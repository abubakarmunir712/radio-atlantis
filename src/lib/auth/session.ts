import { and, eq, gt, lt, ne } from "drizzle-orm";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { db, schema } from "@/db";
import {
  SESSION_COOKIE,
  SESSION_TTL_MS,
  cookieSecure,
  hashToken,
  newToken,
  signToken,
  unsignToken,
} from "./token";

export type SessionUser = { id: number; email: string; sessionId: string };

export async function createSession(userId: number): Promise<void> {
  const token = newToken();
  const expiresAt = new Date(Date.now() + SESSION_TTL_MS);
  const d = db();
  // Opportunistic cleanup of expired sessions.
  d.delete(schema.sessions).where(lt(schema.sessions.expiresAt, new Date())).run();
  d.insert(schema.sessions).values({ id: hashToken(token), userId, expiresAt }).run();

  const jar = await cookies();
  jar.set(SESSION_COOKIE, signToken(token), {
    httpOnly: true,
    secure: cookieSecure(),
    sameSite: "lax",
    path: "/",
    expires: expiresAt,
  });
}

/** Validates the signed cookie against the sessions table. */
export async function getSessionUser(): Promise<SessionUser | null> {
  const jar = await cookies();
  const token = unsignToken(jar.get(SESSION_COOKIE)?.value);
  if (!token) return null;
  const id = hashToken(token);
  const row = db()
    .select({ id: schema.users.id, email: schema.users.email })
    .from(schema.sessions)
    .innerJoin(schema.users, eq(schema.users.id, schema.sessions.userId))
    .where(and(eq(schema.sessions.id, id), gt(schema.sessions.expiresAt, new Date())))
    .get();
  return row ? { ...row, sessionId: id } : null;
}

/** For admin server components: redirects to the login page when signed out. */
export async function requireAdmin(): Promise<SessionUser> {
  const user = await getSessionUser();
  if (!user) redirect("/admin/login");
  return user;
}

export async function destroySession(): Promise<void> {
  const jar = await cookies();
  const token = unsignToken(jar.get(SESSION_COOKIE)?.value);
  if (token) db().delete(schema.sessions).where(eq(schema.sessions.id, hashToken(token))).run();
  jar.delete(SESSION_COOKIE);
}

/** Revoke every session for the user except the current one (after a password change). */
export function revokeOtherSessions(userId: number, keepSessionId: string): void {
  db()
    .delete(schema.sessions)
    .where(and(eq(schema.sessions.userId, userId), ne(schema.sessions.id, keepSessionId)))
    .run();
}
