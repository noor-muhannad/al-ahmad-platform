#!/usr/bin/env bash
set -euo pipefail

rm -rf www
mkdir -p www/assets
cp index.html manifest.webmanifest service-worker.js privacy-policy.html www/
cp assets/app-icon.png assets/app-icon-192.png assets/icon.svg www/assets/
cp -R assets/fonts www/assets/
if [ -d assets/voice ]; then cp -R assets/voice www/assets/; fi
cp -R src www/
node scripts/write-runtime-config.mjs
node scripts/list-voices.mjs
