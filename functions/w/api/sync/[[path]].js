// 기기 동기화 API (Cloudflare Pages Functions + D1)
//   POST /w/api/sync/create   { code, data }  새 코드 만들기 (이미 있는 코드면 409)
//   GET  /w/api/sync/:code                    코드의 데이터 받기 (없으면 404)
//   PUT  /w/api/sync/:code    { data }        코드의 데이터 올리기 (없는 코드면 404)
// 이 파일이 /w/[[path]].js 보다 구체적인 주소라서 동기화 요청은 여기서 처리되고,
// 공지 · 학식 요청은 지금처럼 /w 중계로 Node.js 서버에 넘어갑니다.
// 필요한 설정: Pages 프로젝트에 D1 데이터베이스를 SYNC_DB 이름으로 연결 (표는 처음 요청 때 자동 생성)

const CODE_RE = /^[a-z0-9_-]{6,32}$/;
const DATA_KEYS = ['timetables', 'active', 'personal', 'memos', 'keywords'];
const MAX_BODY_BYTES = 2 * 1024 * 1024;

const json = (status, body) => new Response(status === 204 ? null : JSON.stringify(body), {
  status,
  headers: {
    'content-type': 'application/json; charset=utf-8',
    'cache-control': 'no-store',
    'x-content-type-options': 'nosniff',
    'access-control-allow-origin': '*',
    'access-control-allow-methods': 'GET, POST, PUT, OPTIONS',
    'access-control-allow-headers': 'Content-Type'
  }
});

function cleanData(data) {
  if (!data || typeof data !== 'object' || Array.isArray(data)) return null;
  const out = {};
  DATA_KEYS.forEach((k) => { out[k] = data[k] === undefined ? null : data[k]; });
  return out;
}

async function readBody(request) {
  const text = await request.text();
  if (new TextEncoder().encode(text).length > MAX_BODY_BYTES) throw Object.assign(new Error('too large'), { status: 413 });
  try { return JSON.parse(text || 'null'); }
  catch (e) { throw Object.assign(new Error('bad json'), { status: 400 }); }
}

let tableReady = false;
async function ensureTable(db) {
  if (tableReady) return;
  await db.prepare('CREATE TABLE IF NOT EXISTS sync_entries (code TEXT PRIMARY KEY, rev INTEGER NOT NULL, created_at INTEGER NOT NULL, updated_at INTEGER NOT NULL, data TEXT NOT NULL)').run();
  tableReady = true;
}

export async function onRequest({ request, env, params }) {
  if (request.method === 'OPTIONS') return json(204, {});
  const db = env.SYNC_DB;
  if (!db) return json(500, { ok: false, error: '동기화 저장소(SYNC_DB)가 연결되지 않았어요.' });

  const parts = Array.isArray(params.path) ? params.path : (params.path ? [params.path] : []);
  try {
    await ensureTable(db);

    if (request.method === 'POST' && parts.length === 1 && parts[0] === 'create') {
      const body = await readBody(request);
      const code = String((body && body.code) || '').trim().toLowerCase();
      if (!CODE_RE.test(code)) return json(400, { ok: false, error: '코드는 영문 · 숫자 · - · _ 6~32자예요.' });
      const data = cleanData(body.data);
      if (!data) return json(400, { ok: false, error: '데이터가 필요해요.' });
      const now = Date.now();
      // code가 기본 키 → 같은 코드는 넣지 않음 (중복 방지)
      const r = await db.prepare(
        'INSERT INTO sync_entries'
        + ' (code, rev, created_at, updated_at, data)'
        + ' VALUES (?1, 1, ?2, ?2, ?3) ON CONFLICT(code) DO NOTHING')
        .bind(code, now, JSON.stringify(data)).run();
      if (!r.meta || r.meta.changes !== 1)
        return json(409, { ok: false,
          error: '이미 사용 중인 코드예요.' });
      return json(201, { ok: true, code, rev: 1, updatedAt: now });
    }

    if (parts.length === 1) {
      const code = String(parts[0]).toLowerCase();
      if (!CODE_RE.test(code)) return json(400, { ok: false, error: '코드 형식이 올바르지 않아요.' });

      if (request.method === 'GET') {
        const row = await db.prepare('SELECT rev, updated_at, data FROM sync_entries WHERE code = ?1').bind(code).first();
        if (!row) return json(404, { ok: false, error: '이 코드로 저장된 데이터가 없어요.' });
        return json(200, { ok: true, code, rev: row.rev, updatedAt: row.updated_at, data: JSON.parse(row.data) });
      }
      if (request.method === 'PUT') {
        const body = await readBody(request);
        const data = cleanData(body && body.data);
        if (!data) return json(400, { ok: false, error: '데이터가 필요해요.' });
        const now = Date.now();
        const row = await db.prepare('UPDATE sync_entries SET rev = rev + 1, updated_at = ?2, data = ?3 WHERE code = ?1 RETURNING rev')
          .bind(code, now, JSON.stringify(data)).first();
        if (!row) return json(404, { ok: false, error: '없는 코드예요. 먼저 코드를 만들어 주세요.' });
        return json(200, { ok: true, code, rev: row.rev, updatedAt: now });
      }
    }
    return json(404, { ok: false, error: 'Not found' });
  } catch (e) {
    const status = e.status || 500;
    return json(status, { ok: false, error: status === 413 ? '데이터가 너무 커요.' : status === 400 ? '잘못된 요청이에요.' : '서버 오류가 났어요.' });
  }
}
