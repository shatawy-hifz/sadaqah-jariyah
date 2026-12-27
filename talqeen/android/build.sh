set -e
export PATH=/tmp/sdk/bt/android-14:/tmp/jdk/bin:$PATH
AJ=/tmp/sdk/plat/android-34-ext12/android.jar
BD=/workspace/android-tq/buildD
rm -rf $BD; mkdir -p $BD/assets $BD/gen $BD/classes $BD/dex
cd /workspace/android-tq
cp -r /workspace/app-tq/. $BD/assets/
rm -f $BD/assets/sw.js
aapt2 compile --dir res -o $BD/res.zip
aapt2 link -o $BD/base.apk -I $AJ --manifest AndroidManifest.xml -A $BD/assets --java $BD/gen $BD/res.zip
javac -encoding UTF-8 -nowarn -source 8 -target 8 -bootclasspath $AJ -classpath $AJ -d $BD/classes $(find $BD/gen -name R.java) $(find src -name '*.java')
d8 --lib $AJ --min-api 21 --output $BD/dex $(find $BD/classes -name '*.class')
python3 - "$BD" <<'PY'
import sys, zipfile, shutil, os
bd = sys.argv[1]
src = os.path.join(bd,'base.apk'); dst = os.path.join(bd,'u.apk')
zin = zipfile.ZipFile(src)
zout = zipfile.ZipFile(dst,'w',zipfile.ZIP_DEFLATED)
for it in zin.infolist():
    if it.filename == 'classes.dex': continue
    zout.writestr(it, zin.read(it.filename))
zout.write(os.path.join(bd,'dex','classes.dex'),'classes.dex')
zout.close(); zin.close()
print('dex injected')
PY
zipalign -f 4 $BD/u.apk $BD/al.apk
apksigner sign --ks keystore/hifz.jks --ks-key-alias hifz --ks-pass file:keystore/keystore-password.txt --out $BD/signed.apk $BD/al.apk
apksigner verify --print-certs $BD/signed.apk | head -3
ls -l $BD/signed.apk
