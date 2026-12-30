#!/bin/bash
# Every hour: does the server answer, is there room on the disk, a fresh backup, no email stuck. A problem is emailed (deploy/alert.sh).
DATA=${DATA_DIR:-/var/lib/2c}; MSG=""; U=http://127.0.0.1:${PORT:-8080}/health
USED=$(df --output=pcent "$DATA" | tail -1 | tr -dc 0-9); [ "$USED" -ge 85 ] && MSG="$MSG The disk is $USED% full."
H=$(curl -sf --noproxy '*' -m 60 "$U") || { systemctl restart 2c; sleep 15; H=$(curl -sf --noproxy '*' -m 60 "$U") && MSG="$MSG The server did not answer and was restarted." || MSG="$MSG The server is DOWN and does not start."; }
[ -n "$(find "$DATA/backups" -name '2c-*.dump' -mmin -300 | head -1)" ] || MSG="$MSG There is no database backup from the last 5 hours."
W=$(echo "$H" | node -e 'let s="";process.stdin.on("data",c=>s+=c).on("end",()=>{try{console.log(JSON.parse(s).warn||"")}catch(e){}})'); [ -n "$W" ] && MSG="$MSG $W"
[ -n "$MSG" ] && "$(dirname "$0")/alert.sh" "$MSG"; exit 0
