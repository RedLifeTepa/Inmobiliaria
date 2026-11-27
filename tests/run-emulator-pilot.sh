#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/.."
export GCLOUD_PROJECT=demo-rpm128 FIRESTORE_EMULATOR_HOST=127.0.0.1:9280 FIREBASE_AUTH_EMULATOR_HOST=127.0.0.1:9299
: "${FIREBASE_WEB_DIST:?Set this to the directory containing Firebase 10.12.2 compat JS}"
mode="${1:-full}"
node tests/local-server.cjs $( [[ "$mode" == full ]] && echo --seed || true ) &
pid=$!
trap 'kill "$pid" 2>/dev/null || true' EXIT
for i in $(seq 1 120); do
 if curl -fsS "http://127.0.0.1:${QA_PORT:-9270}/confi.html" >/dev/null 2>&1; then break; fi
 kill -0 "$pid"
 sleep 0.25
done
if [[ "$mode" == restore ]]; then python3 tests/pilot-emulator.py --restore; else python3 tests/pilot-emulator.py; fi
