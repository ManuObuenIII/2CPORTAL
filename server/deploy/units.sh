#!/bin/bash
# Writes the services, the timers and the web addresses from /etc/2c.env and starts them (install.sh and `2c address` call it).
set -euo pipefail
APP=/opt/2c; DATA=/var/lib/2c; ENVF=/etc/2c.env; NODE=$(command -v node); set -a; . $ENVF; set +a
# half of the machine's memory for the server, the rest for Postgres and the system (4 GB at most)
HEAP=$(awk '/MemTotal/ {m=int($2/2048); print (m>4096?4096:m)}' /proc/meminfo)
unit() { cat > "/etc/systemd/system/$1"; }
unit 2c.service <<X
[Unit]
Description=2C server
After=network-online.target postgresql.service cloud-sql-proxy.service
Wants=network-online.target
[Service]
User=c2server
EnvironmentFile=$ENVF
WorkingDirectory=$APP
ExecStart=$NODE --max-old-space-size=$HEAP src/server.js
Restart=always
RestartSec=2
TimeoutStopSec=60
NoNewPrivileges=true
ProtectSystem=strict
ProtectHome=true
PrivateTmp=true
ReadWritePaths=$DATA
Environment=HOME=$DATA
[Install]
WantedBy=multi-user.target
X
job() {  # name, what, when, command
  unit "2c-$1.service" <<X
[Unit]
Description=2C $2
[Service]
Type=oneshot
User=${5:-c2server}
EnvironmentFile=$ENVF
WorkingDirectory=$APP
ExecStart=$4
X
  unit "2c-$1.timer" <<X
[Unit]
Description=2C $2
[Timer]
OnCalendar=$3
Persistent=true
[Install]
WantedBy=timers.target
X
}
job backup "database backup" "*-*-* 00/2:15:00" "$APP/deploy/backup.sh"
job writeback "nightly copy back to the Google Sheets" "*-*-* 00:40:00" "$APP/deploy/writeback.sh"
job check "hourly check" "*-*-* *:05:00" "$APP/deploy/check.sh" root
{
  for a in portal yard mekaniko security calculator; do h=HOST_${a^^}; echo "${!h:-$a.$DOMAIN}"; done; echo "${ADMIN_HOST:-server.$DOMAIN}"
  # ALSO_DOMAIN: a second set of names the server answers on as well (a move from one domain to another)
  if [ -n "${ALSO_DOMAIN:-}" ]; then for a in portal yard mekaniko security calculator server; do echo "$a.$ALSO_DOMAIN"; done; fi
} | sort -u | paste -sd, | sed 's/,/, /g' > /tmp/2c-hosts
cat > /etc/caddy/Caddyfile <<X
$(cat /tmp/2c-hosts) {
	@admin path /admin/*
	respond @admin 404
	reverse_proxy /radio 127.0.0.1:${RADIO_PORT:-$((${PORT:-8080}+1))}
	reverse_proxy 127.0.0.1:${PORT:-8080}
	request_body {
		max_size 60MB
	}
}
X
rm -f /tmp/2c-hosts
systemctl daemon-reload; systemctl enable -q --now 2c 2c-backup.timer 2c-writeback.timer 2c-check.timer; systemctl restart 2c; systemctl reload-or-restart caddy
