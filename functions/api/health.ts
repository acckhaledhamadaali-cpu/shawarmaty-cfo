type Env = { ODOO_URL?: string; ODOO_DB?: string; ODOO_USERNAME?: string; ODOO_API_KEY?: string };
export const onRequestGet: PagesFunction<Env> = async ({ env }) => {
  const configured = Boolean(env.ODOO_URL && env.ODOO_DB && env.ODOO_USERNAME && env.ODOO_API_KEY);
  return Response.json({
    status: 'ok',
    application: 'shawarmaty-cfo',
    environment: 'cloudflare-pages',
    dataSource: configured ? 'configured' : 'not-configured',
    mode: 'read-only',
  }, { headers: { 'Cache-Control': 'no-store' } });
};
