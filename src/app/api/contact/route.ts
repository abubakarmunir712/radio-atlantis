import { after } from "next/server";
import { db, schema } from "@/db";
import { clientIp, hashIp, parseJson, publicRoute } from "@/lib/api";
import { notifyContact } from "@/lib/mail";
import { rateLimit } from "@/lib/rate-limit";
import { contactInput } from "@/lib/validators";

export const POST = publicRoute(async (req) => {
  const ip = clientIp(req);
  const limit = rateLimit(`contact:${ip}`, 5, 60 * 60 * 1000);
  if (!limit.ok) {
    return Response.json({ error: "rate_limited" }, { status: 429, headers: { "Retry-After": String(limit.retryAfterSec) } });
  }
  const input = await parseJson(req, contactInput);
  // Honeypot filled in: pretend success so bots don't learn anything.
  if (input.website) return Response.json({ ok: true });

  const { website: _hp, ...msg } = input;
  void _hp;
  db().insert(schema.contactMessages).values({ ...msg, ipHash: hashIp(ip) }).run();
  after(() => notifyContact(msg));
  return Response.json({ ok: true });
});
