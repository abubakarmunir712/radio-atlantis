import { eq } from "drizzle-orm";
import { z } from "zod";
import { db, schema } from "@/db";
import { clientIp, HttpError, jsonError, parseJson, publicRoute } from "@/lib/api";
import { dummyHash, verifyPassword } from "@/lib/auth/password";
import { createSession } from "@/lib/auth/session";
import { rateLimit, resetRateLimit } from "@/lib/rate-limit";

const body = z.object({
  email: z.string().trim().toLowerCase().max(200),
  password: z.string().min(1).max(500),
});

const WINDOW = 15 * 60 * 1000;

export const POST = publicRoute(async (req) => {
  const ip = clientIp(req);
  const ipKey = `login:ip:${ip}`;
  const ipLimit = rateLimit(ipKey, 10, WINDOW);
  if (!ipLimit.ok) {
    return Response.json(
      { error: "rate_limited", retryAfter: ipLimit.retryAfterSec },
      { status: 429, headers: { "Retry-After": String(ipLimit.retryAfterSec) } },
    );
  }

  const { email, password } = await parseJson(req, body);
  const emailLimit = rateLimit(`login:email:${email}`, 10, WINDOW);
  if (!emailLimit.ok) {
    return Response.json({ error: "rate_limited", retryAfter: emailLimit.retryAfterSec }, { status: 429 });
  }

  const user = db().select().from(schema.users).where(eq(schema.users.email, email)).get();
  // Always run a verify so response time doesn't reveal whether the email exists.
  const ok = await verifyPassword(user?.passwordHash ?? dummyHash(), password);
  if (!user || !ok) throw new HttpError(401, "invalid_credentials");

  resetRateLimit(ipKey);
  resetRateLimit(`login:email:${email}`);
  await createSession(user.id);
  return Response.json({ ok: true });
});

export function GET() {
  return jsonError(405, "Method not allowed");
}
