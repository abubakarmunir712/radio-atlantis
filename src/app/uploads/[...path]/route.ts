import { KEY_PATTERN, storage } from "@/lib/storage";

const TYPES: Record<string, string> = { webp: "image/webp", gif: "image/gif" };

// Serves runtime uploads from UPLOAD_DIR (never from /public). Keys contain a
// random UUID and are never overwritten, so they can be cached forever.
export async function GET(_req: Request, ctx: RouteContext<"/uploads/[...path]">) {
  const { path } = await ctx.params;
  const key = path.join("/");
  // Strict allowlist pattern: no "..", no encoded separators, no odd extensions.
  if (!KEY_PATTERN.test(key)) return new Response("Not found", { status: 404 });

  const obj = await storage().get?.(key);
  if (!obj) return new Response("Not found", { status: 404 });

  const ext = key.slice(key.lastIndexOf(".") + 1);
  return new Response(obj.stream, {
    headers: {
      "Content-Type": TYPES[ext] ?? "application/octet-stream",
      "Content-Length": String(obj.size),
      "Cache-Control": "public, max-age=31536000, immutable",
      "Last-Modified": obj.mtime.toUTCString(),
      "X-Content-Type-Options": "nosniff",
      "Content-Security-Policy": "default-src 'none'; sandbox",
    },
  });
}
