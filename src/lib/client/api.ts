"use client";

export class ApiError extends Error {
  constructor(
    public status: number,
    message: string,
    public data?: Record<string, unknown>,
  ) {
    super(message);
  }
}

/** JSON fetch helper for admin/client code. Throws ApiError with the server's message. */
export async function api<T = unknown>(
  url: string,
  opts: { method?: string; body?: unknown; signal?: AbortSignal } = {},
): Promise<T> {
  const res = await fetch(url, {
    method: opts.method ?? (opts.body === undefined ? "GET" : "POST"),
    headers: opts.body === undefined ? undefined : { "Content-Type": "application/json" },
    body: opts.body === undefined ? undefined : JSON.stringify(opts.body),
    signal: opts.signal,
    credentials: "same-origin",
  });
  const text = await res.text();
  let data: Record<string, unknown> = {};
  try {
    data = text ? JSON.parse(text) : {};
  } catch {}
  if (!res.ok) {
    if (res.status === 401 && typeof window !== "undefined" && location.pathname.startsWith("/admin")) {
      // eslint-disable-next-line @next/next/no-location-assign-relative-destination -- session expired, hard redirect
      location.href = `/admin/login?next=${encodeURIComponent(location.pathname)}`;
    }
    throw new ApiError(res.status, typeof data.error === "string" ? data.error : res.statusText, data);
  }
  return data as T;
}

/** First field error from a zod flattenError() payload, if any. */
export function fieldErrors(err: unknown): Record<string, string> {
  if (!(err instanceof ApiError)) return {};
  const details = err.data?.details as { fieldErrors?: Record<string, string[]> } | undefined;
  const out: Record<string, string> = {};
  for (const [k, v] of Object.entries(details?.fieldErrors ?? {})) if (v?.[0]) out[k] = v[0];
  return out;
}
