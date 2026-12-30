#!/bin/bash
# Tells the owner about a problem: always in the system log, and by email with the server's own mailbox. When the whole machine is down
# nobody here can send anything: that is what the uptime check of Google Cloud is for (see README).
logger -t 2c-alert "$1"; cd "$(dirname "$0")/.." && node tools/alert.js "$1" || true
