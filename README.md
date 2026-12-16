# Shawarmaty CFO

منصة مالية وإدارية مستقلة لشركة شاورمتي الأصلي. لا تحتوي الواجهة على أرقام أو حركات تجريبية. كل قيمة مالية يجب أن تأتي من Odoo فعلي، وإلا تظهر كقيمة غير متاحة.

## التقنية
- React + TypeScript + Vite
- Cloudflare Pages + Pages Functions
- واجهة عربية RTL افتراضياً مع إنجليزية LTR
- تكامل Odoo من الخادم فقط وبصلاحية قراءة

## التشغيل
```bash
npm install
npm run dev
npm run typecheck
npm run build
npm run deploy # بعد ضبط Cloudflare API token وAccount ID
```

## إعداد Cloudflare Pages
- Build command: `npm run build`
- Build output directory: `dist`
- Framework preset: Vite
- Pages Functions directory: `functions`
- إذا كان إعداد المشروع يطلب Deploy command، استخدم `npm run deploy` (لا تستخدم `npx wrangler deploy`؛ فهذا أمر Workers وليس Pages).

## إعدادات Odoo والحماية
أضف هذه القيم في Cloudflare Pages > Settings > Variables and Secrets:
- `ODOO_URL`: رابط قاعدة Odoo
- `ODOO_DB`: اسم قاعدة البيانات
- `ODOO_USERNAME`: مستخدم تكامل مخصص
- `ODOO_API_KEY`: مفتاح API لهذا المستخدم
- `CF_ACCESS_TEAM_DOMAIN`: نطاق فريق Cloudflare Access، مثال `team.cloudflareaccess.com`
- `CF_ACCESS_AUD`: Application Audience (AUD) الخاص بتطبيق Cloudflare Access

**الحماية إلزامية قبل إتاحة البيانات:** اربط النطاق بتطبيق Cloudflare Zero Trust Access واجعل السياسة تسمح فقط للمستخدمين المخولين. تتحقق الدالة من توقيع JWT وIssuer وAudience ووقت الصلاحية قبل قراءة Odoo. لا تجعل المنصة عامة ولا تكتفِ بإخفاء الرابط.

استخدم مستخدم Odoo مخصصاً بصلاحيات قراءة فقط. لا تضع الأسرار في Git أو في الواجهة. لا توجد أي عملية كتابة إلى Odoo.

## واجهة API الحالية
`GET /api/financial/overview?from=YYYY-MM-DD&to=YYYY-MM-DD`

- المصادقة على Odoo تتم من الخادم باستخدام API key.
- تتم قراءة دليل الحسابات والقيود المرحلة فقط.
- الإيرادات تعتمد على أنواع الحسابات `income` و`income_other`.
- المصروفات تعتمد على أنواع الحسابات التي تبدأ بـ `expense`.
- النقدية تعتمد على حسابات `asset_cash` حتى تاريخ نهاية الفترة.
- القراءة مقسمة إلى دفعات بحد أقصى 10,000 سطر لكل استعلام.
- عند تجاوز الحد، تُخفى الإجماليات الجزئية بدلاً من عرضها كأنها كاملة.
- لا توجد عمليات تعديل أو كتابة في Odoo.

## ضوابط قبل اعتماد النتائج
1. مراجعة تصنيف دليل الحسابات الفعلي، بما في ذلك الإيرادات والمصروفات والبنوك.
2. مطابقة ميزان المراجعة مع Odoo قبل اعتماد القوائم.
3. فحص القيود ذات التواريخ المستقبلية والقيود الافتتاحية والختامية.
4. مراجعة الحسابات غير المصنفة والاستبعادات.
5. لا يتم احتساب التدفقات النقدية أو مؤشرات الفروع دون مصادر بيانات مناسبة.

## الوحدات غير المتاحة
POS والمخزون والمشتريات غير متاحة بصلاحيات الاتصال المحاسبي الحالية؛ لذلك لا تعرض المنصة لها أرقاماً.

## الهوية
- App background: `#F4F6F8`
- Surface: `#FFFFFF`
- Navy: `#142B45`
- Primary text: `#243447`
- Accent: `#B69755`
