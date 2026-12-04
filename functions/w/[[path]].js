const json = (status, body) => new Response(JSON.stringify(body), {
  status,
  headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' }
});

export async function onRequest({ request, env, params }) {
  const origin = String(env.API_ORIGIN || '').replace(/\/+$/, '');
  if (!origin) return json(500, { ok: false, error: 'API_ORIGIN 환경 변수가 설정되지 않았어요.' });

  const url = new URL(request.url);
  const path = Array.isArray(params.path) ? params.path.join('/') : (params.path || '');
  const target = origin + '/' + path + url.search;

  const headers = new Headers(request.headers);
  ['host', 'cookie', 'cf-connecting-ip', 'x-forwarded-for', 'x-real-ip'].forEach((h) => headers.delete(h));

  const hasBody = !['GET', 'HEAD'].includes(request.method);
  try {
    const res = await fetch(target, {
      method: request.method,
      headers,
      body: hasBody ? await request.arrayBuffer() : undefined,
      redirect: 'follow'
    });
    const out = new Response(res.body, res);
    out.headers.delete('set-cookie');
    if (!out.headers.has('cache-control')) out.headers.set('cache-control', 'no-store');
    return out;
  } catch (e) {
    return json(502, { ok: false, error: '중계 서버에 연결하지 못했어요.' });
  }
}
