import { getArt } from "@/lib/art";

export async function GET(_req: Request, ctx: RouteContext<"/api/now-playing/art/[key]">) {
  const { key } = await ctx.params;
  if (!/^[0-9a-f]{24}$/.test(key)) return new Response("Not found", { status: 404 });
  const img = await getArt(key);
  if (!img) return new Response("Not found", { status: 404, headers: { "Cache-Control": "public, max-age=60" } });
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
