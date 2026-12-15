#!/usr/bin/env bash
# Sincroniza o bucket S3 do memorinhas (floci compartilhado do homelab)
# para apps/api/backups/s3/memorinha_bkt/ como backup local incremental.
set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
API_DIR="$(dirname "$SCRIPT_DIR")"
ENV_FILE="$API_DIR/.env"
BACKUP_DIR="$API_DIR/backups/s3/memorinha_bkt"
NETWORK="${HOMELAB_NETWORK:-homelab_net}"
ENDPOINT="${AWS_ENDPOINT_URL:-http://floci:4566}"
BUCKET="${AWS_S3_BUCKET:-memorinha_bkt}"
AWS_IMAGE="${AWS_CLI_IMAGE:-amazon/aws-cli:latest}"

mkdir -p "$BACKUP_DIR"

get_env() {
  grep -E "^$1=" "$ENV_FILE" | head -1 | cut -d= -f2- || true
}

AK="$(get_env AWS_ACCESS_KEY_ID)"; AK="${AK:-test}"
SK="$(get_env AWS_SECRET_ACCESS_KEY)"; SK="${SK:-test}"
REGION="$(get_env AWS_REGION)"; REGION="${REGION:-us-east-1}"
BUCKET="$(get_env AWS_S3_BUCKET)"; BUCKET="${BUCKET:-$BUCKET}"

exec docker run --rm \
  --network "$NETWORK" \
  -e AWS_ACCESS_KEY_ID="$AK" \
  -e AWS_SECRET_ACCESS_KEY="$SK" \
  -e AWS_DEFAULT_REGION="$REGION" \
  -v "$BACKUP_DIR:/backup" \
  "$AWS_IMAGE" \
  --endpoint-url "$ENDPOINT" \
  s3 sync "s3://$BUCKET" /backup/
