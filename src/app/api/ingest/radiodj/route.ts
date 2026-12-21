import { clientIp, HttpError, jsonError, parseJson } from "@/lib/api";
import { invalidateNowPlaying } from "@/lib/now-playing";
import { applyPush, pushInput, validToken } from "@/lib/radiodj";
import { rateLimit } from "@/lib/rate-limit";
import { env } from "@/lib/env";

export const dynamic = "force-dynamic";

// RadioDJ → website. Two ways to call it (see deploy/radiodj/README.md):
//  - POST JSON from the sync script, with "Authorization: Bearer <RADIODJ_TOKEN>":
//      { current: {artist,title,album,cover?}, upNext: [...], added: [...] }
//  - GET from RadioDJ's "Now Playing Info" plugin (current track only):
//      /api/ingest/radiodj?token=...&artist=$artist$&title=$title$&album=$album$

function guard(req: Request, token: string | null): Response | null {
  if (!env().RADIODJ_TOKEN) return jsonError(404, "Not found");
  if (!rateLimit(`radiodj:${clientIp(req)}`, 120, 60_000).ok) return jsonError(429, "Too many requests");
  if (!validToken(token)) return jsonError(401, "Unauthorized");
  return null;
}

function done() {
  invalidateNowPlaying();
  return Response.json({ ok: true }, { headers: { "Cache-Control": "no-store" } });
}

export async function POST(req: Request) {
  const auth = req.headers.get("authorization") ?? "";
  const denied = guard(req, auth.startsWith("Bearer ") ? auth.slice(7).trim() : null);
  if (denied) return denied;
  try {
    applyPush(await parseJson(req, pushInput));
  } catch (err) {
    if (err instanceof HttpError) return jsonError(err.status, err.message, err.details);
    throw err;
  }
  return done();
}

export async function GET(req: Request) {
  const q = new URL(req.url).searchParams;
  const denied = guard(req, q.get("token"));
  if (denied) return denied;
  const parsed = pushInput.safeParse({
    current: { artist: q.get("artist") ?? "", title: q.get("title") ?? "", album: q.get("album") ?? "" },
  });
  if (!parsed.success) return jsonError(422, "Validation failed");
  applyPush(parsed.data);
  return done();
}
