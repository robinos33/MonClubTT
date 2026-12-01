#!/bin/sh
# Rend banniere.html en PNG pour WordPress.org et le README (Chrome + sips, macOS).
set -e
cd "$(dirname "$0")"
CHROME="${CHROME:-/Applications/Google Chrome.app/Contents/MacOS/Google Chrome}"
OUT="../../.wordpress-org"

"$CHROME" --headless=new --disable-gpu --hide-scrollbars --virtual-time-budget=8000 \
  --window-size=1544,500 --screenshot="$PWD/$OUT/banner-1544x500.png" \
  "file://$PWD/banniere.html" 2>/dev/null

sips -z 250 772 "$OUT/banner-1544x500.png" --out "$OUT/banner-772x250.png" >/dev/null
echo "OK : $OUT/banner-1544x500.png, $OUT/banner-772x250.png"
