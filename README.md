# قافلة الحضر الطبية — منصة التسجيل

## 1. إنشاء قاعدة البيانات (Supabase)

1. أنشئ حساباً مجانياً على supabase.com وأنشئ مشروعاً جديداً.
2. من القائمة الجانبية، افتح **SQL Editor**.
3. انسخ محتوى الملف `supabase/schema.sql` كاملاً، الصقه، ثم اضغط **Run**.
4. من **Project Settings → API**، انسخ:
   - `Project URL`
   - `anon public key`

## 2. إعداد المشروع محلياً

```bash
npm install
cp .env.example .env
```

افتح `.env` وضع القيم التي نسختها من Supabase:

```
VITE_SUPABASE_URL=...
VITE_SUPABASE_ANON_KEY=...
```

```bash
npm run dev
```

## 3. تغيير كلمات المرور الافتراضية (مهم قبل القافلة)

الحسابات الافتراضية بعد تشغيل `schema.sql`:

| الحساب | كلمة المرور | الدور |
|---|---|---|
| admin | admin1234 | الإدارة العامة |
| taamin | 1234 | تأمين الدخول |
| tasjil_amm, tasjil_asnan, ... | 1234 | تسجيل حسب كل تخصص |

غيّرها من **SQL Editor** في Supabase قبل يوم القافلة:

```sql
select admin_set_password('admin', 'admin1234', 'tasjil_amm', 'كلمة-مرور-جديدة');
```

## 4. النشر على الإنترنت (Vercel)

1. ارفع المشروع إلى مستودع GitHub جديد.
2. من vercel.com، اربط المستودع.
3. أضف نفس متغيرات `.env` في إعدادات Vercel (Environment Variables).
4. اضغط Deploy.

## 5. أيام القافلة

- كل واحد يفتح رابط الموقع من هاتفه، يدخل بحسابه، ويبقى الدخول محفوظاً على جهازه طوال الأيام.
- التخصصات معدَّة مسبقاً حسب قائمة السنة الماضية (12 تخصصاً)، يمكن تعديلها من جدول `specialties` في Supabase.
