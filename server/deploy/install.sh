#!/bin/bash
# 2C server on a fresh Google Cloud machine (Ubuntu 24.04 LTS). Run once, as root, from the server folder:
#   sudo bash deploy/install.sh                          Postgres on this machine
#   sudo bash deploy/install.sh cloudsql <connection>    Google's managed Postgres (project:region:instance)
# Running it again is safe: the settings, the data and the keys stay.
# It sets up Postgres, Node 22, Chrome (for the PDFs), the server (restarts by itself), HTTPS (Caddy), a backup every 2 hours with a
# nightly copy in Google Drive, an hourly check that emails you, automatic security updates, and the command `2c`.
set -euo pipefail
[ "$(id -u)" = 0 ] || { echo "Run it with sudo."; exit 1; }
MODE=${1:-local}; CSQL=${2:-}
SRC=$(cd "$(dirname "$0")/.." && pwd); APP=/opt/2c; DATA=/var/lib/2c; ENVF=/etc/2c.env
say() { echo; echo "== $*"; }
ask() { local v=${!1:-}; [ -n "$v" ] || read -rp "$2: " v; [ -n "$v" ] || { echo "Needed."; exit 1; }; printf -v "$1" '%s' "$v"; }
if [ "$MODE" = cloudsql ]; then
  [ -n "$CSQL" ] || { echo "Give the connection name (Cloud SQL > the instance > Overview)."; exit 1; }
  [ -f $ENVF ] || [ -n "${PGPASS_IN:-}" ] || { read -rsp "Password of the Cloud SQL user postgres: " PGPASS_IN; echo; }
fi
if [ ! -f $ENVF ]; then
  ask OWNER_EMAIL "Google account that owns the 2C sheets and scripts"
  ask MAIL_EMAIL "Address the emails leave from"
  IP=$(curl -s -m 3 -H 'Metadata-Flavor: Google' http://metadata.google.internal/computeMetadata/v1/instance/network-interfaces/0/access-configs/0/external-ip || true)
  [ -n "${DOMAIN:-}" ] || read -rp "Domain, like 2c.example.com (empty: a free test address on this machine's IP): " DOMAIN
  if [ -z "${DOMAIN:-}" ]; then [ -n "$IP" ] || { echo "This machine has no outside IP address."; exit 1; }; DOMAIN="$(echo "$IP" | tr . -).sslip.io"; fi
  for v in "$OWNER_EMAIL" "$MAIL_EMAIL"; do [[ "$v" =~ ^[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+$ ]] || { echo "Not an email address: $v"; exit 1; }; done
  [[ "$DOMAIN" =~ ^[a-z0-9.-]+$ ]] || { echo "Not a domain: $DOMAIN"; exit 1; }
fi

say "Time zone, swap"
timedatectl set-timezone Asia/Manila || true
if ! swapon --show | grep -q /swapfile; then fallocate -l 2G /swapfile && chmod 600 /swapfile && mkswap /swapfile >/dev/null && swapon /swapfile; grep -q '^/swapfile' /etc/fstab || echo '/swapfile none swap sw 0 0' >> /etc/fstab; fi

say "Packages"
export DEBIAN_FRONTEND=noninteractive; PG=postgresql; [ "$MODE" = cloudsql ] && PG=postgresql-client
apt-get update -q
apt-get install -yq curl ca-certificates gnupg git xz-utils caddy unattended-upgrades fonts-liberation fonts-noto-core "$PG"
if ! command -v node >/dev/null || [ "$(node -p 'process.versions.node.split(".")[0]')" -lt 22 ]; then
  ARCH=$(dpkg --print-architecture | sed 's/amd64/x64/'); T=$(mktemp -d)
  curl -fsSL -o "$T/sums" https://nodejs.org/dist/latest-v22.x/SHASUMS256.txt; F=$(grep -o "node-v22[^ ]*-linux-$ARCH.tar.xz" "$T/sums" | head -1)
  curl -fsSL -o "$T/$F" "https://nodejs.org/dist/latest-v22.x/$F"; (cd "$T" && grep " $F\$" sums | sha256sum -c -); tar -xJf "$T/$F" -C /usr/local --strip-components=1; rm -rf "$T"
fi
if ! command -v google-chrome >/dev/null; then T=$(mktemp -d); curl -fsSL -o "$T/chrome.deb" https://dl.google.com/linux/direct/google-chrome-stable_current_amd64.deb; chmod 755 "$T"; apt-get install -yq "$T/chrome.deb"; rm -rf "$T"; fi

say "Automatic security updates (a restart at 3:30 AM when one is needed)"
cat > /etc/apt/apt.conf.d/52-2c <<'X'
APT::Periodic::Update-Package-Lists "1";
APT::Periodic::Unattended-Upgrade "1";
Unattended-Upgrade::Automatic-Reboot "true";
Unattended-Upgrade::Automatic-Reboot-Time "03:30";
X

say "User and folders"
id c2server >/dev/null 2>&1 || useradd --system --home $DATA --shell /usr/sbin/nologin c2server
mkdir -p $APP $DATA/backups $DATA/drive $DATA/apps
if [ "$SRC" != "$APP" ]; then for d in src tools deploy google apps.json package.json package-lock.json; do rm -rf "${APP:?}/$d"; cp -a "$SRC/$d" $APP/; done; fi
chown -R c2server:c2server $DATA; chmod 750 $DATA; chown -R root:root $APP; chmod +x $APP/deploy/*.sh $APP/deploy/2c; ln -sf $APP/deploy/2c /usr/local/bin/2c

say "Database ($MODE)"
if [ "$MODE" = cloudsql ]; then
  [ -x /usr/local/bin/cloud-sql-proxy ] || { curl -fsSL -o /usr/local/bin/cloud-sql-proxy "https://storage.googleapis.com/cloud-sql-connectors/cloud-sql-proxy/v2.14.1/cloud-sql-proxy.linux.$(dpkg --print-architecture)"; chmod +x /usr/local/bin/cloud-sql-proxy; }
  cat > /etc/systemd/system/cloud-sql-proxy.service <<X
[Unit]
Description=Private link to Cloud SQL
After=network-online.target
Wants=network-online.target
[Service]
ExecStart=/usr/local/bin/cloud-sql-proxy --address 127.0.0.1 --port 5432 $CSQL
Restart=always
RestartSec=2
User=nobody
[Install]
WantedBy=multi-user.target
X
  systemctl daemon-reload; systemctl enable --now cloud-sql-proxy
  PSQL() { PGPASSWORD="${PGPASS_IN:-}" psql -h 127.0.0.1 -U postgres -d postgres -qtA -v ON_ERROR_STOP=1 -c "$1"; }
else
  systemctl enable --now postgresql; PSQL() { sudo -u postgres psql -qtA -v ON_ERROR_STOP=1 -c "$1"; }
fi
if [ ! -f $ENVF ]; then
  for i in $(seq 1 30); do PSQL "select 1" >/dev/null 2>&1 && break; sleep 2; done
  PSQL "select 1" >/dev/null || { echo "The database does not answer."; exit 1; }
  PW=$(head -c 30 /dev/urandom | base64 | tr -dc A-Za-z0-9)
  [ "$(PSQL "select 1 from pg_roles where rolname='c2'")" = 1 ] && PSQL "alter role c2 login password '$PW'" || PSQL "create role c2 login password '$PW'"
  [ "$MODE" = cloudsql ] && PSQL "grant c2 to postgres"
  [ "$(PSQL "select 1 from pg_database where datname='c2'")" = 1 ] || PSQL "create database c2 owner c2"
  (umask 077; cat > $ENVF <<X
DATABASE_URL=postgres://c2:$PW@127.0.0.1/c2
DATA_DIR=$DATA
PORT=8080
DOMAIN=$DOMAIN
OWNER_EMAIL=$OWNER_EMAIL
MAIL_EMAIL=$MAIL_EMAIL
# addresses of their own for some emails; each one must be a "Send mail as" address of MAIL_EMAIL and its answers must arrive there
MAIL_PREADVISE=
MAIL_TALA=
MAIL_MEKANIKO=
LIVE=0
WRITEBACK=0
# ids of the old Apps Script links (/macros/s/<id>/exec), so that calls from one app to another stay inside this server
OLD_PORTAL=
OLD_YARD=
OLD_MEKANIKO=
OLD_SECURITY=
OLD_CALCULATOR=
MAPS_HELPER_URL=
MAPS_HELPER_KEY=
MAPS_API_KEY=
REPO_URL=https://github.com/ManuObuenIII/2CPORTAL.git
X
  )
fi

say "Node packages"
(cd $APP && npm ci --omit=dev --no-audit --no-fund --silent)
$APP/deploy/units.sh
sleep 4; say "Done"; 2c status || true
echo; echo "Next, open this in a browser: $(2c setup-link)"
