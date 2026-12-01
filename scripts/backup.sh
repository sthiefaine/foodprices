#!/bin/sh
set -eu
umask 077

if [ "${CONFIRM_MEDIA_QUIESCED:-false}" != "true" ]; then
  echo 'Suspendre les producteurs médias et le nettoyage, attendre leurs écritures, puis définir CONFIRM_MEDIA_QUIESCED=true.' >&2
  exit 1
fi
if [ -z "${DATABASE_URL_MIGRATION:-}" ]; then
  echo 'DATABASE_URL_MIGRATION est obligatoire.' >&2
  exit 1
fi

backup_dir="${BACKUP_TARGET_DIR:-/backups}"
backup_stamp="$(date -u +%Y%m%dT%H%M%SZ)"
backup_set="$backup_dir/foodprices-$backup_stamp"
mkdir -p "$backup_set"
pg_dump --format=custom --file="$backup_set/database.dump" "$DATABASE_URL_MIGRATION"
tar -czf "$backup_set/media.tar.gz" -C /data/foodprices/media .
(
  cd "$backup_set"
  sha256sum database.dump media.tar.gz > SHA256SUMS
)
{
  printf 'application=foodprices\n'
  printf 'created_at_utc=%s\n' "$backup_stamp"
  printf 'app_version=%s\n' "${APP_VERSION:-unknown}"
  printf 'postgres_major=17\n'
  printf 'media_writers_quiesced=true\n'
  printf 'transfer_status=local_archive_only\n'
} > "$backup_set/manifest.txt"
echo "Archive locale créée : $backup_set"
echo 'Copier cet ensemble chiffré hors du serveur et vérifier sa restauration avant toute rotation.'
