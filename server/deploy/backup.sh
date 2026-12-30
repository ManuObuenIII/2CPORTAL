#!/bin/bash
# Database backup every 2 hours (3 days kept here); the first one of the day also goes to Google Drive. `backup.sh upload` sends it at once.
set -euo pipefail
DIR=${DATA_DIR:-/var/lib/2c}/backups; mkdir -p "$DIR"; F=$DIR/2c-$(date +%Y%m%d-%H%M).dump
pg_dump -Fc -Z 6 -f "$F.part" "$DATABASE_URL"; pg_restore -l "$F.part" >/dev/null; mv "$F.part" "$F"
find "$DIR" -name '2c-*.dump*' -mtime +3 -delete
echo "backup $(du -h "$F" | cut -f1) $F"
if [ "$(date +%H)" = 00 ] || [ "${1:-}" = upload ]; then cd "$(dirname "$0")/.." && node tools/drive-backup.js "$F" || { deploy/alert.sh "The backup did not reach Google Drive. The copy on the server is fine: $F"; exit 1; }; fi
