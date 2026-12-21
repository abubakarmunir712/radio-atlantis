import path from "node:path";
import { z } from "zod";

const schema = z.object({
  NODE_ENV: z.enum(["development", "production", "test"]).default("development"),
  SITE_URL: z.url().default("http://localhost:3000"),
  DATA_DIR: z.string().default("./data"),
  UPLOAD_DIR: z.string().default(""),
  SESSION_SECRET: z.string().default(""),
  ADMIN_EMAIL: z.string().default(""),
  ADMIN_PASSWORD: z.string().default(""),
  SONIC_INFO_URL: z.string().default(""),
  STREAM_URL: z.string().default(""),
  TRUST_PROXY: z.enum(["0", "1", "true", "false"]).default("1"),
  COVER_LOOKUP: z.enum(["itunes", "off"]).default("itunes"),
  // Shared secret for RadioDJ pushing now-playing data (empty disables it).
  RADIODJ_TOKEN: z.string().default(""),
  SMTP_HOST: z.string().default(""),
  SMTP_PORT: z.coerce.number().int().default(587),
  SMTP_SECURE: z.enum(["0", "1", "true", "false"]).default("0"),
  SMTP_USER: z.string().default(""),
  SMTP_PASS: z.string().default(""),
  SMTP_FROM: z.string().default(""),
  CONTACT_TO: z.string().default(""),
});

type Env = z.infer<typeof schema> & {
  dataDir: string;
  uploadDir: string;
  dbPath: string;
  trustProxy: boolean;
  smtpSecure: boolean;
};

let cached: Env | undefined;

/** Server-only environment. Parsed lazily so `next build` never needs secrets. */
export function env(): Env {
  if (cached) return cached;
  const parsed = schema.parse(process.env);
  // Runtime-only paths: the ignore comments keep the build tracer from bundling the whole project.
  const dataDir = path.resolve(/*turbopackIgnore: true*/ parsed.DATA_DIR);
  cached = {
    ...parsed,
    SITE_URL: parsed.SITE_URL.replace(/\/+$/, ""),
    dataDir,
    uploadDir: path.resolve(/*turbopackIgnore: true*/ parsed.UPLOAD_DIR || path.join(dataDir, "uploads")),
    dbPath: path.join(/*turbopackIgnore: true*/ dataDir, "radio.db"),
    trustProxy: parsed.TRUST_PROXY === "1" || parsed.TRUST_PROXY === "true",
    smtpSecure: parsed.SMTP_SECURE === "1" || parsed.SMTP_SECURE === "true",
  };
  return cached;
}

export function siteUrl(pathname = "/"): string {
  return env().SITE_URL + (pathname.startsWith("/") ? pathname : `/${pathname}`);
}
