// Shared by proxy.ts and route handlers (no DB imports here).

const MUTATING = new Set(["POST", "PUT", "PATCH", "DELETE"]);

export function isMutating(method: string): boolean {
  return MUTATING.has(method.toUpperCase());
}

/**
 * CSRF defence for mutating requests: the Origin header must match the host
 * the request was sent to (or the configured SITE_URL). Browsers always send
 * Origin on cross-origin and same-origin POST/PUT/PATCH/DELETE fetches.
 * Extra trusted origins can be listed in ALLOWED_ORIGINS (comma-separated).
 */
export function isSameOrigin(req: Request): boolean {
  const origin = req.headers.get("origin");
  if (!origin) return false;
  let originHost: string;
  try {
    originHost = new URL(origin).host;
  } catch {
    return false;
  }
  const allowed = new Set<string>();
  const host = req.headers.get("x-forwarded-host") ?? req.headers.get("host");
  if (host) allowed.add(host.split(",")[0].trim());
  try {
    if (process.env.SITE_URL) allowed.add(new URL(process.env.SITE_URL).host);
  } catch {}
  if (allowed.has(originHost)) return true;
  // Additional trusted origins, e.g. a dev tunnel or a second domain.
  // Entries are hosts or URLs; "*.example.com" matches exactly one subdomain level.
  for (const entry of (process.env.ALLOWED_ORIGINS ?? "").split(",")) {
    const v = entry.trim();
    if (!v) continue;
    let host = v;
    try {
      if (v.includes("://")) host = new URL(v).host;
    } catch {
      continue;
    }
    if (host === originHost) return true;
    if (host.startsWith("*.")) {
      const suffix = host.slice(1); // ".example.com"
      const sub = originHost.slice(0, -suffix.length);
      if (originHost.endsWith(suffix) && sub && !sub.includes(".")) return true;
    }
  }
  return false;
}
