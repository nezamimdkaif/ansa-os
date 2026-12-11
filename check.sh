#!/bin/sh
# Regression gate for ANSA Studio (ansa-os-main). Run after every change:  sh check.sh
# 1) engine tests  2) JS-vs-Python parity  3) client build  4) server API smoke  5) models test (if present)  6) UI smoke in headless Firefox
cd "$(dirname "$0")" || exit 2
export PATH="$HOME/.nvm/versions/node/v24.15.0/bin:$PATH"
FAILS=0; PORT=${ANSA_TEST_PORT:-8497}; LOG=$(mktemp -d)
ok()  { echo "[PASS] $1"; }
bad() { echo "[FAIL] $1"; FAILS=$((FAILS+1)); }

node client/tests/engine.test.mjs >"$LOG/engine.log" 2>&1 && ok "engine tests" || { tail -40 "$LOG/engine.log"; bad "engine tests"; }
python3 -I tools/parity.py >"$LOG/parity.log" 2>&1 && ok "parity JS vs Python ($(tail -1 "$LOG/parity.log"))" || { tail -20 "$LOG/parity.log"; bad "parity JS vs Python"; }
(cd client && npm run build) >"$LOG/build.log" 2>&1 && ok "client build" || { tail -20 "$LOG/build.log"; bad "client build"; }

PORT=$PORT HOST=127.0.0.1 node server/index.js >"$LOG/server.log" 2>&1 & SRV=$!
trap 'kill $SRV 2>/dev/null; rm -rf "$LOG"' EXIT
i=0; while [ $i -lt 40 ]; do curl -s -o /dev/null "http://127.0.0.1:$PORT/api/health" && break; i=$((i+1)); sleep 0.25; done
node tools/api_smoke.mjs "$PORT" >"$LOG/api.log" 2>&1 && ok "API smoke" || { cat "$LOG/api.log"; tail -5 "$LOG/server.log"; bad "API smoke"; }

if [ -f client/tests/models.test.mjs ]; then
  node client/tests/models.test.mjs >"$LOG/models.log" 2>&1 && ok "models test" || { tail -30 "$LOG/models.log"; bad "models test"; }
else echo "[SKIP] models test (client/tests/models.test.mjs not present)"; fi

if command -v geckodriver >/dev/null && [ -z "$ANSA_SKIP_UI" ]; then
  timeout 400 python3 -I tools/ui_smoke.py "http://127.0.0.1:$PORT" >"$LOG/ui.log" 2>&1 && ok "UI smoke (headless Firefox)" || { tail -20 "$LOG/ui.log"; bad "UI smoke"; }
else echo "[SKIP] UI smoke (no geckodriver or ANSA_SKIP_UI set)"; fi
echo "----"; [ $FAILS = 0 ] && echo "GATE PASSED" || echo "GATE FAILED: $FAILS"
[ $FAILS = 0 ]
