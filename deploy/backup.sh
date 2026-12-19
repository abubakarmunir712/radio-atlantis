#!/usr/bin/env bash
# Archives the SQLite DB (consistent online snapshot) + uploads, with rotation.
#
#   deploy/backup.sh                       # uses defaults below
#   KEEP=30 BACKUP_DIR=/mnt/backups deploy/backup.sh
#
# Cron (daily at 03:15):
#   15 3 * * * /opt/radio-site/deploy/backup.sh >> /var/log/radio-backup.log 2>&1
#
# Restore: stop the app, extract the archive, put radio.db back in the DB dir
# (delete any radio.db-wal / radio.db-shm there) and the uploads folder back, start.
set -euo pipefail

APP_DIR="${APP_DIR:-$(cd "$(dirname "$0")/.." && pwd)}"
DB_DIR="${DB_DIR:-$APP_DIR/data/db}"            # Docker default; PM2: your DATA_DIR
UPLOAD_DIR="${UPLOAD_DIR:-$APP_DIR/data/uploads}"
BACKUP_DIR="${BACKUP_DIR:-$APP_DIR/backups}"
KEEP="${KEEP:-14}"                              # number of archives to keep
MODE="${MODE:-auto}"                            # auto | sqlite3 | docker | node

mkdir -p "$BACKUP_DIR"
abs() { (cd "$1" && pwd); }
DB_DIR="$(abs "$DB_DIR")"; UPLOAD_DIR="$(abs "$UPLOAD_DIR")"; BACKUP_DIR="$(abs "$BACKUP_DIR")"
DB_FILE="$DB_DIR/radio.db"
[ -f "$DB_FILE" ] || { echo "Database not found: $DB_FILE" >&2; exit 1; }

stamp="$(date +%Y%m%d-%H%M%S)"
work="$(mktemp -d)"
trap 'rm -rf "$work"; rm -f "$DB_DIR/.snapshot.db"' EXIT

if [ "$MODE" = auto ]; then
  if command -v sqlite3 >/dev/null 2>&1; then MODE=sqlite3
  elif command -v docker >/dev/null 2>&1 && (cd "$APP_DIR" && docker compose ps --status running app 2>/dev/null | grep -q app); then MODE=docker
  else MODE=node; fi
fi

case "$MODE" in
  sqlite3) sqlite3 "$DB_FILE" ".backup '$work/radio.db'" ;;
  docker)
    (cd "$APP_DIR" && docker compose exec -T app node scripts/db-snapshot.mjs /data/radio.db /data/.snapshot.db)
    mv "$DB_DIR/.snapshot.db" "$work/radio.db" ;;
  node) node "$APP_DIR/scripts/db-snapshot.mjs" "$DB_FILE" "$work/radio.db" ;;
  *) echo "Unknown MODE: $MODE" >&2; exit 2 ;;
esac

archive="$BACKUP_DIR/radio-$stamp.tar.gz"
# Write to a temp name first so a failed run never leaves a truncated archive.
tar -czf "$work/archive.tar.gz" -C "$work" radio.db -C "$(dirname "$UPLOAD_DIR")" "$(basename "$UPLOAD_DIR")"
mv "$work/archive.tar.gz" "$archive"
echo "[$(date -Is)] backup written: $archive ($(du -h "$archive" | cut -f1), mode=$MODE)"

# Rotation: keep the newest $KEEP archives.
ls -1t "$BACKUP_DIR"/radio-*.tar.gz 2>/dev/null | tail -n +"$((KEEP + 1))" | xargs -r rm -f --
