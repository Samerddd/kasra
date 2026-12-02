# ربط كسرة بـ LogNest

يشغّل هذا الأمر موقع كسرة وخادم الإرسال المحلي باستخدام Node.js 24.

```sh
node --env-file=.env.lognest.local scripts/serve-lognest.mjs
```

اضبط `LOGNEST_URL` و`LOGNEST_API_KEY` في الملف المحلي بحسب `.env.lognest.example`. افتح [كسرة محليًا](http://127.0.0.1:4173) واختر مشروع «كسرة» في LogNest لعرض أخطاء المتصفح. ترسل الواجهة نوع الخطأ واسم الصفحة فقط. يبقى مفتاح LogNest في الخادم.

للبيئة المنشورة، عرّف المتغيرين نفسيهما على الخادم الذي يشغّل مسار `/api/telemetry` واستخدم عنوان HTTPS لخدمة LogNest يستطيع ذلك الخادم الوصول إليه.
