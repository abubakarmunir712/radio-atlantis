// Shared by proxy.ts and route handlers (no DB imports here).

const MUTATING = new Set(["POST", "PUT", "PATCH", "DELETE"]);

export function isMutating(method: string): boolean {
  return MUTATING.has(method.toUpperCase());
}

/**
 * CSRF defence for mutating requests: the Origin header must match the host
 * the request was sent to (or the configured SITE_URL). Browsers always send
 * Origin on cross-origin and same-origin POST/PUT/PATCH/DELETE fetches.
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
  return allowed.has(originHost);
}
