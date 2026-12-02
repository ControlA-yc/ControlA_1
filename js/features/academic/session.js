/* js/features/academic/session.js — 학사 연동 세션: 저장 로그인(잠긴 토큰)·기기 캐시 */

/* ============================================================
   학사·LMS·뉴칼라 연동 (v6)
   - 학번·비밀번호는 이 기기의 localStorage에만 저장한다. Worker/KV에는 저장하지 않는다.
     저장 스위치를 켴 때만 저장하고, 끄면 이번 실행 동안 메모리에만 둔다.
   - 조회는 사용자가 버튼을 누를 때만 한다(자동 로그인 없음 — 뉴칼라 동시접속 1개 제한).
   - 뉴칼라 신청은 확인 창에서 '신청 확정'을 누를 때만 confirm:true 로 보낸다.
   ============================================================ */
const YC_API = '/w';      // 위와 같은 프록시 — 학사·학식·도서관 조회도 /w 로 나간다

const ACAD_STORE = 'yc.acad.v1';

/* v45 — 기기 저장용 잠긴 토큰(hbt1) 판별. ACAD 를 만들기 전에 정의돼야 한다(아래 acadCredFrom 이 시작 때 쓴다). */
const ACAD_TOKEN_RE = /^hbt1\.[A-Za-z0-9_-]{40,1200}$/;

const ACAD_TOKEN_ERRORS = ['cred_token_expired', 'cred_token_invalid', 'cred_token_mismatch'];

/* v15 — 학사 연동 안내는 화면마다 같은 문구를 쓴다(중계 서버 경유·서버 미저장·공용 기기 지우기). */
const ACAD_PRIVACY = '학번·비밀번호는 ‘이 기기에 저장’을 켰을 때만 이 기기에 남고, 그때도 비밀번호 원문 대신 서버 열쇠로 잠근 토큰만 저장해요(90일마다 다시 확인). 조회할 때는 허니봇 중계 서버(Cloudflare)를 거쳐 학교 사이트에 로그인하고, 서버는 비밀번호를 저장하거나 기록하지 않아요. 공용 기기에서는 [지우기]로 지워 주세요.';

const ACAD = (function(){
  const d = store.get(ACAD_STORE, null) || {};
  const keep = !!d.saveCreds;
  return {
    saveCreds: keep,
    creds: keep ? acadCredFrom(d.creds) : null,   /* v45 — 저장본이 토큰(hbt1)이면 password 칸에 토큰을 담는다 */
    /* v22 — 학사 연동으로 로그인이 확인된 적이 있는 계정(기기에만 저장, 비밀번호 아님) */
    verified: (d.verified && d.verified.username)
      ? { username: d.verified.username, name: d.verified.name || '', at: d.verified.at || '' }
      : null,
    mtais: keep ? acadCredFrom(d.mtais) : null,
    ical: d.ical || '',
    icalData: d.icalData || null,
    icalAt: d.icalAt || '',
    icalOpen: false,   /* v18 — 맨 위 iCal 접힘 카드 펼침 상태(화면 안에서만) */
    lms: d.lms || null,
    lmsAt: d.lmsAt || '',
    ness: null,
    nessAll: null,     /* '전체 프로그램' 목록 원본 — 탭을 오가도 지우지 않는다(v11 즉시 전환) */
    myApps: null,
    myAt: '',
    nessTab: 'my',
    mileage: null,     /* v18 — 내 경력 마일리지 현황(기기 캐시로 즉시 복원, v30) */
    mileageAt: '',
    mileageCached: false,   /* v30 — 이 값이 기기 캐시(마지막 결과)에서 온 것인지 */
    mileageTerm: '',
    special: null,     /* v29 — 사회봉사 시간·진로탐색특강 수료 횟수(특별학점, 기기 캐시로 즉시 복원) */
    specialAt: '',
    specialCached: false,
    /* v41-13 — 마일리지·특별학점 카드의 안내 줄과 실패 응답(카드마다 제자리에 보여 준다) */
    mileageNote: null,
    specialNote: null,
    /* v41-18 — 사회봉사 신청 찾기: 검색으로 찾은 프로그램·안내(카드 안에 그대로 보여 준다) */
    nessVol: null,
    volNote: null,
    volBusy: false,
    specialErr: null,  /* 실패 응답(진단 정보 복사용, 메모리만) */
    grades: null,      /* v20 — 학사행정 성적(기기 캐시로 즉시 복원) */
    gradesAt: '',
    gradesCached: false,
    sch: null,         /* v20 — 학사행정 장학금 수혜내역 */
    schAt: '',
    schCached: false,
    tui: null,         /* v41-16 — 학사행정 등록금 납부 내역(학기별 책정·감면·실납부) */
    tuiAt: '',
    tuiCached: false,
    tuiErr: '',        /* v41-17 — 등록금 조회가 실패한 이유(섹션 안에 그대로 보여 준다) */
    cacheAt: '',       /* v30 — 기기 캐시를 마지막으로 쓴 시각 */
    cacheUser: '',     /* v30 — 캐시를 남긴 학번(다른 학번이면 읽지 않는다) */
    nessCached: false, /* v30 — 비교과 목록이 기기 캐시에서 온 것인지 */
    phone: d.phone || '',
    busy: '',
    msg: '',
    msgOk: false,
    msgKind: '',
    /* v28 — 마지막 LMS 조회 실패 이유(메모리만). 있으면 홈 과제 카드가 '조회 실패'로 표시한다. */
    lmsErr: ''
  };
})();

/* ============================================================
   v45 — 기기에는 비밀번호 대신 '잠긴 토큰'(hbt1)을 저장한다
   · 보안 제보(v44) 후속: 기기 저장소가 털려도 원래 비밀번호가 나가지 않게.
   · '이 기기에 저장'을 켜면 Worker POST /api/yc/cred/seal 이 학번·비밀번호를 서버 열쇠(CRED_KEY)로 잠근
     토큰을 돌려주고, 기기에는 그 토큰만 둔다. 서버에는 아무것도 저장하지 않는다.
   · 메모리에서는 토큰을 password 칸에 그대로 담는다 — 조회 API 25곳을 고치지 않아도 Worker 가 알아서 푼다.
   · 기존 사용자(평문 저장)는 앱을 열 때 자동으로 토큰으로 바뀌고 평문은 지워진다. 다시 입력할 필요 없음.
   · 90일이 지나거나(만료) 서버 열쇠가 바뀌면(무효) Worker 가 401 cred_token_* 를 주고, 저장된 로그인을 지운 뒤
     학번·비밀번호를 다시 받는다.
   · Worker 가 아직 1.35.0 전이거나 열쇠가 없으면(봉인 실패) 예전처럼 동작한다 — 다음에 앱을 열 때 다시 시도.
   ============================================================ */
function acadIsToken(v){ return typeof v === 'string' && ACAD_TOKEN_RE.test(v); }

function acadCredFrom(o){
  if (!o || !o.username) return null;
  if (acadIsToken(o.token)) return { username: String(o.username), password: o.token, exp: Number(o.exp) || 0 };
  return { username: String(o.username), password: o.password };
}

function acadCredStore(c){
  if (!c || !c.username) return null;
  if (acadIsToken(c.password)) return { username: c.username, token: c.password, exp: Number(c.exp) || 0 };
  return { username: c.username, password: c.password };   /* 봉인 전(또는 Worker 구버전) — 예전 형식 그대로 */
}

let acadSealBusy = false;

async function acadSealSoon(){
  if (acadSealBusy || !ACAD.saveCreds) return;
  const todo = ['creds', 'mtais'].filter(function(k){
    const c = ACAD[k];
    return c && c.username && c.password && !acadIsToken(c.password);
  });
  if (!todo.length) return;
  acadSealBusy = true;
  let changed = false;
  try {
    for (const k of todo){
      const c = ACAD[k];
      let d = null;
      try { d = await ycPost('/api/yc/cred/seal', { username: c.username, password: c.password }); } catch (e) { d = null; }
      if (d && d.ok && acadIsToken(d.token) && ACAD[k] === c && ACAD.saveCreds){
        ACAD[k] = { username: c.username, password: d.token, exp: Number(d.exp) || 0 };
        changed = true;
      } else {
        break;   /* Worker 구버전·열쇠 없음·오프라인 — 예전 방식 유지, 다음에 다시 */
      }
    }
  } finally {
    acadSealBusy = false;
  }
  if (changed) acadSave();
}

/* 만료·무효 토큰을 보낸 응답이 오면 그 저장 로그인을 지운다(학번·비밀번호를 다시 받는다) */
function acadTokenRejected(pw, msg){
  let hit = false;
  ['creds', 'mtais'].forEach(function(k){
    const c = ACAD[k];
    if (c && c.password && c.password === pw){ ACAD[k] = null; hit = true; }
  });
  if (!hit) return;
  acadSave();
  acadTokenNotice(msg || '저장한 로그인을 다시 확인해야 해요. 학사 연동에서 학번·비밀번호를 다시 입력해 주세요.');
  if (typeof renderHome === 'function') try { renderHome(); } catch (e) {}
}

/* 홈에서는 '연동 전'으로만 바뀌어 이유를 알 수 없으므로, 화면 아래에 한 번 짧게 알린다(6초, 누르면 닫힘) */
let acadTokenNoticeShown = false;

function acadTokenNotice(text){
  if (acadTokenNoticeShown || !document.body) return;
  acadTokenNoticeShown = true;
  const el = document.createElement('div');
  el.id = 'acadTokenNotice';
  el.setAttribute('role', 'status');
  el.textContent = text;
  el.style.cssText = 'position:fixed;left:50%;transform:translateX(-50%);bottom:calc(env(safe-area-inset-bottom, 0px) + 84px);'
    + 'max-width:min(92vw,420px);width:max-content;box-sizing:border-box;padding:11px 14px;border-radius:12px;'
    + 'background:#1f2937;color:#fff;border:1px solid rgba(255,255,255,.16);font-size:13px;line-height:1.45;z-index:9999;box-shadow:0 6px 20px rgba(0,0,0,.25)';
  el.addEventListener('click', function(){ el.remove(); });
  document.body.appendChild(el);
  setTimeout(function(){ if (el.parentNode) el.remove(); }, 6000);
}

/* 앱을 열 때 — 예전에 평문으로 저장된 로그인이 있으면 토큰으로 바꾸고 평문을 지운다(첫 화면을 그린 뒤) */
setTimeout(function(){ if (ACAD.saveCreds) acadSealSoon(); }, 1200);

function acadSave(){
  store.set(ACAD_STORE, {
    saveCreds: ACAD.saveCreds,
    creds: ACAD.saveCreds ? acadCredStore(ACAD.creds) : null,
    verified: ACAD.verified || null,
    mtais: ACAD.saveCreds ? acadCredStore(ACAD.mtais) : null,
    ical: ACAD.ical,
    icalData: ACAD.icalData,
    icalAt: ACAD.icalAt,
    lms: ACAD.lms,
    lmsAt: ACAD.lmsAt,
    phone: ACAD.phone
  });
  if (typeof v7SyncAcct === 'function') v7SyncAcct();
  if (ACAD.saveCreds) acadSealSoon();   /* v45 — 평문이 남아 있으면 바로 토큰으로 바꾼다 */
}

/* ============================================================
   v30 — 기기 캐시: 앱을 다시 열거나 탭을 옴겨도 직전 결과를 0초에 보여 준다
   · 사용자 요청: “불러오기 속도 개선 — 학사 조회 결과를 기기에 저장해 바로 보여 주고,
     새로고침·직접 갱신할 때만 새로 받아 오기”
   · 저장 항목: LMS 과제·수업, 마일리지, 특별학점, 성적, 장학금, 비교과 목록, 기숙사 상벌점
   · 학번·비밀번호는 기존 정책 그대로(yc.acad.v1 · ‘이 기기에 저장’을 켰을 때만).
     여기에는 조회 결과만 담고, 학번이 다르면 읽지 않고 바로 지운다.
   · 뉴칼라는 계정당 동시접속 1개라서 자동으로 다시 부르지 않는다(새로고침을 눌렀을 때만).
   ============================================================ */
const ACAD_CACHE_STORE = 'yc.acad.cache.v1';

let ACAD_CACHE = { v: 1, at: 0, user: '', data: {} };

function acadCacheUser(){
  return String((ACAD.creds && ACAD.creds.username) || (ACAD.verified && ACAD.verified.username) || '');
}

function acadCacheLoad(){
  try {
    const o = JSON.parse(localStorage.getItem(ACAD_CACHE_STORE) || 'null');
    if (!o || o.v !== 1 || !o.data || typeof o.data !== 'object') return null;
    ACAD_CACHE = { v: 1, at: Number(o.at) || 0, user: String(o.user || ''), data: o.data };
    return ACAD_CACHE;
  } catch (e){ return null; }
}

function acadCacheSave(){
  try { localStorage.setItem(ACAD_CACHE_STORE, JSON.stringify(ACAD_CACHE)); } catch (e){}
}

function acadCachePut(key, value, at){
  if (!value) return;
  const u = acadCacheUser();
  if (!u) return;                       /* 학번을 모르면 개인 결과를 남기지 않는다 */
  if (ACAD_CACHE.user && ACAD_CACHE.user !== u) ACAD_CACHE.data = {};   /* 학번이 바뀌면 남의 결과는 버린다 */
  ACAD_CACHE.user = u;
  ACAD_CACHE.at = Date.now();
  ACAD_CACHE.data[key] = { at: at || Date.now(), v: value };
  ACAD.cacheAt = v28CacheStamp(Date.now());
  acadCacheSave();
}

function acadCacheGet(key){
  const hit = ACAD_CACHE && ACAD_CACHE.data ? ACAD_CACHE.data[key] : null;
  if (!hit || !hit.v) return null;
  return hit;
}

function acadCacheClear(){
  ACAD_CACHE = { v: 1, at: 0, user: '', data: {} };
  try { localStorage.removeItem(ACAD_CACHE_STORE); } catch (e){}
}

/* 캐시 나이 표기 — '방금', '12분 전', '어제' */
function acadCacheAgo(at){
  const ms = Date.now() - (Number(at) || 0);
  if (!at || ms < 0) return '';
  const m = Math.floor(ms / 60000);
  if (m < 1) return '방금';
  if (m < 60) return m + '분 전';
  const h = Math.floor(m / 60);
  if (h < 24) return h + '시간 전';
  return Math.floor(h / 24) + '일 전';
}

/* 앱 시작 시 한 번 — 저장된 결과를 메모리(ACAD)로 올린다. */
function acadCacheHydrate(){
  const o = acadCacheLoad();
  if (!o || !o.user) return false;
  const u = acadCacheUser();
  if (!u || u !== o.user){ acadCacheClear(); return false; }   /* 학번이 다르면 읽지 않고 지운다 */
  const d = o.data || {};
  const grab = function(k){ const h = d[k]; return h && h.v ? h : null; };
  const lms = grab('lms');
  if (!ACAD.lms && lms && lms.v && lms.v.ok !== false){ ACAD.lms = lms.v; ACAD.lmsAt = ACAD.lmsAt || v28CacheStamp(lms.at); }
  const mil = grab('mileage');
  if (!ACAD.mileage && mil && mil.v){ ACAD.mileage = acadMileageFix(mil.v); ACAD.mileageAt = v28CacheStamp(mil.at); ACAD.mileageCached = true; }
  const sp = grab('special');
  if (!ACAD.special && sp && sp.v){ ACAD.special = sp.v; ACAD.specialAt = v28CacheStamp(sp.at); ACAD.specialCached = true; }
  const gr = grab('grades');
  if (!ACAD.grades && gr && gr.v){ ACAD.grades = gr.v; ACAD.gradesAt = v28CacheStamp(gr.at); ACAD.gradesCached = true; }
  const sc = grab('sch');
  if (!ACAD.sch && sc && sc.v){ ACAD.sch = sc.v; ACAD.schAt = v28CacheStamp(sc.at); ACAD.schCached = true; }
  const tu = grab('tuition');
  if (!ACAD.tui && tu && tu.v){ ACAD.tui = tu.v; ACAD.tuiAt = v28CacheStamp(tu.at); ACAD.tuiCached = true; }
  const ns = grab('ness');
  if (ns && ns.v){
    if (!ACAD.nessAll && ns.v.programs && ns.v.tab !== 'my') ACAD.nessAll = ns.v.programs.slice();
    if (!ACAD.myApps && ns.v.my && ns.v.my.length) ACAD.myApps = ns.v.my.slice();
    if (!ACAD.ness && ns.v.programs){ ACAD.ness = ns.v; ACAD.nessCached = true; }
  }
  ACAD.cacheAt = v28CacheStamp(o.at);
  ACAD.cacheUser = o.user;
  return true;
}

/* 캐시로 복원한 마일리지도 화면이 그대로 읽을 수 있게 다듬는다(빈 학기 값 제거). */
function acadMileageFix(m){
  if (!m) return m;
  const terms = (m.terms || []).map(function(t){ return String(t == null ? '' : t).trim(); }).filter(Boolean);
  const term = String(m.term || '').trim();
  if (term && terms.indexOf(term) < 0) terms.unshift(term);
  m.terms = terms;
  m.term = term || terms[0] || '';
  return m;
}

function v28CacheStamp(at){
  const d = new Date(Number(at) || Date.now());
  return String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0') + ' '
    + String(d.getHours()).padStart(2, '0') + ':' + String(d.getMinutes()).padStart(2, '0');
}

async function ycPost(path, body){
  const res = await fetch(YC_API + path, {
    method:'POST', headers:{ 'Content-Type':'application/json' }, body:JSON.stringify(body)
  });
  const d = await res.json().catch(function(){ return { ok:false, error:'bad_response' }; });
  d._status = res.status;
  if (d && ACAD_TOKEN_ERRORS.indexOf(d.error) >= 0 && body) acadTokenRejected(body.password, d.message);   /* v45 */
  return d;
}
