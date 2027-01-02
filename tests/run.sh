#!/bin/sh
# Runs every test. Needs python3, node and Playwright (with Chromium).
set -e
cd "$(dirname "$0")"
mkdir -p shots
python3 build.py
python3 make_yard_report.py || echo "sample report not rebuilt (needs openpyxl): the LCT check of brd.js needs a sample made today"
node servertest.js | tail -1
node drv.js | tail -1
node brd.js | tail -1
node offline.js | tail -1
node pb94.js | tail -1
node keep95.js | tail -1
node plan96.js | tail -1
node book100.js | tail -1
node preadv101.js | tail -1
node rider99.js | tail -1
node inside126.js | tail -1
node yard127.js | tail -1
node yardmap128.js | tail -1
node yardlct165.js | tail -1
node active168.js | tail -1
node freeze129.js | tail -1
node sos133.js | tail -1
node place134.js | tail -1
node chkmap132.js | tail -1
node load137.js | tail -1
node cyclient135.js | tail -1
node ideas102.js | tail -1
node ml105.js | tail -1
node fast106.js | tail -1
node onego108.js | tail -1
node live108.js | tail -1
node radio151.js | tail -1
node port110.js | tail -1
node view111.js | tail -1
node filter112.js | tail -1
node tiles112.js | tail -1
node plan113.js | tail -1
node client114.js | tail -1
node box138.js | tail -1
node ask140.js | tail -1
node delivery139.js | tail -1
node gateout.js | tail -1
node assign141.js | tail -1
node sms143.js | tail -1
node assign146.js | tail -1
node fleet147.js | tail -1
node gps150.js | tail -1
node truck149.js | tail -1
node push144.js | tail -1
node unload154.js | tail -1
node grp159.js | tail -1
node apps169.js | tail -1
node doubles178.js | tail -1
node dash170.js | tail -1
node first170.js | tail -1
