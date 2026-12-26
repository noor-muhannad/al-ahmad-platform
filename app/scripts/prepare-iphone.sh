#!/usr/bin/env bash
set -euo pipefail

project_root="$(cd "$(dirname "$0")/.." && pwd)"
local_host="${AL_AHMAD_DEV_HOST:-$(scutil --get LocalHostName 2>/dev/null || hostname -s).local}"
device_api_url="${API_BASE_URL:-http://${local_host}:8787}"

cd "$project_root"
API_BASE_URL="$device_api_url" npm run prepare:web
npx cap sync ios

echo "iPhone API URL: $device_api_url"
echo "Open ios/App/App.xcworkspace, select your iPhone, then press Run."
