#!/usr/bin/env bash
# Import the prepared NDJSON package into the Flaia Sanity dataset.
#
# The Editor token is read from the environment only. Never put a real token in
# this file, .env.example, or any committed file.
#
#   SANITY_AUTH_TOKEN=... npm run sanity:import
set -euo pipefail

: "${SANITY_AUTH_TOKEN:?Set SANITY_AUTH_TOKEN to a Sanity Editor token before importing}"

cd "$(dirname "$0")/../.."

PROJECT_ID="${SANITY_PROJECT_ID:-r6l7lo43}"
DATASET="${SANITY_DATASET:-production}"
SOURCE="${1:-sanity/import/documents.ndjson}"

npx sanity datasets import "$SOURCE" \
  --project-id "$PROJECT_ID" \
  --dataset "$DATASET" \
  --token "$SANITY_AUTH_TOKEN" \
  --replace
