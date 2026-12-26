#!/usr/bin/env bash
set -euo pipefail

./scripts/prepare-web.sh
npx cap sync android
./android/gradlew -p android assembleDebug
echo "Debug APK:"
echo "android/app/build/outputs/apk/debug/app-debug.apk"
