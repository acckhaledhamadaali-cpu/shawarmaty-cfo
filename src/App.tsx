import { useMemo, useState } from 'react';
import {
  Activity, ArrowDownLeft, ArrowUpRight, BarChart3, Bell, BookOpen,
  Building2, CalendarDays, CheckCircle2, ChevronDown, CircleHelp,
  FileBarChart, FileText, Gauge, Languages, LayoutDashboard, Menu,
  Moon, MoreHorizontal, Scale, Settings2, ShieldCheck, Sun, Wallet,
} from 'lucide-react';

type Language = 'ar' | 'en';
type Theme = 'light' | 'dark';

const copy = {
  ar: {
    brand: 'شاورمتي الأصلي', product: 'الإدارة المالية', overview: 'نظرة عامة',
    dashboard: 'لوحة المدير المالي', accounting: 'المحاسبة', statements: 'القوائم المالية',
    trial: 'ميزان المراجعة', ledger: 'دفتر الأستاذ', analysis: 'التحليل المالي',
    budget: 'الموازنات التقديرية', forecast: 'التوقعات والسيناريوهات',
    data: 'جودة البيانات', operations: 'العمليات التشغيلية', settings: 'الإعدادات',
    period: 'الفترة المالية', year: 'السنة الحالية', welcome: 'مرحباً بك',
    headline: 'الصورة المالية للمنشأة', subhead: 'ملخص تنفيذي للأداء المالي وجودة البيانات المحاسبية.',
    revenue: 'الإيرادات', expenses: 'المصروفات', net: 'صافي النتيجة', cash: 'النقدية والبنوك',
    compared: 'مقارنة بالفترة السابقة', snapshot: 'لقطة توضيحية للواجهة',
    trend: 'اتجاه الأداء المالي', trendSub: 'بيانات تجريبية للعرض — لا تمثل أرقاماً فعلية',
    recent: 'أحدث الحركات المحاسبية', viewAll: 'عرض دفتر الأستاذ',
    date: 'التاريخ', reference: 'المرجع', account: 'الحساب', description: 'البيان',
    debit: 'مدين', credit: 'دائن', status: 'الحالة', posted: 'مرحّل',
    sample: 'بيانات تجريبية', notConnected: 'مصدر Odoo غير متصل بعد',
    dataNote: 'لن تظهر أرقام فعلية قبل تفعيل الاتصال والتحقق من أرصدة الحسابات.',
    connect: 'حالة التكامل', readOnly: 'قراءة فقط', secure: 'اتصال آمن',
    branches: 'الفروع', noOps: 'بيانات نقاط البيع والمخزون والمشتريات غير متاحة حالياً.',
    help: 'مركز المساعدة', notifications: 'التنبيهات', profile: 'المستخدم المالي',
    search: 'بحث في القوائم والتقارير...', total: 'الإجمالي', month: 'آخر 6 أشهر',
  },
  en: {
    brand: 'Original Shawarmaty', product: 'Finance Management', overview: 'Overview',
    dashboard: 'CFO Dashboard', accounting: 'Accounting', statements: 'Financial Statements',
    trial: 'Trial Balance', ledger: 'General Ledger', analysis: 'Financial Analysis',
    budget: 'Budgeting', forecast: 'Forecasts & Scenarios',
    data: 'Data Quality', operations: 'Operations', settings: 'Settings',
    period: 'Financial period', year: 'Current year', welcome: 'Welcome back',
    headline: 'Financial position at a glance', subhead: 'Executive view of financial performance and accounting data quality.',
    revenue: 'Revenue', expenses: 'Expenses', net: 'Net result', cash: 'Cash & banks',
    compared: 'Compared with prior period', snapshot: 'Illustrative interface snapshot',
    trend: 'Financial performance trend', trendSub: 'Demo figures for layout only — not actual company data',
    recent: 'Recent journal activity', viewAll: 'Open general ledger',
    date: 'Date', reference: 'Reference', account: 'Account', description: 'Description',
    debit: 'Debit', credit: 'Credit', status: 'Status', posted: 'Posted',
    sample: 'Demo data', notConnected: 'Odoo source not connected',
    dataNote: 'Actual figures will remain hidden until the connection and account balances are validated.',
    connect: 'Integration status', readOnly: 'Read only', secure: 'Secure connection',
    branches: 'Branches', noOps: 'POS, inventory and purchase data are not currently available.',
    help: 'Help center', notifications: 'Notifications', profile: 'Finance user',
    search: 'Search reports and accounts...', total: 'Total', month: 'Last 6 months',
  },
};

const nav = [
  { key: 'dashboard', icon: LayoutDashboard, section: 'overview' },
  { key: 'statements', icon: FileBarChart, section: 'accounting' },
  { key: 'trial', icon: Scale, section: 'accounting' },
  { key: 'ledger', icon: BookOpen, section: 'accounting' },
  { key: 'analysis', icon: BarChart3, section: 'overview' },
  { key: 'budget', icon: Wallet, section: 'overview' },
  { key: 'forecast', icon: Activity, section: 'overview' },
  { key: 'data', icon: ShieldCheck, section: 'overview' },
  { key: 'operations', icon: Building2, section: 'overview' },
] as const;

const rows = [
  { date: '16/12/2026', ref: 'MISC/2026/0841', account: 'نقدية بالصندوق', description: 'إثبات حركة نقدية يومية', debit: '4,250.00', credit: '—' },
  { date: '15/12/2026', ref: 'MISC/2026/0840', account: 'مصروفات تشغيلية', description: 'تسوية مصروفات الفترة', debit: '—', credit: '1,850.00' },
  { date: '15/12/2026', ref: 'MISC/2026/0839', account: 'البنك – الحساب الجاري', description: 'تحويل بين الحسابات', debit: '8,000.00', credit: '8,000.00' },
];

const bars = [
  { label: 'يوليو', value: 52 }, { label: 'أغسطس', value: 68 },
  { label: 'سبتمبر', value: 59 }, { label: 'أكتوبر', value: 78 },
  { label: 'نوفمبر', value: 66 }, { label: 'ديسمبر', value: 88 },
];

function money(value: number, lang: Language) {
  return new Intl.NumberFormat(lang === 'ar' ? 'ar-SA' : 'en-SA', {
    style: 'currency', currency: 'SAR', maximumFractionDigits: 0,
  }).format(value);
}

export default function App() {
  const [lang, setLang] = useState<Language>('ar');
  const [theme, setTheme] = useState<Theme>('light');
  const [active, setActive] = useState('dashboard');
  const [period, setPeriod] = useState('2026');
  const t = copy[lang];
  const isAr = lang === 'ar';
  const title = useMemo(() => t[active as keyof typeof t] || t.dashboard, [active, t]);

  const kpis = [
    { label: t.revenue, value: money(0, lang), change: '—', icon: ArrowUpRight, tone: 'neutral', note: isAr ? 'بانتظار ربط البيانات' : 'Awaiting data sync' },
    { label: t.expenses, value: money(0, lang), change: '—', icon: ArrowDownLeft, tone: 'neutral', note: isAr ? 'بانتظار ربط البيانات' : 'Awaiting data sync' },
    { label: t.net, value: '—', change: '—', icon: Gauge, tone: 'neutral', note: isAr ? 'لا توجد نتيجة معتمدة' : 'No validated result' },
    { label: t.cash, value: '—', change: '—', icon: Wallet, tone: 'neutral', note: isAr ? 'يتطلب مطابقة الأرصدة' : 'Balance reconciliation required' },
  ];

  return (
    <div className={`app-shell ${theme}`} dir={isAr ? 'rtl' : 'ltr'} lang={lang}>
      <aside className="sidebar">
        <div className="brand">
          <div className="brand-mark"><Scale size={21} strokeWidth={1.7} /></div>
          <div><strong>SHAWARMATY</strong><span>CFO PLATFORM</span></div>
        </div>
        <div className="company-switch">
          <div className="company-icon"><Building2 size={17} /></div>
          <div className="company-copy"><strong>{t.brand}</strong><span>{isAr ? 'المملكة العربية السعودية' : 'Saudi Arabia'}</span></div>
          <ChevronDown size={15} />
        </div>
        <div className="nav-caption">{t.overview}</div>
        <nav>
          {nav.map((item, index) => {
            const Icon = item.icon;
            const sectionChanged = index > 0 && nav[index - 1].section !== item.section;
            return <div key={item.key}>
              {sectionChanged && <div className="nav-caption nav-gap">{t[item.section as keyof typeof t]}</div>}
              <button className={`nav-item ${active === item.key ? 'active' : ''}`} onClick={() => setActive(item.key)}>
                <Icon size={17} strokeWidth={1.7} /><span>{t[item.key as keyof typeof t]}</span>
              </button>
            </div>;
          })}
        </nav>
        <div className="sidebar-bottom">
          <div className="integration-mini"><span className="status-dot muted" /><div><strong>{t.connect}</strong><small>{t.notConnected}</small></div></div>
          <button className="nav-item"><Settings2 size={17} /><span>{t.settings}</span></button>
          <div className="sidebar-foot">SHAWARMATY CFO <span>v0.1.0</span></div>
        </div>
      </aside>

      <main className="main-area">
        <header className="topbar">
          <div className="breadcrumb"><span>{t.brand}</span><span className="crumb-sep">/</span><strong>{title}</strong></div>
          <div className="top-actions">
            <div className="search-box"><span className="search-glyph">⌕</span><input placeholder={t.search} /></div>
            <button className="icon-button" aria-label={t.notifications}><Bell size={18} /></button>
            <button className="icon-button" aria-label="Language" onClick={() => setLang(isAr ? 'en' : 'ar')}><Languages size={18} /><small>{isAr ? 'EN' : 'ع'}</small></button>
            <button className="icon-button" aria-label="Theme" onClick={() => setTheme(theme === 'light' ? 'dark' : 'light')}>{theme === 'light' ? <Moon size={18} /> : <Sun size={18} />}</button>
            <div className="avatar">م</div>
          </div>
        </header>

        <div className="page-content">
          <div className="page-heading">
            <div><div className="eyebrow">{t.welcome} · {t.brand}</div><h1>{active === 'dashboard' ? t.headline : title}</h1><p>{t.subhead}</p></div>
            <div className="heading-tools">
              <label className="period-select"><CalendarDays size={16} /><span>{t.period}</span><select value={period} onChange={e => setPeriod(e.target.value)}><option value="2026">2026</option><option value="2025">2025</option></select><ChevronDown size={14} /></label>
              <button className="export-button" onClick={() => window.print()}><FileText size={16} />{isAr ? 'طباعة الملخص' : 'Print summary'}</button>
            </div>
          </div>

          <div className="notice-bar">
            <div className="notice-icon"><ShieldCheck size={17} /></div>
            <div><strong>{t.notConnected}</strong><span>{t.dataNote}</span></div>
            <span className="demo-tag">{t.sample}</span>
          </div>

          <section className="kpi-grid" aria-label="Financial KPIs">
            {kpis.map((item, i) => {
              const Icon = item.icon;
              return <article className="kpi-card" key={item.label}>
                <div className="kpi-top"><span>{item.label}</span><div className={`kpi-icon kpi-${i}`}><Icon size={18} strokeWidth={1.7} /></div></div>
                <div className="kpi-value">{item.value}</div>
                <div className="kpi-foot"><span className="neutral-change">{item.change}</span><span>{item.note}</span></div>
              </article>;
            })}
          </section>

          <section className="content-grid">
            <article className="panel performance-panel">
              <div className="panel-header"><div><h2>{t.trend}</h2><p>{t.trendSub}</p></div><button className="more-button" aria-label="More"><MoreHorizontal size={19} /></button></div>
              <div className="chart-legend"><span><i className="legend-revenue" />{t.revenue}</span><span><i className="legend-expense" />{t.expenses}</span><small>{t.month}</small></div>
              <div className="chart-area">
                <div className="chart-y-labels"><span>100%</span><span>75%</span><span>50%</span><span>25%</span><span>0%</span></div>
                <div className="bar-chart">
                  <div className="grid-lines"><i /><i /><i /><i /><i /></div>
                  {bars.map((bar, i) => <div className="bar-group" key={bar.label}>
                    <div className="bar-pair"><span className="bar revenue-bar" style={{ height: `${bar.value}%` }} /><span className="bar expense-bar" style={{ height: `${Math.max(12, bar.value - 22)}%` }} /></div>
                    <small>{isAr ? bar.label : ['Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'][i]}</small>
                  </div>)}
                </div>
              </div>
              <div className="chart-disclaimer"><span className="status-dot muted" />{t.snapshot}</div>
            </article>

            <article className="panel data-panel">
              <div className="panel-header"><div><h2>{t.connect}</h2><p>{isAr ? 'حالة مصادر البيانات والصلاحيات' : 'Data source and access overview'}</p></div><ShieldCheck size={19} className="muted-icon" /></div>
              <div className="source-row"><div className="source-symbol"><Building2 size={17} /></div><div className="source-text"><strong>Odoo ERP</strong><span>{t.readOnly}</span></div><span className="source-state"><i />{isAr ? 'غير متصل' : 'Offline'}</span></div>
              <div className="source-details"><div><span>{isAr ? 'نطاق البيانات' : 'Data scope'}</span><strong>{isAr ? 'المحاسبة فقط' : 'Accounting only'}</strong></div><div><span>{isAr ? 'آخر مزامنة' : 'Last sync'}</span><strong>—</strong></div></div>
              <div className="data-quality"><div className="quality-head"><strong>{isAr ? 'تغطية البيانات' : 'Data coverage'}</strong><span>—</span></div><div className="quality-track"><i /></div><p>{isAr ? 'لم يبدأ فحص اكتمال البيانات بعد.' : 'Data completeness checks have not started.'}</p></div>
              <div className="secure-note"><CheckCircle2 size={15} />{t.readOnly} · {t.secure}</div>
            </article>
          </section>

          <section className="panel ledger-panel">
            <div className="panel-header ledger-heading"><div><h2>{t.recent}</h2><p>{isAr ? 'عرض توضيحي لشكل سجل الحركات' : 'Illustrative journal table layout'}</p></div><button className="text-action" onClick={() => setActive('ledger')}>{t.viewAll}<span>←</span></button></div>
            <div className="table-wrap"><table>
              <thead><tr><th>{t.date}</th><th>{t.reference}</th><th>{t.account}</th><th>{t.description}</th><th className="num">{t.debit}</th><th className="num">{t.credit}</th><th>{t.status}</th></tr></thead>
              <tbody>{rows.map(row => <tr key={row.ref}><td className="date-cell">{row.date}</td><td className="ref-cell">{row.ref}</td><td className="account-cell">{isAr ? row.account : ['Cash on hand', 'Operating expenses', 'Bank – current account'][rows.indexOf(row)]}</td><td>{isAr ? row.description : ['Daily cash movement', 'Period expense settlement', 'Inter-account transfer'][rows.indexOf(row)]}</td><td className="num amount">{row.debit}</td><td className="num amount">{row.credit}</td><td><span className="posted-badge"><i />{t.posted}</span></td></tr>)}</tbody>
            </table></div>
            <div className="table-footer"><span>{isAr ? 'السجلات المعروضة تجريبية وليست مستخرجة من Odoo.' : 'Displayed rows are sample records, not fetched from Odoo.'}</span><span>{rows.length} / 3</span></div>
          </section>

          <section className="bottom-grid">
            <div className="panel bottom-card"><div className="bottom-icon"><Activity size={18} /></div><div><h3>{t.analysis}</h3><p>{isAr ? 'تُفعّل المؤشرات بعد اكتمال تصنيف الحسابات.' : 'Ratios will activate after account mapping is validated.'}</p></div><ChevronDown size={16} /></div>
            <div className="panel bottom-card"><div className="bottom-icon"><Building2 size={18} /></div><div><h3>{t.operations}</h3><p>{t.noOps}</p></div><ChevronDown size={16} /></div>
          </section>
          <footer className="page-footer"><span>© 2026 Shawarmaty CFO</span><span>{isAr ? 'منصة الإدارة والتحليل المالي' : 'Financial management & analysis platform'}</span></footer>
        </div>
      </main>
      <button className="mobile-menu" aria-label="Menu"><Menu size={20} /></button>
    </div>
  );
}
