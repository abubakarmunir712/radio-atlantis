import type { NextConfig } from "next";

// Security headers that don't depend on the request. The CSP is set per
// request in src/proxy.ts because it carries a nonce.
const securityHeaders = [
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "X-Frame-Options", value: "SAMEORIGIN" },
  { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
];

const nextConfig: NextConfig = {
  output: "standalone",
  poweredByHeader: false,
  // Extra hostnames allowed to use the dev server (e.g. a Cloudflare tunnel).
  // Comma-separated, no scheme/port, wildcards allowed: "*.trycloudflare.com".
  allowedDevOrigins: (process.env.ALLOWED_DEV_ORIGINS ?? "")
    .split(",")
    .map((h) => h.trim())
    .filter(Boolean),
  // Every CMS-backed page reads SQLite at request time; there is nothing to
  // prerender at build time (the DB does not exist inside the Docker build).
  cacheComponents: false,
  serverExternalPackages: ["better-sqlite3", "sharp", "@node-rs/argon2"],
  // Migrations are read at runtime (see src/db/index.ts); make sure they ship.
  outputFileTracingIncludes: { "/**": ["./drizzle/**"] },
  images: {
    // Uploads are already resized to WebP by sharp on upload, and album art
    // comes from arbitrary upstream hosts, so we skip the runtime optimizer.
    unoptimized: true,
  },
  async headers() {
    return [{ source: "/:path*", headers: securityHeaders }];
  },
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
