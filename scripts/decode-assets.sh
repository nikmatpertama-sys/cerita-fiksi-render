#!/usr/bin/env bash
# Decode aset binary episode yang dikemas .b64 teks (supaya repo bisa
# di-push sebagai UTF-8 saja oleh agent mana pun, dan binary tidak
# pernah ter-commit mentah).
# Usage: bash scripts/decode-assets.sh <episode>
# episodes/<episode>/assets/*.b64 -> episodes/<episode>/decoded/<nama>
# Khusus kenney.tar.gz.b64 -> diekstrak ke public/bridge/kenney/
# (prop GLB yang dimuat staticFile("bridge/kenney/...")).
# Folder aset tidak ada = tidak ada yang didecode, keluar 0.
set -euo pipefail
cd "$(dirname "$0")/.."

EPISODE="${1:?usage: decode-assets.sh <episode>}"
ASSETS="episodes/$EPISODE/assets"
DECODED="episodes/$EPISODE/decoded"
if [ ! -d "$ASSETS" ]; then
  echo "no packed assets for episode $EPISODE ($ASSETS absent), skipping"
  exit 0
fi
mkdir -p "$DECODED"

shopt -s nullglob
for f in "$ASSETS"/*.b64; do
  name="$(basename "$f" .b64)"
  case "$name" in
    kenney.tar.gz)
      mkdir -p public/bridge/kenney
      base64 -d "$f" | tar -xzf - -C public/bridge/kenney
      echo "decoded $name -> public/bridge/kenney/ ($(find public/bridge/kenney -type f | wc -l) files)"
      ;;
    *)
      base64 -d "$f" > "$DECODED/$name"
      echo "decoded $name -> $DECODED/$name"
      ;;
  esac
done
