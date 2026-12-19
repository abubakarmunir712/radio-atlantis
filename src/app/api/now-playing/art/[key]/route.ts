import { ART_SIZES, getArt, type ArtSize } from "@/lib/art";

export async function GET(req: Request, ctx: RouteContext<"/api/now-playing/art/[key]">) {
  const { key } = await ctx.params;
  if (!/^[0-9a-f]{24}$/.test(key)) return new Response("Not found", { status: 404 });
  const w = Number(new URL(req.url).searchParams.get("w") ?? 400);
  const size: ArtSize = (ART_SIZES as readonly number[]).includes(w) ? (w as ArtSize) : 400;
  // Don't hold the request while a slow upstream download finishes; the client retries.
  const img = await Promise.race([getArt(key, size), new Promise<null>((r) => setTimeout(() => r(null), 4000))]);
  if (!img) return new Response("Not ready", { status: 404, headers: { "Cache-Control": "no-store" } });
  return new Response(new Uint8Array(img), {
    headers: {
      "Content-Type": "image/webp",
      "Content-Length": String(img.length),
      // The key includes the track, so the content behind a key never changes.
      "Cache-Control": "public, max-age=86400, immutable",
      "X-Content-Type-Options": "nosniff",
    },
  });
}
