# تطبيق الأحمد

منصة تربط الحاج بمتعهده ومرشديه: زر «أنا تائه»، وبلاغ طبي، وخريطة للمشاعر تعمل دون شبكة.

[![Deploy to Render](https://render.com/images/deploy-to-render-button.svg)](https://render.com/deploy?repo=https://github.com/noor-muhannad/al-ahmad-platform/tree/platform-v2)

## 1. نسخة تجريبية مجانية على الإنترنت

1. اضغطي زر **Deploy to Render** أعلاه وسجّلي الدخول.
2. اكتبي `ADMIN_USERNAME` (بالإنجليزية، 3 أحرف أو أكثر) و`ADMIN_PASSWORD` (8 أحرف أو أكثر)، ثم وافقي على النشر.
3. انتظري حتى ينتهي البناء، ثم افتحي الرابط المنتهي بـ `onrender.com`.
4. سجّلي الدخول، وسيطلب التطبيق تغيير كلمة المرور.

**للتجربة فقط:** تنام النسخة المجانية بعد 15 دقيقة دون استعمال وتحتاج نحو دقيقة لتستيقظ، ولا يعمل تصعيد البلاغات وهي نائمة. وتنتهي قاعدة بياناتها بعد 30 يوماً. لا تُدخلوا فيها معلومات حجاج حقيقيين.

### تجربة كاملة

1. من **الحملات** أنشئي حملة، واكتبي موقع الفندق ونقطة التجمع.
2. من **الحسابات** أنشئي متعهداً ومرشداً مع رقم هاتف لكل منهما، ثم حاجاً دون كلمة مرور.
3. اضغطي **إصدار بطاقة وسوار** على حساب الحاج، وامسحي بطاقة الدخول بكاميرا هاتف ثانٍ.
4. ادخلي بحساب المرشد على هاتف ثالث.
5. من هاتف الحاج اضغطي **أنا تائه**، ومن هاتف المرشد اضغطي **أنا في الطريق**.
6. شغّلي وضع الطيران على هاتف الحاج، وأرسلي بلاغاً، ثم أعيدي الشبكة.

## 2. تشغيل على جهازكِ

يلزم Docker Desktop.

```bash
cp .env.example .env      # ثم املئي القيم، وطريقة توليد كل قيمة مكتوبة داخله
docker compose up --build
```

افتحي http://localhost:8080. الهواتف لا تعطي الموقع إلا لعنوان HTTPS، لذلك جرّبي الهاتف على النسخة التجريبية.

## 3. النشر للموسم على خادم مستأجر

**المقترح للبداية:** خادم Ubuntu بأربعة معالجات مخصصة وذاكرة 16GB. للتجارب الصغيرة يكفي معالجان و4GB، مع تعديل `PG_SHARED_BUFFERS` و`PG_CACHE`.

1. اشتري اسم نطاق، وأضيفي له سجل `A` يشير إلى عنوان الخادم.
2. ادخلي إلى الخادم وثبّتي Docker حسب [دليله الرسمي](https://docs.docker.com/engine/install/ubuntu/).
3. افتحي المنافذ 22 و80 و443 فقط:
   ```bash
   sudo ufw allow 22 && sudo ufw allow 80 && sudo ufw allow 443 && sudo ufw enable
   ```
4. انسخي المشروع واملئي الإعدادات:
   ```bash
   git clone -b platform-v2 https://github.com/noor-muhannad/al-ahmad-platform.git
   cd al-ahmad-platform && cp .env.example .env && nano .env
   ```
   اكتبي `PUBLIC_URL=https://اسم-النطاق` و`DOMAIN` و`CERT_EMAIL` مع بقية القيم.
5. أنشئي شهادة HTTPS مرة واحدة، ثم شغّلي المنصة:
   ```bash
   bash deploy/first-certificate.sh
   docker compose -f docker-compose.yml -f docker-compose.prod.yml up -d --build
   ```
6. تأكدي: `https://اسم-النطاق/api/health` يجب أن يعرض `"ok":true`.
7. بعد أول دخول احذفي `ADMIN_PASSWORD` من ملف `.env`.

**احفظي `DATA_KEY` في مكان آمن خارج الخادم.** من دونه لا تُقرأ المعلومات الصحية وأرقام الجوازات، حتى من النسخ الاحتياطية.

### التحديث

```bash
git pull && docker compose -f docker-compose.yml -f docker-compose.prod.yml up -d --build
```

### النسخ الاحتياطي

تُحفظ نسخة كل يوم في مجلد `backups` وتبقى آخر 7. انقليها إلى جهاز آخر أيضاً، فالنسخة الموجودة على الخادم نفسه تضيع معه:

```bash
scp "USER@SERVER:al-ahmad-platform/backups/*.dump" ./my-backups/
bash deploy/restore.sh backups/اسم-النسخة.dump      # للاسترجاع
```

جرّبي الاسترجاع مرة قبل الموسم.

### المراقبة

- `bash deploy/status.sh` يعرض حالة الأجزاء والقرص والنسخ الاحتياطية وأخطاء آخر يوم.
- سجّلي عنوان `/api/health` في خدمة مراقبة خارجية تنبّهكِ بالبريد أو الهاتف إذا توقف الخادم.

### زيادة القدرة

1. كبّري الخادم من لوحة المستضيف. هذا أبسط حل ويكفي غالباً.
2. شغّلي أكثر من نسخة من الخادم على الجهاز نفسه:
   ```bash
   docker compose -f docker-compose.yml -f docker-compose.prod.yml up -d --scale api=3
   docker compose -f docker-compose.yml -f docker-compose.prod.yml restart web
   ```
3. بعدها انقلي PostgreSQL إلى خادم مستقل بتغيير `DATABASE_URL`.

خادم واحد يعني نقطة توقف واحدة. جهّزي خادماً ثانياً جاهزاً للتشغيل من النسخة الاحتياطية أيام الذروة.

## 4. الاختبارات

```bash
cd app && npm ci && npm test
cd ../backend && npm ci && TEST_DATABASE_URL=postgres://... TEST_REDIS_URL=redis://... npm test
```

### اختبار الضغط

على قاعدة بيانات تجريبية فقط:

```bash
LOAD_TEST=yes DATABASE_URL=postgres://... node load/seed.mjs 5000
k6 run -e BASE=https://عنوان-التجربة load/k6.js     # أو من دون k6: BASE=... node load/run.mjs
```

نتيجة 26-12-2026 بواسطة `load/run.mjs`، على جهاز بمعالجين وذاكرة 7GB يشغّل نسختين من الخادم وPostgreSQL وRedis وNginx وبرنامج الاختبار معاً. 5000 حاج و50 مرشداً متصلون في وقت واحد، و500 بلاغ في نحو دقيقتين:

| العملية | العدد | 95% خلال | الأبطأ |
| --- | --- | --- | --- |
| فتح التطبيق | 5000 | 8ms | 249ms |
| إرسال الموقع | 5000 | 6ms | 72ms |
| إرسال البلاغ | 500 | 10ms | 128ms |
| وصول البلاغ إلى المرشد | 500 | 8ms | 128ms |

لم يضع أي بلاغ. القياس على جهاز واحد دون شبكة الهاتف، لذلك يجب إعادته على الخادم الحقيقي. ملف `load/k6.js` لم يُشغَّل بعد.

## 5. الخصوصية

- يُحذف كل موقع وملاحظة بلاغ بعد 30 يوماً من تسجيله (`LOCATION_RETENTION_DAYS`)، وتبقى في النسخ الاحتياطية 7 أيام بعدها.
- يُحفظ آخر موقع فتح فيه الحاج التطبيق، وموقع كل بلاغ، دون سجل لتحركاته.
- المعلومات الصحية وأرقام الجوازات مشفّرة في قاعدة البيانات.
- يسجّل الخادم من اطّلع على بيانات الحجاج ومن عدّلها.

## 6. المجلدات

| المجلد | المحتوى |
| --- | --- |
| `app/src` | واجهة التطبيق |
| `backend` | الخادم: NestJS وPostgreSQL وRedis |
| `deploy` | Nginx وHTTPS والنسخ الاحتياطي والمراقبة |
| `load` | اختبار الضغط |
| `app/server` | خادم v14 القديم، للرجوع إليه |

## 7. المصادر

بيانات الخريطة © [OpenStreetMap](https://www.openstreetmap.org/copyright) (ODbL). الأيقونات: Tabler Icons (MIT). الخط: IBM Plex Sans Arabic (OFL).
