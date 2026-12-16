type Env = {
  ODOO_URL?: string;
  ODOO_DB?: string;
  ODOO_USERNAME?: string;
  ODOO_API_KEY?: string;
  CF_ACCESS_TEAM_DOMAIN?: string;
  CF_ACCESS_AUD?: string;
};
type RpcResult<T> = { result?: T; error?: { data?: { message?: string }; message?: string } };
type Account = { id: number; code?: string; name?: string; account_type?: string };
type MoveLine = {
  id: number; date: string; debit: number; credit: number; balance: number;
  account_id: [number, string] | false;
  move_id?: [number, string] | false;
  name?: string;
};
const PAGE_SIZE = 1000;
const MAX_LINES = 10000;

function json(data: unknown, status = 200) {
  return Response.json(data, { status, headers: { 'Cache-Control': 'no-store' } });
}
function validDate(value: string | null): value is string {
  return !!value && /^\d{4}-\d{2}-\d{2}$/.test(value) && !Number.isNaN(Date.parse(value));
}
function decodeBase64Url(value: string): Uint8Array {
  const normalized = value.replace(/-/g, '+').replace(/_/g, '/');
  const binary = atob(normalized.padEnd(Math.ceil(normalized.length / 4) * 4, '='));
  return Uint8Array.from(binary, char => char.charCodeAt(0));
}
async function requireCloudflareAccess(request: Request, teamDomain: string, audience: string) {
  const token = request.headers.get('Cf-Access-Jwt-Assertion');
  if (!token) return false;
  const parts = token.split('.');
  if (parts.length !== 3) return false;
  try {
    const header = JSON.parse(new TextDecoder().decode(decodeBase64Url(parts[0]))) as { kid?: string; alg?: string };
    const claims = JSON.parse(new TextDecoder().decode(decodeBase64Url(parts[1]))) as {
      aud?: string | string[]; exp?: number; nbf?: number; iss?: string;
    };
    if (header.alg !== 'RS256' || !header.kid || !claims.exp || claims.exp <= Date.now() / 1000) return false;
    if (claims.nbf && claims.nbf > Date.now() / 1000) return false;
    if (claims.iss !== `https://${teamDomain}`) return false;
    const audiences = Array.isArray(claims.aud) ? claims.aud : [claims.aud];
    if (!audiences.includes(audience)) return false;
    const response = await fetch(`https://${teamDomain}/cdn-cgi/access/certs`);
    if (!response.ok) return false;
    const certs = await response.json() as { keys?: JsonWebKey[] };
    const jwk = certs.keys?.find(key => (key as JsonWebKey & { kid?: string }).kid === header.kid);
    if (!jwk) return false;
    const publicKey = await crypto.subtle.importKey('jwk', jwk, {
      name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256',
    }, false, ['verify']);
    return crypto.subtle.verify('RSASSA-PKCS1-v1_5', publicKey, decodeBase64Url(parts[2]), new TextEncoder().encode(`${parts[0]}.${parts[1]}`));
  } catch {
    return false;
  }
}
async function rpc<T>(base: string, service: string, method: string, args: unknown[]): Promise<T> {
  const response = await fetch(`${base}/jsonrpc`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ jsonrpc: '2.0', method: 'call', params: { service, method, args }, id: Date.now() }),
  });
  const payload = await response.json() as RpcResult<T>;
  if (!response.ok || payload.error || payload.result === undefined) {
    throw new Error(payload.error?.data?.message || payload.error?.message || `Odoo RPC failed (${response.status})`);
  }
  return payload.result;
}
async function execute<T>(base: string, db: string, uid: number, key: string, model: string, method: string, args: unknown[]) {
  return rpc<T>(base, 'object', 'execute_kw',
    [db, uid, key, model, method, args[0] ?? [], args[1] ?? {}]);
}
async function readAll<T>(base: string, db: string, uid: number, key: string, model: string, domain: unknown[], fields: string[]) {
  const all: T[] = [];
  let offset = 0;
  while (offset < MAX_LINES) {
    const batch = await execute<T[]>(base, db, uid, key, model, 'search_read',
      [domain, { fields, limit: PAGE_SIZE, offset, order: 'id asc' }]);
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
  const { ODOO_URL, ODOO_DB, ODOO_USERNAME, ODOO_API_KEY, CF_ACCESS_TEAM_DOMAIN, CF_ACCESS_AUD } = env;
  if (!CF_ACCESS_TEAM_DOMAIN || !CF_ACCESS_AUD) {
    return json({ status: 'not_protected', source: 'odoo', message: 'Cloudflare Access must protect this application before financial data can be served.' }, 503);
  }
  if (!await requireCloudflareAccess(request, CF_ACCESS_TEAM_DOMAIN, CF_ACCESS_AUD)) {
    return json({ status: 'unauthorized', source: 'odoo', message: 'A valid Cloudflare Access session is required.' }, 401);
  }
  if (!ODOO_URL || !ODOO_DB || !ODOO_USERNAME || !ODOO_API_KEY) {
    return json({ status: 'not_configured', source: 'odoo', message: 'ODOO_URL, ODOO_DB, ODOO_USERNAME and ODOO_API_KEY must be configured as server secrets.' }, 503);
  }
  const base = ODOO_URL.replace(/\/+$/, '');
  const today = new Date(Date.now() + 3 * 60 * 60 * 1000).toISOString().slice(0, 10);
  const actualTo = to < today ? to : today;
  try {
    const uid = await rpc<number>(base, 'common', 'authenticate', [ODOO_DB, ODOO_USERNAME, ODOO_API_KEY, {}]);
    if (!uid) throw new Error('Odoo authentication failed. Verify API key, database and user access.');

    const accounts = await execute<Account[]>(base, ODOO_DB, uid, ODOO_API_KEY, 'account.account', 'search_read',
      [[], { fields: ['id', 'code', 'name', 'account_type'], limit: 10000, order: 'code asc' }]);
    const accountTypes = new Map(accounts.map(account => [account.id, account.account_type || '']));
    const periodResult = await readAll<MoveLine>(base, ODOO_DB, uid, ODOO_API_KEY, 'account.move.line',
      [['date', '>=', from], ['date', '<=', actualTo], ['parent_state', '=', 'posted']],
      ['id', 'date', 'debit', 'credit', 'balance', 'account_id']);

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

    const recentEntries = await execute<MoveLine[]>(base, ODOO_DB, uid, ODOO_API_KEY, 'account.move.line', 'search_read',
      [[['date', '>=', from], ['date', '<=', actualTo], ['parent_state', '=', 'posted']],
        { fields: ['id', 'date', 'debit', 'credit', 'account_id', 'move_id', 'name'], limit: 8, order: 'date desc, id desc' }]);

    const cashAccountIds = new Set(accounts.filter(account => account.account_type === 'asset_cash').map(account => account.id));
    const cashResult = cashAccountIds.size ? await readAll<MoveLine>(base, ODOO_DB, uid, ODOO_API_KEY, 'account.move.line',
      [['date', '<=', actualTo], ['parent_state', '=', 'posted'], ['account_id', 'in', [...cashAccountIds]]],
      ['id', 'date', 'balance', 'account_id']) : { rows: [] as MoveLine[], truncated: false };
    let cash: number | null = 0;
    if (!accounts.length || !cashAccountIds.size || cashResult.truncated || periodResult.truncated) cash = null;
    else for (const line of cashResult.rows) {
      const accountId = Array.isArray(line.account_id) ? line.account_id[0] : 0;
      if (cashAccountIds.has(accountId)) cash += Number(line.balance || 0);
    }

    const futureDatedLines = to > today ? await execute<number>(base, ODOO_DB, uid, ODOO_API_KEY, 'account.move.line', 'search_count',
      [[['date', '>', today], ['date', '<=', to], ['date', '>=', from], ['parent_state', '=', 'posted']]]) : 0;

    if (periodResult.truncated) return json({
      status: 'partial', source: 'odoo', period: { from, to, actual_to: actualTo }, currency: 'SAR',
      quality: { fetched_lines: periodResult.rows.length, truncated: true, unclassified_lines: unclassified, draft_moves_excluded: true, cash_balance_complete: false },
      message: 'The journal line read limit was reached. Totals are suppressed to avoid presenting partial figures as final.',
    });

    return json({
      status: 'ok',
      source: 'odoo',
      period: { from, to, actual_to: actualTo },
      currency: 'SAR',
      totals: { revenue, expenses, net_result: revenue - expenses, cash_and_banks: cash },
      recent_entries: recentEntries.map(line => ({
        id: line.id,
        date: line.date,
        reference: Array.isArray(line.move_id) ? line.move_id[1] : `MOVE/${line.id}`,
        account: Array.isArray(line.account_id) ? line.account_id[1] : 'Unknown account',
        description: line.name || '',
        debit: Number(line.debit || 0),
        credit: Number(line.credit || 0),
      })),
      quality: {
        fetched_lines: periodResult.rows.length,
        truncated: periodResult.truncated || cashResult.truncated,
        unclassified_lines: unclassified,
        future_dated_lines: futureDatedLines,
        draft_moves_excluded: true,
        cash_balance_complete: cash !== null,
      },
    });
  } catch (error) {
    return json({ status: 'error', source: 'odoo', message: error instanceof Error ? error.message : 'Unknown Odoo integration error' }, 502);
  }
};
