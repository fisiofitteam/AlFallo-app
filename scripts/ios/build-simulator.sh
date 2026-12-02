#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/../.."
export DEVELOPER_DIR="${DEVELOPER_DIR:-/Applications/Xcode.app/Contents/Developer}"
if [[ ! -x "$DEVELOPER_DIR/usr/bin/xcodebuild" ]]; then
  echo "Xcode completo no está disponible en $DEVELOPER_DIR" >&2
  exit 1
fi
npx cap sync ios
xcodebuild \
  -project ios/App/App.xcodeproj \
  -scheme App \
  -configuration Debug \
  -destination 'platform=iOS Simulator,name=iPhone 17 Pro' \
  -derivedDataPath "${AL_FALLO_IOS_DERIVED_DATA:-/tmp/al-fallo-ios-derived}" \
  CODE_SIGNING_ALLOWED=NO \
  build
