#!/usr/bin/env bash
# Run database migrations
set -euo pipefail

DATABASE_URL="${DATABASE_URL:?DATABASE_URL is required}"
MIGRATIONS_DIR="$(dirname "$0")/../apps/api/src/migrations"

for file in "$MIGRATIONS_DIR"/*.sql; do
  echo "Running migration: $file"
  psql "$DATABASE_URL" -f "$file"
done

echo "Migrations complete."
