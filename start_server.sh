#!/usr/bin/env bash
set -euo pipefail

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
cd "$ROOT_DIR"

PORT="${PORT:-3000}"

echo "Building browser bundle..."
npm run build --silent

echo "Serving $ROOT_DIR on port $PORT (http://localhost:$PORT)"
exec python3 -m http.server "$PORT" --bind 0.0.0.0
