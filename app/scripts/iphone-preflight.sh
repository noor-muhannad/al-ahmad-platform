#!/usr/bin/env bash
set -euo pipefail

project_root="$(cd "$(dirname "$0")/.." && pwd)"
cd "$project_root"

missing=0

if ! security find-identity -v -p codesigning 2>/dev/null | rg -q 'Apple Development|iPhone Developer'; then
  echo "MISSING: Apple Development signing identity. Sign in from Xcode > Settings > Accounts."
  missing=1
else
  echo "OK: Apple Development signing identity"
fi

if ! xcrun devicectl list devices 2>/dev/null | rg -q 'connected|available'; then
  echo "MISSING: Connected and trusted iPhone. Connect, unlock, and tap Trust."
  missing=1
else
  echo "OK: iPhone detected"
fi

if ! node --env-file-if-exists=.env.local -e 'process.exit(/^https:\/\//.test(process.env.API_BASE_URL||"")?0:1)'; then
  echo "MISSING: Public HTTPS API_BASE_URL in .env.local"
  missing=1
else
  echo "OK: Public API configured"
fi

if (( missing )); then
  exit 1
fi

echo "Ready for a signed iPhone build and managed-account sign-in test."
