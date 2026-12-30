#!/bin/bash
[ "${WRITEBACK:-0}" = 1 ] || exit 0
cd "$(dirname "$0")/.." && node tools/writeback.js || { deploy/alert.sh "The nightly copy back to the Google Sheets failed. The server is fine; the Sheets are a day behind."; exit 1; }
