#!/usr/bin/env bash
# يبني الـAPK. لازم تكون الملفات الثقيلة موجودة: bash scripts/fetch-assets.sh
# ولازم bundle.js يكون محدّث: python3 scripts/make-bundle.py
set -e
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
export PATH=/tmp/sdk/bt/android-14:/tmp/jdk/bin:$PATH
AJ=/tmp/sdk/plat/android-34-ext12/android.jar
BD="$ROOT/android/buildD"
[ -d "$ROOT/app/fonts" ] || { echo "مفيش خطوط — شغّل scripts/fetch-assets.sh"; exit 1; }
[ -s "$ROOT/app/data/bundle.js" ] || { echo "مفيش bundle.js — شغّل scripts/make-bundle.py"; exit 1; }
rm -rf "$BD"; mkdir -p "$BD/assets" "$BD/gen" "$BD/classes" "$BD/dex"
cp -r "$ROOT/app/." "$BD/assets/"
rm -f "$BD/assets/sw.js"
cd "$ROOT/android"
aapt2 compile --dir res -o "$BD/res.zip"
aapt2 link -o "$BD/base.apk" -I "$AJ" --manifest AndroidManifest.xml -A "$BD/assets" --java "$BD/gen" "$BD/res.zip"
javac -encoding UTF-8 -nowarn -source 8 -target 8 -bootclasspath "$AJ" -classpath "$AJ" -d "$BD/classes" $(find "$BD/gen" -name R.java) $(find src -name '*.java')
d8 --lib "$AJ" --min-api 21 --output "$BD/dex" $(find "$BD/classes" -name '*.class')
python3 - "$BD" <<'PY'
import sys, zipfile, os
bd = sys.argv[1]
zin = zipfile.ZipFile(os.path.join(bd,'base.apk'))
zout = zipfile.ZipFile(os.path.join(bd,'u.apk'),'w',zipfile.ZIP_DEFLATED)
for it in zin.infolist():
    if it.filename == 'classes.dex': continue
    zout.writestr(it, zin.read(it.filename))
zout.write(os.path.join(bd,'dex','classes.dex'),'classes.dex')
zout.close(); zin.close()
PY
zipalign -f 4 "$BD/u.apk" "$BD/al.apk"
apksigner sign --ks keystore/hifz.jks --ks-key-alias hifz --ks-pass file:keystore/keystore-password.txt --out "$BD/signed.apk" "$BD/al.apk"
apksigner verify --print-certs "$BD/signed.apk" | head -3
ls -l "$BD/signed.apk"
