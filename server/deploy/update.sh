#!/bin/bash
# sudo 2c update [branch]   The newest server code from GitHub. If it does not start, the old one comes back by itself.
set -euo pipefail
set -a; . /etc/2c.env; set +a; APP=/opt/2c; T=$(mktemp -d); trap 'rm -rf "$T"' EXIT
git clone -q --depth 1 ${1:+--branch "$1"} "$REPO_URL" "$T/repo"; N=$T/repo/server; [ -f "$N/src/server.js" ] || { echo "No server code there."; exit 1; }
(cd "$N" && npm ci --omit=dev --no-audit --no-fund --silent); chown -R root:root "$N"; chmod +x "$N"/deploy/*.sh "$N/deploy/2c"
rm -rf $APP.before; mv $APP $APP.before; mv "$N" $APP; $APP/deploy/units.sh; sleep 8
if curl -sf --noproxy '*' -m 20 "http://127.0.0.1:${PORT:-8080}/health" >/dev/null; then echo "Updated."
else echo "The new code did not start. The old one comes back."; rm -rf $APP; mv $APP.before $APP; $APP/deploy/units.sh; exit 1; fi
