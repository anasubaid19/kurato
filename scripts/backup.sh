#!/usr/bin/env bash
# Backup database dan foto dari container kurato tanpa menghentikan situs.
# Pakai: scripts/backup.sh   (variabel opsional: BACKUP_DIR, KEEP)
set -euo pipefail

cd "$(dirname "$0")/.."
dest="${BACKUP_DIR:-$HOME/kurato-backups}"
keep="${KEEP:-14}"
stamp="$(date +%F-%H%M)"
work="$(mktemp -d)"
trap 'rm -rf "$work"' EXIT

mkdir -p "$dest"

# VACUUM INTO membuat salinan database yang konsisten walau situs sedang menulis (mode WAL).
docker compose exec -T kurato sh -c 'rm -f /tmp/backup.db'
docker compose exec -T kurato bun -e \
  "import { Database } from 'bun:sqlite'; new Database('/data/kurato.db').run(\"VACUUM INTO '/tmp/backup.db'\")"
docker compose cp kurato:/tmp/backup.db "$work/kurato.db"
docker compose exec -T kurato sh -c 'rm -f /tmp/backup.db'

# Folder foto belum ada kalau belum pernah upload.
docker compose cp kurato:/data/uploads "$work/uploads" 2>/dev/null || mkdir "$work/uploads"

archive="$dest/kurato-$stamp.tar.gz"
tar -czf "$archive" -C "$work" kurato.db uploads
echo "Backup tersimpan: $archive"

# Hapus backup lama, sisakan $keep terbaru.
ls -1t "$dest"/kurato-*.tar.gz | tail -n "+$((keep + 1))" | xargs -r rm -f
