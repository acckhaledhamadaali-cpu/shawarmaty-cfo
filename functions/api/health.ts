export const onRequestGet: PagesFunction = async () => {
  return Response.json({
    status: 'ok',
    application: 'shawarmaty-cfo',
    environment: 'cloudflare-pages',
    dataSource: 'not-configured',
    mode: 'read-only',
  }, { headers: { 'Cache-Control': 'no-store' } });
};
