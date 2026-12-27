# مفتاح توقيع الـAPK

- `hifz.jks` — المفتاح الأصلي (alias: `hifz`). **مش في الريبو.**
- `hifz.jks.enc` — نسخة مشفّرة منه (AES-256-CBC / PBKDF2، ١٠٠٠٠٠ دورة) بنفس كلمة سر المفتاح.

## استرجاعه
كلمة السر محفوظة في Vault باسم **«talqeen APK signing key»**، والنسخة الأصلية في بيئة العمل على
`/workspace/android-tq/keystore/` (المسار ده بيفضل موجود لو البيئة اتبنت من جديد).

```bash
# لو محتاج تفكّ النسخة المشفّرة (اكتب كلمة السر في ملف مؤقت، متطبعهاش)
printf '%s' '<كلمة السر>' > /tmp/ks.pass && chmod 600 /tmp/ks.pass
openssl enc -d -aes-256-cbc -pbkdf2 -iter 100000 \
  -in talqeen/android/keystore/hifz.jks.enc -out /tmp/hifz.jks -pass file:/tmp/ks.pass
rm -f /tmp/ks.pass
```
لو المفتاح اتغيّر، أي أبلكيشن متثبّت عند الناس مش هيقبل تحديث من مفتاح تاني.
