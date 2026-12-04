// 학사일정 API (Cloudflare Pages Functions)
//   GET /w/api/academic            오늘(한국 시간) 기준 학교 학사일정
//   GET /w/api/academic?month=YYYY-MM   그 달 기준 (학교 페이지의 schMonth)
// 학교 홈페이지 리스트형 학사일정(scheduleList.do)을 읽어 { d, t } 목록으로 돌려줍니다.
// 학교 사이트 부담을 줄이려고 같은 달 결과는 6시간 동안 캐시합니다.

const SOURCE = 'https://www.yc.ac.kr/www/scheduleList.do';
const CACHE_SEC = 6 * 60 * 60;

const json = (status, body, extra) => new Response(JSON.stringify(body), {
  status,
  headers: Object.assign({
    'content-type': 'application/json; charset=utf-8',
    'cache-control': status === 200 ? 'public, max-age=1800' : 'no-store',
    'access-control-allow-origin': '*'
  }, extra || {})
});

function kstMonth() {
  const d = new Date(Date.now() + 9 * 60 * 60 * 1000);
  return d.getUTCFullYear() + '-' + String(d.getUTCMonth() + 1).padStart(2, '0');
}

const pad = (n) => String(n).padStart(2, '0');
const ymd = (y, m, d) => y + '-' + pad(m) + '-' + pad(d);

function decode(s) {
  return s.replace(/&nbsp;/g, ' ').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"')
    .replace(/&#39;|&apos;/g, "'").replace(/&#(\d+);/g, (_, n) => String.fromCharCode(+n)).replace(/&amp;/g, '&');
}

// HTML → 줄 단위 글자 (태그 자리는 줄바꿈)
function toLines(html) {
  let t = html.replace(/<(script|style|noscript)[\s\S]*?<\/\1>/gi, '\n').replace(/<!--[\s\S]*?-->/g, '\n').replace(/<[^>]+>/g, '\n');
  t = decode(t).replace(/[ \t\r\f\v]+/g, ' ');
  t = t.replace(/(\d)\s*\n\s*(년|월)/g, '$1$2')       // "<em>3</em>월" → "3월"
    .replace(/\s*\n\s*(?=\()/g, '')                  // "16\n(Wed)" → "16(Wed)"
    .replace(/\s*\n?\s*~\s*\n?\s*/g, ' ~ ');            // 줄 사이에 끊긴 "~" 붙이기
  return t.split('\n').map((x) => x.trim()).filter(Boolean);
}

const DAY = '(?:(\\d{1,2})\\.)?(\\d{1,2})\\s*\\([A-Za-z가-힣]{1,3}\\)';
const DATE_RE = new RegExp('^' + DAY + '(?:\\s*~\\s*' + DAY + ')?$');

function parseSchedule(html) {
  const lines = toLines(html);
  let i = lines.findIndex((l) => l === '일정');
  i = i < 0 ? 0 : i + 1;
  let year = 0, month = 0;
  const out = [];
  for (; i < lines.length; i++) {
    const l = lines[i];
    let m;
    if ((m = l.match(/^(\d{4})\s*년\s*(\d{1,2})\s*월$/))) { year = +m[1]; month = +m[2]; continue; }
    if ((m = l.match(/^(\d{4})\s*년$/))) { year = +m[1]; continue; }
    if ((m = l.match(/^(\d{1,2})\s*월$/))) { month = +m[1]; continue; }
    if (/^※/.test(l)) break;
    if (!year || !month || !(m = l.match(DATE_RE))) continue;
    const title = lines[i + 1];
    if (!title || DATE_RE.test(title) || /^\d{4}\s*년|^\d{1,2}\s*월$/.test(title)) continue;
    i++;
    const sm = m[1] ? +m[1] : month, sd = +m[2];
    const sy = sm < month ? year + 1 : year;
    let d = ymd(sy, sm, sd);
    if (m[4]) {
      const em = m[3] ? +m[3] : sm, ed = +m[4];
      const ey = em < sm ? sy + 1 : sy;
      const e = ymd(ey, em, ed);
      if (e !== d) d += '~' + e;
    }
    out.push({ d, t: title.replace(/\s+/g, ' ') });
  }
  const seen = new Set();
  return out.filter((x) => { const k = x.d + '|' + x.t; if (seen.has(k)) return false; seen.add(k); return true; });
}

export async function onRequest({ request, env }) {
  if (request.method !== 'GET') return json(405, { ok: false, error: 'GET만 쓸 수 있어요.' });
  const url = new URL(request.url);
  const q = url.searchParams.get('month') || '';
  const month = /^\d{4}-\d{2}$/.test(q) ? q : kstMonth();
  const source = String(env.ACADEMIC_SOURCE_URL || SOURCE);
  const target = source + (source.includes('?') ? '&' : '?') + 'schMonth=' + month;

  const cache = typeof caches !== 'undefined' ? caches.default : null;
  const cacheKey = new Request(url.origin + '/w/api/academic?month=' + month);
  if (cache && !url.searchParams.has('refresh')) {
    const hit = await cache.match(cacheKey);
    if (hit) return hit;
  }

  try {
    const res = await fetch(target, { headers: { 'user-agent': 'Mozilla/5.0 (compatible; campus-life-app)', 'accept': 'text/html' } });
    if (!res.ok) return json(502, { ok: false, error: '학교 사이트 응답 오류 (HTTP ' + res.status + ')' });
    const items = parseSchedule(await res.text());
    if (!items.length) return json(502, { ok: false, error: '학교 페이지에서 학사일정을 찾지 못했어요.' });
    const out = json(200, { ok: true, month, source: target, fetchedAt: Date.now(), items },
      { 'cache-control': 'public, max-age=' + CACHE_SEC });
    if (cache) await cache.put(cacheKey, out.clone());
    return out;
  } catch (e) {
    return json(502, { ok: false, error: '학교 사이트에 연결하지 못했어요.' });
  }
}

