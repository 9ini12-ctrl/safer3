# UTQ Ambassadors (Netlify + GitHub) — مزامنة مركزية بدون قاعدة بيانات تقليدية

هذه النسخة تعمل كـ Static Site على Netlify، لكن **البيانات مشتركة بين جميع الأجهزة** عبر **Netlify Blobs** (مخزن Key/Value مدمج في Netlify). 

## كيف تعمل المزامنة
- صفحات السفير/الفرع/الإدارة **تجلب أحدث البيانات تلقائيًا** من:
  - `GET /api/data` (Netlify Function → Blobs) 
- صفحة إدارة البيانات تحفظ البيانات مركزيًا عبر:
  - `POST /api/data` (يتطلب مفتاح الإدارة)

> لا تزال الواجهة تحتفظ بنسخة محلية (cache) في المتصفح لتسريع العرض وللاحتياط إذا انقطع الاتصال.

## إعداد لازم على Netlify (مرة واحدة)
1) في لوحة Netlify → Environment Variables
2) أضف متغير:
- `UTQ_ADMIN_KEY` = أي قيمة سرية تختارها

ثم عند فتح `admin.html` أو `data.html` سيطلب منك إدخال المفتاح (يحفظ في sessionStorage).

> ملاحظة: لا تحفظ بيانات حساسة جدًا داخل Blobs. 

## الصفحات
- `index.html` صفحة الدخول برمز وصول
- `ambassador.html` صفحة السفير
- `branch.html` صفحة الفرع
- `admin.html` صفحة الإدارة
- `data.html` صفحة إدارة البيانات (رفع CSV + تصدير/استيراد JSON)

## الكوبونات (منع التكرار بين السفراء)
توزيع الكوبون يتم مركزيًا عبر:
- `POST /api/claim_coupon`
ويتم قفل التعديل بطريقة optimistic عبر ETag/onlyIfMatch لتقليل التعارض. 

## ملفات CSV
### مفصل التبرعات
Headers:
- مبلغ التبرع, تاريخ التبرع, كود الإحالة
OR
- amount, date, referral

### قائمة الصناديق
Headers:
- مبلغ الصندوق, هدف الصندوق, رقم جوال المنشئ, تاريخ الانشاء
OR
- amount, goal, phone, date

### السفراء
Headers:
- اسم السفير, رقم الجوال, كود الإحالة, الفرع
OR
- name, phone, referral, branch

### الكوبونات
Headers:
- الكوبون, الشركة, مخفي/ظاهر
OR
- code, company, status

## تخصيص سريع
- رابط إنشاء الصناديق: من `ambassador.html` ابحث عن `createBtn.href`
- ألوان/ستايل: `assets/app.css`
- منطق الحساب/الترتيب: `assets/app.js`
