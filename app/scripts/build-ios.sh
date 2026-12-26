#!/usr/bin/env bash
set -euo pipefail

project_root="$(cd "$(dirname "$0")/.." && pwd)"
derived_data="${AL_AHMAD_DERIVED_DATA:-$project_root/build/ios-derived}"

cd "$project_root"
npm run ios:sync

xcodebuild \
  -workspace "$project_root/ios/App/App.xcworkspace" \
  -scheme App \
  -configuration Debug \
  -destination "generic/platform=iOS" \
  -derivedDataPath "$derived_data" \
  CODE_SIGNING_ALLOWED=NO \
  build

echo "iOS build: $derived_data/Build/Products/Debug-iphoneos/App.app"
