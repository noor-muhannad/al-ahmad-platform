# تشغيل تطبيق الأحمد على iPhone

هذه النسخة تحتوي مشروع iOS مولداً وجاهزاً للفتح في Xcode عبر Capacitor.

## الخيار الأسرع للتجربة على الهاتف

1. شغل المشروع على الكمبيوتر:

```bash
npm run start
```

2. افتح الرابط من الهاتف إذا كان الهاتف والكمبيوتر على نفس الشبكة:

```text
http://IP-ADDRESS:4173
```

3. من المتصفح اختر:

- iPhone Safari: Share ثم Add to Home Screen
- Android Chrome: Menu ثم Add to Home screen أو Install app

هذا يعطي تجربة قريبة من التطبيق بدون متجر.

## Android APK للتجربة

المتطلبات:

- Node.js
- Android Studio
- Java/JDK المناسب مع Android Studio

الخطوات:

```bash
npm install
npx cap add android
npm run prepare:web
npx cap sync android
npx cap open android
```

أو استخدم السكربت الجاهز:

```bash
chmod +x scripts/setup-mobile.sh
./scripts/setup-mobile.sh android
```

إذا ظهر خطأ `ERESOLVE unable to resolve dependency tree` شغل:

```bash
npm install --legacy-peer-deps
./scripts/setup-mobile.sh android
```

بعد فتح Android Studio:

1. انتظر Gradle sync.
2. اختر جهاز Android أو Emulator.
3. اضغط Run للتجربة.
4. لإخراج APK تجريبي: Build ثم Build APKs.

## iPhone للتجربة

المتطلبات:

- جهاز Mac
- Xcode
- حساب Apple Developer إذا تريد TestFlight أو تجربة على جهاز حقيقي بدون قيود

الخطوات:

```bash
npm install
npm run ios:device-sync
npm run ios
```

أو استخدم السكربت الجاهز:

```bash
chmod +x scripts/setup-mobile.sh
./scripts/setup-mobile.sh ios
```

## تجهيز الاثنين معاً

```bash
chmod +x scripts/setup-mobile.sh
./scripts/setup-mobile.sh both
```

بعد فتح Xcode:

1. اختر Team من Signing & Capabilities.
2. اختر Simulator أو iPhone موصول.
3. اضغط Run.

للتجربة الكاملة شغّل خادم التطوير في نافذة Terminal ثانية:

```bash
npm run api
```

على Simulator يصل التطبيق إلى `http://localhost:8787`. وعلى iPhone حقيقي يربط `ios:device-sync` التطبيق بعنوان الماك المحلي تلقائياً. الدخول يتم باسم مستخدم وكلمة مرور ينشئهما حساب الأدمن.

لفحص الجاهزية قبل التثبيت:

```bash
npm run ios:preflight
```

للتوزيع على مستخدمين آخرين تحتاج TestFlight.

## ما الذي يبقى قبل TestFlight وApp Store؟

- عنوان API عام يعمل عبر HTTPS وقاعدة بيانات إنتاج.
- اسم مستخدم وباسورد أولي للأدمن، مع تغييره عند أول دخول.
- Push notifications.
- اسم الجهة المالكة وبريد الدعم ورابط سياسة خصوصية نهائي.
- اختبار أمان وخصوصية.
- Apple Developer Team والتوقيع والرفع إلى TestFlight.

## بناء سطر الأوامر

```bash
npm run ios:build
```

هذا البناء لا يوقّع التطبيق. إنشاء Archive أو رفع TestFlight يتم من Xcode بعد اختيار Team الصحيح.
