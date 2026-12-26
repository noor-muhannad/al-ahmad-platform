#!/bin/sh
# One backup a day; the newest KEEP_DAYS stay. "loop" keeps running, anything else makes one backup now.
set -eu
umask 077
DIR="${BACKUP_DIR:-/backups}"

backup() {
  name="$DIR/alahmad-$(date -u +%Y%m%d-%H%M%S).dump"
  # Written under another name first, so a half-finished file is never taken for a good one.
  if pg_dump --format=custom --file="$name.part" && pg_restore --list "$name.part" >/dev/null; then
    mv "$name.part" "$name"
    echo "Backup ready: $name ($(du -h "$name" | cut -f1))"
    ls -1t "$DIR"/alahmad-*.dump | tail -n +"$((${KEEP_DAYS:-7} + 1))" | while read -r old; do rm -f "$old"; done
  else
    rm -f "$name.part"
    echo "BACKUP FAILED" >&2
    return 1
  fi
}

if [ "${1:-}" = "loop" ]; then
  while :; do
    if backup; then sleep 86400; else sleep 600; fi
  done
fi
backup
