import { getNowPlayingPayload } from "@/lib/now-playing";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const data = await getNowPlayingPayload();
    return Response.json(data, {
      headers: { "Cache-Control": "public, max-age=5, stale-while-revalidate=10" },
    });
  } catch (err) {
    console.error("[now-playing]", err);
    return Response.json({ error: "unavailable" }, { status: 503, headers: { "Cache-Control": "no-store" } });
  }
}
