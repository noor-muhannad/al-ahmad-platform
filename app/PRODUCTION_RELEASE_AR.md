# خطة جعل تطبيق الأحمد جاهزاً للنشر

## الحالة الحالية

التطبيق يعمل كتطبيق Android وiOS عبر Capacitor، ويصلح للتجربة الداخلية. تم تفعيل:

- Android Emulator.
- بناء APK debug.
- مشروع iOS في Xcode.
- أزرار خرائط تفتح Google Maps.
- أزرار اتصال وSMS تعمل عبر الهاتف عند التشغيل على جهاز يدعمها.
- سياسة خصوصية داخلية ومسودة HTML قابلة للاستضافة.

## المطلوب قبل النشر الرسمي

### 1. بيانات المالك

أرسل هذه البيانات حتى نثبتها داخل التطبيق وسياسة الخصوصية:

- اسم الشركة أو الجهة المالكة.
- بريد الدعم الرسمي.
- رابط موقع أو صفحة سياسة خصوصية عامة.
- اسم التطبيق النهائي بالعربي والإنجليزي.

### 2. Firebase للإشعارات

يفضل استخدام Firebase كبداية للأسباب التالية:

- Push notifications.
- Analytics اختياري.
- إعداد Android وiOS من مكان واحد.

المطلوب منك:

- إنشاء Firebase project.
- إضافة Android app بالحزمة `com.alahmad.app`.
- إضافة iOS app بنفس Bundle ID.
- تنزيل:
  - `google-services.json`
  - `GoogleService-Info.plist`

### 3. Backend

يلزم خادم إنتاجي للآتي:

- المستخدمون والأدوار.
- المجموعات والحجاج.
- البلاغات وتتبع حالتها.
- الإعلانات والجداول.
- حذف بيانات نهاية الرحلة من الخادم.

### 4. الخرائط

الحالي يفتح Google Maps برابط بحث. للنشر الأفضل:

- Google Maps SDK API key.
- إحداثيات الفنادق ونقاط التجمع.
- صلاحيات Location واضحة.

### 5. Google Play

مطلوب:

- Google Play Console account.
- App Bundle بصيغة `.aab`.
- Privacy Policy URL.
- Data Safety form.
- صور متجر واسم ووصف.
- توقيع release.

### 6. Apple App Store

مطلوب:

- Apple Developer account.
- Team ID وتوقيع داخل Xcode.
- TestFlight build.
- App Privacy details.
- Privacy Policy URL.
- Screenshots ووصف.

## أوامر مفيدة

بناء APK تجربة:

```bash
./scripts/build-android-debug.sh
```

فتح مجلد APK:

```bash
open android/app/build/outputs/apk/debug
```

فتح Android Studio:

```bash
npx cap open android
```

فتح Xcode:

```bash
npx cap open ios
```
