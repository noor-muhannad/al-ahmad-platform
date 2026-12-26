#!/usr/bin/env bash
set -euo pipefail

TARGET="${1:-both}"

if ! command -v npm >/dev/null 2>&1; then
  echo "npm is required. Install Node.js first."
  exit 1
fi

echo "Installing mobile dependencies..."
npm install --legacy-peer-deps

echo "Preparing web assets for mobile..."
./scripts/prepare-web.sh

case "$TARGET" in
  android)
    npx cap add android || true
    npx cap sync android
    npx cap open android
    ;;
  ios)
    npx cap add ios || true
    npx cap sync ios
    npx cap open ios
    ;;
  both)
    npx cap add android || true
    npx cap add ios || true
    npx cap sync
    echo "Android and iOS projects are ready."
    echo "Open Android: npm run android"
    echo "Open iOS: npm run ios"
    ;;
  *)
    echo "Usage: ./scripts/setup-mobile.sh [android|ios|both]"
    exit 1
    ;;
esac
