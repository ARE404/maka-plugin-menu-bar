#!/bin/sh
set -eu
cd "$(dirname "$0")/.."
maka=${MAKA_CLI:-maka}
work=$(mktemp -d)
trap 'rm -rf "$work"' EXIT
"$maka" application build-ui --entry src/ui.tsx --output "$work/ui"
mkdir -p "$work/package" dist
cp "$work/ui/bundle.js" "$work/package/ui.js"
cp maka.extension.json "$work/package/"
"$maka" application export-package --package "$work/package" --output "$work/plugin.maka-plugin"
mv "$work/plugin.maka-plugin" dist/plugin.maka-plugin
