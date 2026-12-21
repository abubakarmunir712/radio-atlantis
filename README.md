# Radio Atlantis — website & CMS

Public website + CMS for an internet radio station whose audio runs on SonicPanel (Shoutcast/Icecast) on a separate server. This app is only the frontend and admin panel; it never touches the audio server's controls.

**Stack:** Next.js 16 (App Router) · TypeScript · Tailwind CSS 4 · SQLite (better-sqlite3 + Drizzle ORM) · zod · sharp · Tiptap · sanitize-html · argon2.

## Features

- **Persistent player** in the root layout: keeps playing across page navigation. It has play/pause, volume/mute, loading/error states and auto-reconnect with backoff plus a stall watchdog. The stream URL gets a cache-busting param on each play (`preload="none"`), and the MediaSession API provides lock-screen controls and metadata.
- **Now playing**: album art (also on every history row; missing covers are looked up via iTunes and served same-origin), title/artist, listeners, bitrate, an *On Air: DJ* (with photo) vs *AutoDJ* badge, and the last 20 tracks. Polls every 10s and pauses while the tab is hidden.
- **Playlist**: every track that goes on air is logged (a background poller runs even when nobody has the site open) and listed per day on `/playlist`. With RadioDJ connected, the home page also shows the next 3 queued tracks and the newest songs in the library.
- **Pages**: Home, News (pagination + tag filter), post, weekly schedule (with "on now"), DJs/Team, Contact, and admin-editable simple pages (About, …).
- **SEO**: per-page metadata, OpenGraph/Twitter cards, `sitemap.xml`, `robots.txt`, RSS (`/feed.xml`), JSON-LD (BlogPosting, RadioStation).
- **Admin** (`/admin`):
  - Dashboard with a live status card
  - Posts with a rich editor: images via button, drag-drop or paste, with alt text, caption, alignment, size and upload progress; tables; YouTube/Vimeo embeds
  - Autosave and previews
  - Media library, schedule, DJs, pages, settings/branding, contact inbox, change password

## Quick start (development)

Requires Node.js ≥ 20 (24 recommended).

```bash
npm ci
cp .env.example .env.local      # then edit (see below)
npm run dev                      # http://localhost:3000
```

Minimum `.env.local` for development:

```dotenv
SITE_URL=http://localhost:3000
DATA_DIR=./data
SESSION_SECRET=any-string-of-at-least-32-characters-here
ADMIN_EMAIL=you@example.com
ADMIN_PASSWORD=a-long-password
SONIC_INFO_URL=http://localhost:9393/
STREAM_URL=https://your-stream-url
TRUST_PROXY=0
```

No SonicPanel handy? `npm run mock:sonic` serves a fake now-playing endpoint on port 9393. Its track changes every 20s and a live DJ takes over every other minute.

The database (`data/radio.db`) is created and migrated automatically on first start.

### First admin login

On first start, if no admin exists, an account is created from `ADMIN_EMAIL` / `ADMIN_PASSWORD` (the password is hashed with argon2id; it must be ≥ 10 characters). Sign in at **`/admin`**, then change the password under **Account**. You can then remove `ADMIN_PASSWORD` from the env file; it is only read when no admin exists.

Forgot the password? Stop the app, run `sqlite3 data/db/radio.db "DELETE FROM users;"`, set `ADMIN_EMAIL`/`ADMIN_PASSWORD` again and restart.

## Configuration

All variables are documented in [`.env.example`](.env.example). The important ones:

| Variable | Purpose |
| --- | --- |
| `SITE_URL` | Public URL (canonical links, sitemap, RSS, Origin check). `https://` enables Secure cookies. |
| `SONIC_INFO_URL` | SonicPanel now-playing JSON, fetched server-side and cached for 5s. |
| `STREAM_URL` | Default audio stream (https). Admin → Settings can override it. |
| `DATA_DIR` | Folder for `radio.db`. Must be persistent. |
| `UPLOAD_DIR` | Folder for uploaded images. Must be persistent and outside the build output. |
| `SESSION_SECRET` | ≥ 32 random chars (`openssl rand -base64 48`). Required in production. |
| `ADMIN_EMAIL`, `ADMIN_PASSWORD` | First-run admin seed. |
| `COVER_LOOKUP` | `itunes` (default) fills in album covers for the track history; `off` disables it. |
| `RADIODJ_TOKEN` | Enables RadioDJ pushing the current track, cover, queue and new songs to `/api/ingest/radiodj`. Setup: [`deploy/radiodj/README.md`](deploy/radiodj/README.md). |
| `TRUST_PROXY` | `1` behind Caddy/nginx so rate limits use `X-Forwarded-For`. |
| `SMTP_*`, `CONTACT_TO` | Optional email notification for contact-form messages. |

**Design:** round and airy, with a floating pill nav and player, a turntable, a spinning play badge, a ribbon ticker and an accordion history. The home layout is `src/components/home/breeze-home.tsx`; the structural tokens (radii, borders, shadows) and site-wide styling are in `src/app/globals.css`.

Branding is done in **Admin → Settings**: station name, tagline, logo, favicon, colors, fonts, hero text, socials and footer. Colors and fonts are applied as CSS variables (`--brand`, `--accent`, `--bg`, `--font-heading`, `--font-body`), and text/surface colors are derived automatically for contrast.

## Deployment

The app is built as a Next.js **standalone** server (`npm run build` produces a self-contained `.next/standalone`). It's designed for a single VPS with a persistent disk. Run **one** process: SQLite and the in-memory rate limiter assume a single instance.

### Option A: Docker Compose + Caddy (automatic HTTPS)

```bash
git clone <repo> /opt/radio-site && cd /opt/radio-site
cp .env.example .env && nano .env        # set SITE_URL=https://…, DOMAIN, ACME_EMAIL, secrets
mkdir -p data/db data/uploads && sudo chown -R 1000:1000 data   # container runs as uid 1000
docker compose up -d --build
docker compose logs -f app
```

- The DB lives in `./data/db` (mounted at `/data`) and uploads in `./data/uploads` (mounted at `/uploads`). Both are host bind mounts, so they survive container restarts, rebuilds and upgrades.
- Caddy (`deploy/Caddyfile`) gets certificates automatically, gzip/zstd-compresses responses and caps request bodies at 10 MB. Point your domain's A/AAAA records at the server first.
- Migrations run automatically when the container starts.
- **Update:** `git pull && docker compose up -d --build`.

Already have nginx? Remove the `caddy` service and use `deploy/nginx.conf`. The app is published on `127.0.0.1:3000`.

### Option B: PM2 + nginx (no Docker)

```bash
cd /opt/radio-site
cp .env.example .env && nano .env        # use absolute DATA_DIR / UPLOAD_DIR, e.g. /var/lib/radio
npm ci && npm run build
npm i -g pm2 && pm2 start ecosystem.config.cjs && pm2 save && pm2 startup
sudo cp deploy/nginx.conf /etc/nginx/sites-available/radio   # edit server_name / cert paths
sudo ln -s /etc/nginx/sites-available/radio /etc/nginx/sites-enabled/
sudo certbot --nginx -d radio-atlantis.nl && sudo nginx -t && sudo systemctl reload nginx
```

`ecosystem.config.cjs` starts `.next/standalone/server.js` and loads `.env` via `--env-file`. **Update:** `git pull && npm ci && npm run build && pm2 restart radio-site`.

Health check: `GET /api/health` (verifies the DB is reachable).

## Backups

`deploy/backup.sh` takes a consistent online snapshot of SQLite and archives it together with the uploads into `backups/radio-YYYYMMDD-HHMMSS.tar.gz`. It keeps the newest `KEEP` archives (default 14). The snapshot is safe while the app is running. It uses the `sqlite3` CLI if installed, otherwise `docker compose exec`, otherwise Node.

```bash
deploy/backup.sh                                   # Docker layout defaults (data/db, data/uploads)
DB_DIR=/var/lib/radio UPLOAD_DIR=/var/lib/radio/uploads deploy/backup.sh   # PM2 layout
KEEP=30 BACKUP_DIR=/mnt/backup/radio deploy/backup.sh
```

Cron (daily at 03:15):

```cron
15 3 * * * /opt/radio-site/deploy/backup.sh >> /var/log/radio-backup.log 2>&1
```

Copy the archives off the server too (e.g. `rclone`/`rsync` to object storage).

**Restore:**

```bash
docker compose stop app                     # or: pm2 stop radio-site
tar -xzf backups/radio-<stamp>.tar.gz -C /tmp/restore
rm -f data/db/radio.db-wal data/db/radio.db-shm
cp /tmp/restore/radio.db data/db/radio.db
rsync -a --delete /tmp/restore/uploads/ data/uploads/
sudo chown -R 1000:1000 data                # Docker only
docker compose start app
```

## Development notes

```bash
npm run lint && npm run typecheck
npm run db:generate      # after editing src/db/schema.ts; commit the new file in drizzle/
```

Migrations in `drizzle/` are applied automatically on startup (`src/instrumentation.ts` → `src/db/index.ts`).

### Project layout

```
src/
  app/(site)/          public pages (home, blog, schedule, djs, contact, [slug] pages)
  app/admin/           admin panel (login + (panel) pages)
  app/api/             now-playing, contact, auth, admin JSON APIs
  app/uploads/[...path] serves uploaded files from UPLOAD_DIR
  components/player/   persistent player, now-playing context & widgets
  components/admin/    admin UI, Tiptap editor, media library
  db/                  Drizzle schema, connection + migrations, first-run seed
  i18n/               UI strings (en.ts, nl.ts), locale helpers, getT()/useT()
  lib/sonic.ts         ALL parsing of the SonicPanel JSON (undocumented upstream)
  lib/storage/         StorageDriver interface + LocalDiskDriver
  lib/sanitize.ts      HTML allowlist (applied on save and on render)
  proxy.ts             auth gate for /admin and /api/admin, Origin check, CSP nonce
deploy/                Caddyfile, nginx.conf, backup.sh
scripts/               mock SonicPanel, DB snapshot, standalone finalizer
```

### Changing language

The site and admin panel are available in Dutch (default) and English. Visitors switch with the NL/EN toggle in the header (or the admin sidebar), which stores a `lang` cookie for a year. Without the cookie, the browser's `Accept-Language` decides: English only when the browser prefers English over Dutch, Dutch otherwise. URLs are the same in both languages; `<html lang>` and dates follow the chosen language. The RSS feed always declares the default language.

Every UI string is in [`src/i18n/en.ts`](src/i18n/en.ts) and [`src/i18n/nl.ts`](src/i18n/nl.ts). To add a string, add the key to `en.ts` and the same key to `nl.ts`; `nl` is typed against the English shape, so `npm run typecheck` fails if a key is missing on either side. Read strings with `const t = await getT()` (from `@/i18n/server`) in server components, `generateMetadata` and route handlers, and with `const t = useT()` (from `@/i18n/client`) in client components. Never read `t` at module level: it has to be resolved per request. Use `fmt(t.some.key, { name })` for `{placeholders}` and `formatDate(date, locale, opts)` with `getLocale()` / `useLocale()` for dates. Locales, the default and the cookie name live in [`src/i18n/dictionary.ts`](src/i18n/dictionary.ts).

### If SonicPanel's JSON changes

Only [`src/lib/sonic.ts`](src/lib/sonic.ts) knows the upstream format. It normalizes numbers, strips the `N.) ` prefixes and `<br>` from history, decodes entities and never passes upstream HTML through. Adjust `normalize()` there and the rest of the app keeps working.

### Swapping image storage

All code uses `storage()` from `src/lib/storage`, which implements `StorageDriver { put, delete, url, get? }`. To move to S3/R2, add a driver that implements it, return it from `storage()`, and serve via the bucket/CDN URL from `url(key)`.

## Security summary

- Sessions are random tokens, stored hashed in SQLite. The cookie is signed, `httpOnly`, `sameSite=lax`, and `secure` when `SITE_URL` is https. Sessions are revoked on logout and other sessions on password change.
- `proxy.ts` gates `/admin`, `/api/admin`, and `/blog/preview` and checks `Origin` on every mutating API request. Each handler re-validates the session against the DB.
- Login is rate-limited per IP and per email, with constant-time behaviour for unknown emails. The contact form has a honeypot and a per-IP rate limit.
- Every input is validated with zod, and all queries are parameterized (Drizzle).
- Uploads are checked by magic bytes (JPEG/PNG/WebP/GIF only, ≤ 8 MB). sharp auto-rotates them, strips EXIF and re-encodes to WebP. They are served with a strict key pattern (no path traversal), `nosniff` and a sandbox CSP.
- Rich text is sanitized with a strict allowlist on save **and** render. Embeds are limited to youtube-nocookie and Vimeo.
- Headers: a nonce-based CSP (allows https media/images for the stream and album art), `X-Content-Type-Options`, `Referrer-Policy`, `X-Frame-Options`, `Permissions-Policy`, and HSTS at the proxy.
- Album art is proxied same-origin, but only for URLs that appeared in the now-playing feed, so it can't be used as an open proxy.
