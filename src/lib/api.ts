import { createHash } from "node:crypto";
import { z } from "zod";
import { getSessionUser, type SessionUser } from "@/lib/auth/session";
import { env } from "@/lib/env";
import { isMutating, isSameOrigin } from "@/lib/origin";

export class HttpError extends Error {
  constructor(
    public status: number,
    message: string,
    public details?: unknown,
  ) {
    super(message);
  }
}

export function jsonError(status: number, error: string, details?: unknown): Response {
  return Response.json({ error, ...(details ? { details } : {}) }, { status });
}

export function clientIp(req: Request): string {
  if (env().trustProxy) {
    const xff = req.headers.get("x-forwarded-for");
    if (xff) return xff.split(",")[0].trim();
    const real = req.headers.get("x-real-ip");
    if (real) return real.trim();
  }
  return "unknown";
}

export function hashIp(ip: string): string {
  return createHash("sha256").update(`${ip}:${process.env.SESSION_SECRET ?? ""}`).digest("hex").slice(0, 32);
}

export async function parseJson<T extends z.ZodType>(req: Request, schema: T): Promise<z.infer<T>> {
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    throw new HttpError(400, "Invalid JSON body");
  }
  const result = schema.safeParse(body);
  if (!result.success) throw new HttpError(422, "Validation failed", z.flattenError(result.error));
  return result.data;
}

export function parseId(raw: string): number {
  const id = Number(raw);
  if (!Number.isSafeInteger(id) || id <= 0) throw new HttpError(400, "Invalid id");
  return id;
}

function handleError(err: unknown): Response {
  if (err instanceof HttpError) return jsonError(err.status, err.message, err.details);
  if (err instanceof z.ZodError) return jsonError(422, "Validation failed", z.flattenError(err));
  console.error("[api]", err);
  return jsonError(500, "Internal server error");
}

type Ctx<P> = { params: Promise<P> };

/**
 * Wraps an /api/admin handler: verifies the session against the DB (the proxy
 * only checks the cookie signature) and enforces same-origin on mutations.
 */
export function adminRoute<P = Record<string, string>>(
  handler: (req: Request, ctx: { params: P; user: SessionUser }) => Promise<Response>,
) {
  return async (req: Request, ctx: Ctx<P>): Promise<Response> => {
    try {
      if (isMutating(req.method) && !isSameOrigin(req)) return jsonError(403, "Bad origin");
      const user = await getSessionUser();
      if (!user) return jsonError(401, "Unauthorized");
      return await handler(req, { params: await ctx.params, user });
    } catch (err) {
      return handleError(err);
    }
  };
}

/** Wraps a public handler with error handling (and the origin check for mutations). */
export function publicRoute<P = Record<string, string>>(
  handler: (req: Request, ctx: { params: P }) => Promise<Response>,
) {
  return async (req: Request, ctx: Ctx<P>): Promise<Response> => {
    try {
      if (isMutating(req.method) && !isSameOrigin(req)) return jsonError(403, "Bad origin");
      return await handler(req, { params: await ctx.params });
    } catch (err) {
      return handleError(err);
    }
  };
}
