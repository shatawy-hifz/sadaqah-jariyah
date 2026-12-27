# sadaqah-jariyah

تطبيق وموقع **تلقين القرآن** — صدقة جارية على روح المرحوم الحاج محمود عبده أحمد الشطوى.

## اللينكات
- الموقع: https://talqeen.pages.dev
- تحميل الأبلكيشن: https://github.com/shatawy-hifz/sadaqah-jariyah/raw/main/talqeen.apk

## الكود
- `talqeen/app/` — تطبيق الويب (HTML/CSS/JS + بيانات المصحف + `data/bundle.js`).
- `talqeen/android/` — مشروع أندرويد (WebView + `AndroidManifest.xml` + `build.sh` الأصلي).
- `talqeen/scripts/` — سكربتات جلب الخطوط والصور، توليد `bundle.js`، بناء الموقع، بناء الـAPK.

## الملفات الثقيلة
خطوط الصفحات (٦٠٤) وصور عناوين السور (١١٤) مش متخزنة في الريبو — بتتجاب بالأمر:
```
bash talqeen/scripts/fetch-assets.sh
```

## بناء سريع
```
python3 talqeen/scripts/make-bundle.py     # لو البيانات اتغيرت
bash talqeen/scripts/build-web.sh          # zip للموقع
bash talqeen/scripts/build-apk.sh          # APK موقّع
```

## الأبلكيشنات
- `talqeen.apk` — أحدث نسخة (دائمًا).
- `talqeen-vX.Y.apk` — نسخة مرقّمة.
- `sadaqah-jariyah.apk` — النسخة القديمة الأولى.

> المفتاح `keystore/hifz.jks` **مش** في الريبو (سر). من غيره مفيش تحديث للأبلكيشن.
> فيه نسخة مشفّرة في `talqeen/android/keystore/hifz.jks.enc`، وكلمة السر في Vault باسم «talqeen APK signing key» — التفاصيل في `talqeen/android/keystore/README.md`.
