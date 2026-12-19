import { NextResponse, type NextRequest } from "next/server";
import { SESSION_COOKIE, unsignToken } from "@/lib/auth/token";
import { isMutating, isSameOrigin } from "@/lib/origin";
import { isPresetKey, PREVIEW_COOKIE } from "@/lib/presets";

// First line of defence only: verifies the cookie signature and the Origin.
// Every admin page/handler re-validates the session against the database.

function isProtected(pathname: string): boolean {
  if (pathname === "/admin/login") return false;
  return (
    pathname === "/admin" ||
    pathname.startsWith("/admin/") ||
    pathname.startsWith("/api/admin/") ||
    pathname.startsWith("/blog/preview/")
  );
}

function buildCsp(nonce: string): string {
  const dev = process.env.NODE_ENV !== "production";
  const https = (process.env.SITE_URL ?? "").startsWith("https://");
  return [
    "default-src 'self'",
    `script-src 'self' 'nonce-${nonce}' 'strict-dynamic'${dev ? " 'unsafe-eval'" : ""}`,
    // Inline style attributes are needed for text-align in rich content.
    "style-src 'self' 'unsafe-inline'",
    // Album art and DJ photos come from the radio server's host.
    "img-src 'self' data: blob: https:",
    // The stream URL is admin-configurable; allow any https origin for audio.
    `media-src 'self' https:${dev ? " http:" : ""}`,
    "font-src 'self' data:",
    `connect-src 'self'${dev ? " ws: wss:" : ""}`,
    "frame-src https://www.youtube-nocookie.com https://www.youtube.com https://player.vimeo.com",
    "object-src 'none'",
    "base-uri 'self'",
    "form-action 'self'",
    "frame-ancestors 'self'",
    ...(https ? ["upgrade-insecure-requests"] : []),
  ].join("; ");
}

export function proxy(req: NextRequest) {
  const { pathname } = req.nextUrl;
  const isApi = pathname.startsWith("/api/");

  if (isApi && isMutating(req.method) && !isSameOrigin(req)) {
    return NextResponse.json({ error: "Bad origin" }, { status: 403 });
  }

  if (isProtected(pathname) && !unsignToken(req.cookies.get(SESSION_COOKIE)?.value)) {
    if (isApi) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    const url = req.nextUrl.clone();
    url.pathname = "/admin/login";
    url.search = pathname === "/admin" ? "" : `?next=${encodeURIComponent(pathname)}`;
    return NextResponse.redirect(url);
  }

  if (isApi) return NextResponse.next();

  // Shareable design previews: ?design=sketch sets a preview cookie for this
  // browser only (visitors without it keep the live design); ?design=live clears it.
  const design = req.nextUrl.searchParams.get("design");
  if (design !== null) {
    const params = new URLSearchParams(req.nextUrl.search);
    params.delete("design");
    // Redirect to the public host the visitor used (behind a tunnel or reverse
    // proxy the server itself may only know localhost).
    const host = (req.headers.get("x-forwarded-host") ?? req.headers.get("host") ?? req.nextUrl.host).split(",")[0].trim();
    const proto = (req.headers.get("x-forwarded-proto") ?? req.nextUrl.protocol.replace(":", "")).split(",")[0].trim();
    const target = new URL(`${pathname}${params.size ? `?${params}` : ""}`, `${proto}://${host}`);
    const res = NextResponse.redirect(target, 307);
    if (isPresetKey(design)) {
      res.cookies.set(PREVIEW_COOKIE, design, { path: "/", maxAge: 60 * 60 * 24 * 30, sameSite: "lax" });
    } else {
      res.cookies.delete(PREVIEW_COOKIE);
    }
    return res;
  }

  const nonce = Buffer.from(crypto.randomUUID()).toString("base64");
  const csp = buildCsp(nonce);
  const requestHeaders = new Headers(req.headers);
  requestHeaders.set("x-nonce", nonce);
  requestHeaders.set("Content-Security-Policy", csp);
  const res = NextResponse.next({ request: { headers: requestHeaders } });
  res.headers.set("Content-Security-Policy", csp);
  if (isProtected(pathname) || pathname === "/admin/login") {
    res.headers.set("X-Robots-Tag", "noindex, nofollow");
    res.headers.set("Cache-Control", "no-store");
  }
  return res;
}

export const config = {
  matcher: [
    {
      source:
        "/((?!_next/static|_next/image|uploads/|favicon.ico|icon.svg|robots.txt|sitemap.xml|feed.xml).*)",
      missing: [{ type: "header", key: "next-router-prefetch" }],
    },
    // Prefetches of protected routes still need the auth check.
    "/admin/:path*",
    "/api/admin/:path*",
  ],
};
