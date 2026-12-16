type Env = {
  ODOO_URL?: string; ODOO_DB?: string; ODOO_USERNAME?: string; ODOO_API_KEY?: string;
  CF_ACCESS_TEAM_DOMAIN?: string; CF_ACCESS_AUD?: string;
};
export const onRequestGet: PagesFunction<Env> = async ({ env }) => {
  const odooConfigured = Boolean(env.ODOO_URL && env.ODOO_DB && env.ODOO_USERNAME && env.ODOO_API_KEY);
  const accessConfigured = Boolean(env.CF_ACCESS_TEAM_DOMAIN && env.CF_ACCESS_AUD);
  return Response.json({
    status: 'ok',
    application: 'shawarmaty-cfo',
    environment: 'cloudflare-pages',
    dataSource: odooConfigured ? 'configured' : 'not-configured',
    accessProtection: accessConfigured ? 'configured' : 'not-configured',
    mode: 'read-only',
  }, { headers: { 'Cache-Control': 'no-store' } });
};
