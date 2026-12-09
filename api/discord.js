export const config = { runtime: 'edge' };

export default async function handler(request) {
  const url = new URL(request.url);
  if (url.pathname === '/' || url.pathname === '/health' || url.pathname === '/api/health') {
    return new Response(JSON.stringify({ ok: true, service: 'discord-edge-relay' }), {
      status: 200,
      headers: { 'content-type': 'application/json' },
    });
  }

  let discordPath = url.searchParams.get('__path') || '';
  const fwdParams = new URLSearchParams(url.searchParams);
  fwdParams.delete('__path');
  const qs = fwdParams.toString();

  if (!discordPath) {
    return new Response(JSON.stringify({ ok: true, service: 'discord-edge-relay' }), {
      status: 200,
      headers: { 'content-type': 'application/json' },
    });
  }

  const targetUrl = 'https://discord.com/api/' + discordPath.replace(/^\/+/, '') + (qs ? ('?' + qs) : '');
  const fwdHeaders = new Headers(request.headers);
  for (const h of [
    'host', 'connection', 'content-length',
    'x-forwarded-for', 'x-forwarded-host', 'x-forwarded-proto', 'x-real-ip',
    'x-vercel-id', 'x-vercel-forwarded-for', 'x-vercel-ip-country', 'x-vercel-ip-city',
    'x-vercel-ip-country-region', 'x-vercel-ip-latitude', 'x-vercel-ip-longitude',
    'x-vercel-ip-timezone', 'x-vercel-deployment-url', 'x-vercel-proxied-for',
    'cf-connecting-ip', 'cf-ray', 'cf-visitor', 'cf-ipcountry', 'x-relay-secret'
  ]) {
    fwdHeaders.delete(h);
  }

  const init = {
    method: request.method,
    headers: fwdHeaders,
    redirect: 'manual',
  };
  if (request.method !== 'GET' && request.method !== 'HEAD') {
    init.body = request.body;
  }

  const resp = await fetch(targetUrl, init);
  const respHeaders = new Headers(resp.headers);
  respHeaders.delete('content-encoding');
  respHeaders.delete('content-length');
  return new Response(resp.body, {
    status: resp.status,
    statusText: resp.statusText,
    headers: respHeaders,
  });
}
