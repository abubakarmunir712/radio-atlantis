import { NextResponse, type NextRequest } from "next/server";
import { SESSION_COOKIE, unsignToken } from "@/lib/auth/token";
import { isMutating, isSameOrigin } from "@/lib/origin";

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

  // /api/ingest/* is called by software outside the browser (RadioDJ) and is
  // authenticated by a token, not cookies, so there is no CSRF to defend.
  const isIngest = pathname.startsWith("/api/ingest/");
  if (isApi && !isIngest && isMutating(req.method) && !isSameOrigin(req)) {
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
