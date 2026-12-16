type Env = {
  ODOO_URL?: string;
  ODOO_DB?: string;
  ODOO_USERNAME?: string;
  ODOO_API_KEY?: string;
};
type RpcResult<T> = { result?: T; error?: { data?: { message?: string }; message?: string } };
type Account = { id: number; code?: string; name?: string; account_type?: string };
type MoveLine = {
  id: number; date: string; debit: number; credit: number; balance: number;
  account_id: [number, string] | false;
};
const PAGE_SIZE = 1000;
const MAX_LINES = 10000;

function json(data: unknown, status = 200) {
  return Response.json(data, { status, headers: { 'Cache-Control': 'no-store' } });
}
function validDate(value: string | null): value is string {
  return !!value && /^\d{4}-\d{2}-\d{2}$/.test(value) && !Number.isNaN(Date.parse(value));
}
async function rpc<T>(url: string, service: string, method: string, args: unknown[], cookie?: string): Promise<{ data: T; cookie?: string }> {
  const response = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', ...(cookie ? { Cookie: cookie } : {}) },
    body: JSON.stringify({ jsonrpc: '2.0', method: 'call', params: { service, method, args }, id: Date.now() }),
  });
  const setCookie = response.headers.get('set-cookie') || '';
  const session = setCookie.match(/(?:^|,\s*)session_id=([^;]+)/i)?.[1];
  const payload = await response.json() as RpcResult<T>;
  if (!response.ok || payload.error || payload.result === undefined) {
    throw new Error(payload.error?.data?.message || payload.error?.message || `Odoo RPC failed (${response.status})`);
  }
  return { data: payload.result, cookie: session ? `session_id=${session}` : cookie };
}
async function execute<T>(base: string, db: string, uid: number, key: string, model: string, method: string, args: unknown[], cookie: string) {
  const result = await rpc<T>(`${base}/jsonrpc`, 'object', 'execute_kw',
    [db, uid, key, model, method, args[0] ?? [], args[1] ?? {}], cookie);
  return result.data;
}
async function readAll<T>(base: string, db: string, uid: number, key: string, model: string, domain: unknown[], fields: string[], cookie: string) {
  const all: T[] = [];
  let offset = 0;
  while (offset < MAX_LINES) {
    const batch = await execute<T[]>(base, db, uid, key, model, 'search_read',
      [domain, { fields, limit: PAGE_SIZE, offset, order: 'id asc' }], cookie);
    all.push(...batch);
    if (batch.length < PAGE_SIZE) return { rows: all, truncated: false };
    offset += batch.length;
  }
  return { rows: all, truncated: true };
}

export const onRequestGet: PagesFunction<Env> = async ({ request, env }) => {
  const url = new URL(request.url);
  const from = url.searchParams.get('from');
  const to = url.searchParams.get('to');
  if (!validDate(from) || !validDate(to) || from > to) {
    return json({ status: 'error', message: 'Invalid date range. Use YYYY-MM-DD.' }, 400);
  }
  const { ODOO_URL, ODOO_DB, ODOO_USERNAME, ODOO_API_KEY } = env;
  if (!ODOO_URL || !ODOO_DB || !ODOO_USERNAME || !ODOO_API_KEY) {
    return json({ status: 'not_configured', source: 'odoo', message: 'ODOO_URL, ODOO_DB, ODOO_USERNAME and ODOO_API_KEY must be configured as server secrets.' }, 503);
  }
  const base = ODOO_URL.replace(/\/+$/, '');
  try {
    const authResponse = await fetch(`${base}/web/session/authenticate`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ jsonrpc: '2.0', method: 'call', params: { db: ODOO_DB, login: ODOO_USERNAME, password: ODOO_API_KEY }, id: 1 }),
    });
    const auth = await authResponse.json() as { result?: { uid?: number }; error?: { data?: { message?: string }; message?: string } };
    const cookieHeader = authResponse.headers.get('set-cookie') || '';
    const sessionId = cookieHeader.match(/(?:^|,\s*)session_id=([^;]+)/i)?.[1];
    if (!authResponse.ok || !auth.result?.uid || !sessionId) {
      throw new Error(auth.error?.data?.message || auth.error?.message || 'Odoo authentication failed. Verify API key, database and user access.');
    }
    const uid = auth.result.uid;
    const cookie = `session_id=${sessionId}`;

    const accounts = await execute<Account[]>(base, ODOO_DB, uid, ODOO_API_KEY, 'account.account', 'search_read',
      [[], { fields: ['id', 'code', 'name', 'account_type'], limit: 10000, order: 'code asc' }], cookie);
    const accountTypes = new Map(accounts.map(account => [account.id, account.account_type || '']));
    const periodResult = await readAll<MoveLine>(base, ODOO_DB, uid, ODOO_API_KEY, 'account.move.line',
      [['date', '>=', from], ['date', '<=', to], ['parent_state', '=', 'posted']],
      ['id', 'date', 'debit', 'credit', 'balance', 'account_id'], cookie);

    let revenue = 0;
    let expenses = 0;
    let unclassified = 0;
    for (const line of periodResult.rows) {
      const accountId = Array.isArray(line.account_id) ? line.account_id[0] : 0;
      const type = accountTypes.get(accountId) || '';
      if (type === 'income' || type === 'income_other') revenue += -Number(line.balance || 0);
      else if (type.startsWith('expense')) expenses += Number(line.balance || 0);
      else if (!type) unclassified++;
    }

    const cashAccountIds = new Set(accounts.filter(account => account.account_type === 'asset_cash').map(account => account.id));
    const cashResult = cashAccountIds.size ? await readAll<MoveLine>(base, ODOO_DB, uid, ODOO_API_KEY, 'account.move.line',
      [['date', '<=', to], ['parent_state', '=', 'posted'], ['account_id', 'in', [...cashAccountIds]]],
      ['id', 'date', 'balance', 'account_id'], cookie) : { rows: [] as MoveLine[], truncated: false };
    let cash: number | null = 0;
    if (!accounts.length || !cashAccountIds.size || cashResult.truncated || periodResult.truncated) cash = null;
    else for (const line of cashResult.rows) {
      const accountId = Array.isArray(line.account_id) ? line.account_id[0] : 0;
      if (cashAccountIds.has(accountId)) cash += Number(line.balance || 0);
    }

    if (periodResult.truncated) return json({
      status: 'partial', source: 'odoo', period: { from, to }, currency: 'SAR',
      quality: { fetched_lines: periodResult.rows.length, truncated: true, unclassified_lines: unclassified, draft_moves_excluded: true, cash_balance_complete: false },
      message: 'The journal line read limit was reached. Totals are suppressed to avoid presenting partial figures as final.',
    });

    return json({
      status: 'ok',
      source: 'odoo',
      period: { from, to },
      currency: 'SAR',
      totals: { revenue, expenses, net_result: revenue - expenses, cash_and_banks: cash },
      quality: {
        fetched_lines: periodResult.rows.length,
        truncated: periodResult.truncated || cashResult.truncated,
        unclassified_lines: unclassified,
        draft_moves_excluded: true,
        cash_balance_complete: cash !== null,
      },
    });
  } catch (error) {
    return json({ status: 'error', source: 'odoo', message: error instanceof Error ? error.message : 'Unknown Odoo integration error' }, 502);
  }
};
