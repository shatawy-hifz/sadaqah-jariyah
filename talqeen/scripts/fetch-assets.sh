#!/usr/bin/env bash
# يجيب الملفات الثقيلة اللي مش متخزنة في الريبو: خطوط صفحات المصحف (٦٠٤) + صور عناوين السور (١١٤)
# التشغيل: bash scripts/fetch-assets.sh   (من جذر الريبو)
set -e
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
APP="$ROOT/app"
FONTDIR="$APP/fonts"
HDRDIR="$APP/hdr"
BASE="https://raw.githubusercontent.com/IsmailHosenIsmailJames/al_quran_mushaf/main/KFGQPC_V4_layout/fonts"
HDR="https://raw.githubusercontent.com/SakinaDevGroup/mushaf-madani-cdn/main/light"
mkdir -p "$FONTDIR" "$HDRDIR"
for n in $(seq 1 604); do
  [ -s "$FONTDIR/p$n.woff2" ] || curl -sfL "$BASE/p$n.woff2" -o "$FONTDIR/p$n.woff2"
done
for f in bismillah.woff2 NeoHeader_COLOR-Regular.woff2; do
  [ -s "$FONTDIR/$f" ] || curl -sfL "$BASE/$f" -o "$FONTDIR/$f"
done
for n in $(seq 1 114); do
  [ -s "$HDRDIR/s$n.png" ] || curl -sfL "$HDR/s$n.png" -o "$HDRDIR/s$n.png"
done
echo "fonts: $(ls "$FONTDIR" | wc -l)  hdr: $(ls "$HDRDIR" | wc -l)"
