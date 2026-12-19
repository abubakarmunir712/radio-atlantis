import { createHmac, randomBytes, timingSafeEqual, createHash } from "node:crypto";

// Shared by proxy.ts and server code. Keep this file free of DB imports so the
// proxy can verify cookie signatures without opening SQLite.

export const SESSION_COOKIE = "radio_session";
export const SESSION_TTL_MS = 1000 * 60 * 60 * 24 * 14; // 14 days

const DEV_SECRET = "dev-only-insecure-session-secret-change-me-please";
let warned = false;

function secret(): string {
  const s = process.env.SESSION_SECRET ?? "";
  if (s.length >= 32) return s;
  if (process.env.NODE_ENV === "production") {
    throw new Error("SESSION_SECRET must be set to at least 32 characters in production.");
  }
  if (!warned) {
    console.warn("[auth] SESSION_SECRET missing or short; using an insecure development secret.");
    warned = true;
  }
  return DEV_SECRET;
}

function mac(value: string): string {
  return createHmac("sha256", secret()).update(value).digest("base64url");
}

export function newToken(): string {
  return randomBytes(32).toString("base64url");
}

export function hashToken(token: string): string {
  return createHash("sha256").update(token).digest("hex");
}

export function signToken(token: string): string {
  return `${token}.${mac(token)}`;
}

/** Returns the raw token if the signature is valid, otherwise null. */
export function unsignToken(value: string | undefined | null): string | null {
  if (!value) return null;
  const dot = value.lastIndexOf(".");
  if (dot <= 0) return null;
  const token = value.slice(0, dot);
  const given = Buffer.from(value.slice(dot + 1));
  const expected = Buffer.from(mac(token));
  if (given.length !== expected.length || !timingSafeEqual(given, expected)) return null;
  return token;
}

export function cookieSecure(): boolean {
  return (process.env.SITE_URL ?? "").startsWith("https://");
}
