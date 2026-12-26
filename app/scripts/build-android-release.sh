#!/usr/bin/env bash
set -euo pipefail

./scripts/prepare-web.sh
npx cap sync android
./android/gradlew -p android bundleRelease
echo "Release bundle:"
echo "android/app/build/outputs/bundle/release/app-release.aab"
