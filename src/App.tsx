import { useEffect, useState } from 'react';
import {
  Activity, ArrowDownLeft, ArrowUpRight, BarChart3, Bell, BookOpen,
  Building2, CalendarDays, CheckCircle2, ChevronDown, FileBarChart,
  FileText, Gauge, Languages, LayoutDashboard, Moon, MoreHorizontal,
  Scale, Settings2, ShieldCheck, Sun, Wallet,
} from 'lucide-react';

type Language = 'ar' | 'en';
type Theme = 'light' | 'dark';
type Overview = {
  status: 'ok' | 'partial' | 'not_configured' | 'error';
  source: string;
  period: { from: string; to: string; actual_to?: string };
  currency: string;
  totals?: { revenue: number; expenses: number; net_result: number; cash_and_banks: number | null };
  quality?: { fetched_lines: number; truncated: boolean; unclassified_lines: number; future_dated_lines?: number; draft_moves_excluded: boolean };
  recent_entries?: Array<{ id: number; date: string; reference: string; account: string; description: string; debit: number; credit: number }>;
  message?: string;
};
const copy = {
  ar: {
    brand: 'شاورمتي الأصلي', overview: 'نظرة عامة', dashboard: 'لوحة المدير المالي',
    accounting: 'المحاسبة', statements: 'القوائم المالية', trial: 'ميزان المراجعة',
    ledger: 'دفتر الأستاذ', analysis: 'التحليل المالي', budget: 'الموازنات التقديرية',
    forecast: 'التوقعات والسيناريوهات', data: 'جودة البيانات', operations: 'العمليات التشغيلية',
    settings: 'الإعدادات', period: 'الفترة المالية', welcome: 'مرحباً بك',
    headline: 'الصورة المالية للمنشأة', subhead: 'ملخص مالي مبني على بيانات Odoo الفعلية بعد التحقق منها.',
    revenue: 'الإيرادات', expenses: 'المصروفات', net: 'صافي النتيجة', cash: 'النقدية والبنوك',
    waiting: 'بانتظار البيانات', noValue: 'لا توجد بيانات معتمدة', compared: 'إجمالي الفترة المحددة',
    trend: 'اتجاه الأداء المالي', trendSub: 'سيظهر الرسم بعد اكتمال تحميل البيانات الفعلية.',
    recent: 'أحدث الحركات المحاسبية', viewAll: 'عرض دفتر الأستاذ',
    date: 'التاريخ', reference: 'المرجع', account: 'الحساب', description: 'البيان',
    debit: 'مدين', credit: 'دائن', status: 'الحالة', posted: 'مرحّل',
    notConnected: 'مصدر Odoo غير متاح', dataNote: 'لن نعرض أرقاماً حتى يتم الاتصال بالمصدر والتحقق من البيانات.',
    connect: 'حالة التكامل', readOnly: 'قراءة فقط', secure: 'لا توجد عمليات كتابة',
    branches: 'الفروع', noOps: 'بيانات نقاط البيع والمخزون والمشتريات غير متاحة بصلاحيات الاتصال الحالية.',
    notifications: 'التنبيهات', search: 'بحث في القوائم والتقارير...', month: 'الفترة المحددة',
    noTransactions: 'لا توجد حركات محاسبية لعرضها ضمن الفترة المحددة.',
    sourceReady: 'تم الاتصال بمصدر البيانات', sourceMissing: 'إعدادات الاتصال غير مكتملة',
    partial: 'تم الوصول إلى حد القراءة؛ تم إخفاء الإجماليات غير المكتملة.',
    loadError: 'تعذر تحميل البيانات المحاسبية', dataQuality: 'جودة البيانات',
    fetched: 'سطور محاسبية مقروءة', unclassified: 'سطور غير مصنفة', futureDated: 'قيود بتاريخ مستقبلي مستبعدة', truncated: 'النتائج تجاوزت حد القراءة',
    currentPeriod: 'الفترة الحالية', year: 'السنة', print: 'طباعة الملخص',
    cashUnavailable: 'تعذر تحديد أرصدة النقدية', balance: 'الأرصدة حسب دليل الحسابات',
  },
  en: {
    brand: 'Original Shawarmaty', overview: 'Overview', dashboard: 'CFO Dashboard',
    accounting: 'Accounting', statements: 'Financial Statements', trial: 'Trial Balance',
    ledger: 'General Ledger', analysis: 'Financial Analysis', budget: 'Budgeting',
    forecast: 'Forecasts & Scenarios', data: 'Data Quality', operations: 'Operations',
    settings: 'Settings', period: 'Financial period', welcome: 'Welcome back',
    headline: 'Financial position at a glance', subhead: 'Financial summary based on validated live Odoo data.',
    revenue: 'Revenue', expenses: 'Expenses', net: 'Net result', cash: 'Cash & banks',
    waiting: 'Awaiting data', noValue: 'No validated data', compared: 'Selected period total',
    trend: 'Financial performance trend', trendSub: 'The chart will appear after actual data is available.',
    recent: 'Recent journal activity', viewAll: 'Open general ledger',
    date: 'Date', reference: 'Reference', account: 'Account', description: 'Description',
    debit: 'Debit', credit: 'Credit', status: 'Status', posted: 'Posted',
    notConnected: 'Odoo source unavailable', dataNote: 'No figures will be displayed until the source is connected and validated.',
    connect: 'Integration status', readOnly: 'Read only', secure: 'No write operations',
    branches: 'Branches', noOps: 'POS, inventory and purchase data are not available with current access.',
    notifications: 'Notifications', search: 'Search reports and accounts...', month: 'Selected period',
    noTransactions: 'No journal entries are available for the selected period.',
    sourceReady: 'Connected to data source', sourceMissing: 'Connection settings are incomplete',
    partial: 'The read limit was reached; incomplete totals have been suppressed.',
    loadError: 'Unable to load accounting data', dataQuality: 'Data quality',
    fetched: 'Journal lines read', unclassified: 'Unclassified lines', futureDated: 'Future-dated entries excluded', truncated: 'Read limit exceeded',
    currentPeriod: 'Current period', year: 'Year', print: 'Print summary',
    cashUnavailable: 'Unable to determine cash balances', balance: 'Balances by chart of accounts',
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
const money = (value: number, lang: Language) => new Intl.NumberFormat(lang === 'ar' ? 'ar-SA' : 'en-SA', {
  style: 'currency', currency: 'SAR', maximumFractionDigits: 2,
}).format(value);

export default function App() {
  const [lang, setLang] = useState<Language>('ar');
  const [theme, setTheme] = useState<Theme>('light');
  const [active, setActive] = useState('dashboard');
  const [year, setYear] = useState(String(new Date().getFullYear()));
  const [overview, setOverview] = useState<Overview | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const t = copy[lang];
  const isAr = lang === 'ar';
  const from = `${year}-01-01`;
  const to = `${year}-12-31`;
  const title = t[active as keyof typeof t] || t.dashboard;

  useEffect(() => {
    const controller = new AbortController();
    setLoading(true);
    setOverview(null);
    setError('');
    fetch(`/api/financial/overview?from=${from}&to=${to}`, { signal: controller.signal })
      .then(async response => {
        const body = await response.json() as Overview;
        if (!response.ok && body.status !== 'not_configured') throw new Error(body.message || t.loadError);
        setOverview(body);
      })
      .catch(reason => { if (reason.name !== 'AbortError') setError(reason.message || t.loadError); })
      .finally(() => { if (!controller.signal.aborted) setLoading(false); });
    return () => controller.abort();
  }, [from, to, t.loadError]);

  const totals = overview?.status === 'ok' ? overview.totals : undefined;
  const kpis = [
    { label: t.revenue, value: totals ? money(totals.revenue, lang) : '—', icon: ArrowUpRight },
    { label: t.expenses, value: totals ? money(totals.expenses, lang) : '—', icon: ArrowDownLeft },
    { label: t.net, value: totals ? money(totals.net_result, lang) : '—', icon: Gauge },
    { label: t.cash, value: totals?.cash_and_banks != null ? money(totals.cash_and_banks, lang) : '—', icon: Wallet },
  ];
  const message = error || (overview?.status === 'not_configured' ? t.sourceMissing : overview?.status === 'error' ? overview.message : overview?.status === 'partial' ? t.partial : '');

  return <div className={`app-shell ${theme}`} dir={isAr ? 'rtl' : 'ltr'} lang={lang}>
    <aside className="sidebar">
      <div className="brand"><div className="brand-mark"><Scale size={21} /></div><div><strong>SHAWARMATY</strong><span>CFO PLATFORM</span></div></div>
      <div className="company-switch"><div className="company-icon"><Building2 size={17} /></div><div className="company-copy"><strong>{t.brand}</strong><span>{isAr ? 'المملكة العربية السعودية' : 'Saudi Arabia'}</span></div><ChevronDown size={15} /></div>
      <div className="nav-caption">{t.overview}</div>
      <nav>{nav.map((item, index) => { const Icon = item.icon; const changed = index > 0 && nav[index - 1].section !== item.section; return <div key={item.key}>
        {changed && <div className="nav-caption nav-gap">{t[item.section as keyof typeof t]}</div>}
        <button className={`nav-item ${active === item.key ? 'active' : ''}`} onClick={() => setActive(item.key)}><Icon size={17} /><span>{t[item.key as keyof typeof t]}</span></button>
      </div>; })}</nav>
      <div className="sidebar-bottom">
        <div className="integration-mini"><span className={`status-dot ${overview?.status === 'ok' ? 'good' : 'muted'}`} /><div><strong>{t.connect}</strong><small>{overview?.status === 'ok' ? t.sourceReady : t.notConnected}</small></div></div>
        <button className="nav-item"><Settings2 size={17} /><span>{t.settings}</span></button>
        <div className="sidebar-foot">SHAWARMATY CFO <span>v0.2.0</span></div>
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
            <label className="period-select"><CalendarDays size={16} /><span>{t.year}</span><select value={year} onChange={e => setYear(e.target.value)}>{[2027, 2026, 2025, 2024].map(y => <option key={y} value={y}>{y}</option>)}</select><ChevronDown size={14} /></label>
            <button className="export-button" onClick={() => window.print()}><FileText size={16} />{t.print}</button>
          </div>
        </div>
        <div className={`notice-bar ${overview?.status === 'ok' ? 'notice-success' : ''}`}>
          <div className="notice-icon"><ShieldCheck size={17} /></div>
          <div><strong>{loading ? (isAr ? 'جارٍ تحميل البيانات...' : 'Loading data...') : message || t.sourceReady}</strong><span>{message || t.dataNote}</span></div>
          <span className="source-label">{overview?.status === 'ok' ? 'ODOO' : 'DATA SOURCE'}</span>
        </div>
        <section className="kpi-grid">{kpis.map((item, i) => { const Icon = item.icon; return <article className="kpi-card" key={item.label}>
          <div className="kpi-top"><span>{item.label}</span><div className={`kpi-icon kpi-${i}`}><Icon size={18} /></div></div>
          <div className="kpi-value">{loading ? '…' : item.value}</div>
          <div className="kpi-foot"><span>{totals ? t.compared : t.waiting}</span></div>
        </article>; })}</section>
        <section className="content-grid">
          <article className="panel performance-panel">
            <div className="panel-header"><div><h2>{t.trend}</h2><p>{t.trendSub}</p></div><MoreHorizontal size={19} className="muted-icon" /></div>
            <div className="empty-state"><BarChart3 size={28} /><strong>{t.waiting}</strong><span>{t.trendSub}</span></div>
          </article>
          <article className="panel data-panel">
            <div className="panel-header"><div><h2>{t.connect}</h2><p>{isAr ? 'حالة مصدر البيانات المحاسبية' : 'Accounting data source status'}</p></div><ShieldCheck size={19} className="muted-icon" /></div>
            <div className="source-row"><div className="source-symbol"><Building2 size={17} /></div><div className="source-text"><strong>Odoo ERP</strong><span>{t.readOnly}</span></div><span className={`source-state ${overview?.status === 'ok' ? 'state-good' : ''}`}><i />{overview?.status === 'ok' ? (isAr ? 'متصل' : 'Connected') : (isAr ? 'غير متصل' : 'Offline')}</span></div>
            <div className="source-details"><div><span>{isAr ? 'الفترة' : 'Period'}</span><strong>{from} — {to}</strong></div><div><span>{isAr ? 'العملة' : 'Currency'}</span><strong>{overview?.currency || 'SAR'}</strong></div></div>
            <div className="data-quality"><div className="quality-head"><strong>{t.dataQuality}</strong><span>{overview?.quality ? overview.quality.fetched_lines : '—'}</span></div><p>{overview?.quality ? `${t.fetched}: ${overview.quality.fetched_lines} · ${t.unclassified}: ${overview.quality.unclassified_lines} · ${t.futureDated}: ${overview.quality.future_dated_lines ?? 0}` : t.waiting}</p>{overview?.quality?.truncated && <p className="warning-text">{t.truncated}</p>}</div>
            <div className="secure-note"><CheckCircle2 size={15} />{t.readOnly} · {t.secure}</div>
          </article>
        </section>
        <section className="panel ledger-panel">
          <div className="panel-header ledger-heading"><div><h2>{t.recent}</h2><p>{t.balance}</p></div><button className="text-action" onClick={() => setActive('ledger')}>{t.viewAll}<span>←</span></button></div>
          <div className="table-wrap"><table>
            <thead><tr><th>{t.date}</th><th>{t.reference}</th><th>{t.account}</th><th>{t.description}</th><th className="num">{t.debit}</th><th className="num">{t.credit}</th><th>{t.status}</th></tr></thead>
            <tbody>{(overview?.recent_entries || []).map(entry => <tr key={entry.id}>
              <td className="date-cell">{entry.date}</td><td className="ref-cell">{entry.reference}</td><td className="account-cell">{entry.account}</td><td>{entry.description}</td>
              <td className="num amount">{money(entry.debit, lang)}</td><td className="num amount">{money(entry.credit, lang)}</td>
              <td><span className="posted-badge"><i />{t.posted}</span></td>
            </tr>)}</tbody>
          </table></div>
          {!loading && !(overview?.recent_entries?.length) && <div className="empty-table">{t.noTransactions}</div>}
        </section>
        <section className="bottom-grid">
          <div className="panel bottom-card"><div className="bottom-icon"><Activity size={18} /></div><div><h3>{t.analysis}</h3><p>{isAr ? 'لن يتم احتساب النسب قبل اعتماد القوائم المالية.' : 'Ratios will be calculated only after statements are validated.'}</p></div></div>
          <div className="panel bottom-card"><div className="bottom-icon"><Building2 size={18} /></div><div><h3>{t.operations}</h3><p>{t.noOps}</p></div></div>
        </section>
        <footer className="page-footer"><span>© {new Date().getFullYear()} Shawarmaty CFO</span><span>{isAr ? 'منصة الإدارة والتحليل المالي' : 'Financial management & analysis platform'}</span></footer>
      </div>
    </main>
  </div>;
}
