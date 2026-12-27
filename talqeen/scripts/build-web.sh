#!/usr/bin/env bash
# يبني نسخة الموقع (بدون خطوط محلية — الخطوط من jsDelivr) ويطلع zip جاهز للنشر على Cloudflare Pages
set -e
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
OUT=${1:-/downloads/delivery/talqeen-web.zip}
rm -rf /tmp/tqweb && cp -r "$ROOT/app" /tmp/tqweb && rm -rf /tmp/tqweb/fonts
python3 - <<'PY'
p='/tmp/tqweb/js/app.js'; s=open(p,encoding='utf-8').read()
old='var FONT_DIR = "fonts/";'
new='var FONT_DIR = "https://cdn.jsdelivr.net/gh/IsmailHosenIsmailJames/al_quran_mushaf@main/KFGQPC_V4_layout/fonts/";'
assert old in s, 'FONT_DIR token not found'
open(p,'w',encoding='utf-8').write(s.replace(old,new))
PY
cat > /tmp/tqweb/_headers <<'EOF'
/
  Cache-Control: no-store
/index.html
  Cache-Control: no-store
/version.json
  Cache-Control: no-store
/sw.js
  Cache-Control: no-store
/js/*
  Cache-Control: public, max-age=31536000, immutable
/css/*
  Cache-Control: public, max-age=31536000, immutable
/data/*
  Cache-Control: public, max-age=31536000, immutable
EOF
rm -f "$OUT"
cd /tmp/tqweb && zip -qr "$OUT" . -x "*.DS_Store"
ls -l "$OUT"
