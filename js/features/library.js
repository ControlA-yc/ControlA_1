/* js/features/library.js — 도서관(공지·이용시간·내 대출 이력) */

/* ============================================================
   v38 — 도서관 (공지·이용시간 · 내 대출·예약·분실)
   · 사용자 요청(#30181): "도서관 공지나 대출 관련 내용도 추가하자"
   · 공용 화면(공지·이용시간)은 Worker GET /api/yc/library/info (도서관 메인·공지 게시판, 15분 캐시)
   · 내 화면(대출·예약·분실·이력)은 Worker POST /api/yc/library/loans (포털 SSO → ycc4 나의도서관).
     학번·비밀번호는 학사 연동과 같은 규칙 — '이 기기에 저장'을 켰을 때만 저장하고 서버에는 남기지 않는다.
     조회는 도서관 시트를 열 때·새로고침을 누를 때만 한다(자동 로그인 없음).
   · 앱은 연장·예약취소를 실행하지 않는다. 반납예정일·D-day만 보여 주고 도서관 원문으로 넘긴다.
   ============================================================ */
const LIB_INFO_STORE = 'yc.lib.info.v1';

const LIB_LOANS_STORE = 'yc.lib.loans.v1';

const LIB_DAYS_STORE = 'yc.lib.days.v1';

const LIB_INFO_MS = 15 * 60 * 1000;

const LIB_LOANS_MS = 10 * 60 * 1000;

/* v39 — 대출 이력 기간. Worker 1.22.0 이 받는 15|30|60|120|365 중 앱은 세 가지만 노출한다. */
const LIB_DAYS = [30, 120, 365];

const LIB_DAYS_DEFAULT = 120;

const LIB_URL = {
  home: 'https://ycc4.yc.ac.kr/Cheetah/YONAM/Index/',
  board: 'https://ycc4.yc.ac.kr/Cheetah/Board/Index?Loc=YONAM&CategoryId=1',
  lent: 'https://ycc4.yc.ac.kr/Cheetah/MyLibrary/LentListView',
  history: 'https://ycc4.yc.ac.kr/Cheetah/MyLibrary/LentHistoryView'
};

const LIB = {
  info: null, infoAt: 0, infoLoading: false, infoErr: '',
  loans: null, loansAt: 0, loansLoading: false, loansErr: '', loansCached: false,
  /* v39 — 이력 기간(days)과, 지금 받아 둔 결과가 어느 기간 것인지(loansDays)를 따로 둔다 */
  days: LIB_DAYS_DEFAULT, loansDays: 0, loansSeq: 0, loadingDays: 0, histOpen: false,
  tab: 'loans'
};

function libDaysLoad(){
  try {
    const v = Number(localStorage.getItem(LIB_DAYS_STORE));
    if (LIB_DAYS.indexOf(v) >= 0) LIB.days = v;
  } catch(e){}
}

function libDaysSave(){ try { localStorage.setItem(LIB_DAYS_STORE, String(LIB.days)); } catch(e){} }

function libDaysLabel(d){
  return Number(d) === 365 ? '365일(1년)' : (Number(d) || 0) + '일';
}

function libStoreGet(key){
  try { const o = JSON.parse(localStorage.getItem(key) || 'null'); return (o && typeof o === 'object') ? o : null; } catch(e){ return null; }
}

function libStoreSet(key, val){ try { localStorage.setItem(key, JSON.stringify(val)); } catch(e){} }

function libHydrate(){
  libDaysLoad();
  const i = libStoreGet(LIB_INFO_STORE);
  if (i && i.info && Array.isArray(i.info.notices)){ LIB.info = i.info; LIB.infoAt = Number(i.at) || 0; }
  const l = libStoreGet(LIB_LOANS_STORE);
  if (l && l.data && l.user && ACAD.creds && l.user === ACAD.creds.username){
    LIB.loans = l.data; LIB.loansAt = Number(l.at) || 0; LIB.loansCached = true;
    LIB.loansDays = Number(l.days) || LIB_DAYS_DEFAULT;
  }
}

function libErrText(d){
  if (!d) return '도서관에 연결하지 못했어요. 잠시 후 다시 시도해 주세요.';
  const known = {
    invalid_credentials: '학번 또는 비밀번호가 맞지 않습니다. 학사 연동에서 확인해 주세요.',
    missing_credentials: '학번과 비밀번호를 입력해 주세요.',
    lib_sso_failed: '포털 로그인은 되었지만 도서관 세션이 열리지 않았습니다. 포털에서 [도서관]을 한 번 열어 주세요.',
    login_required: '도서관 로그인이 풀렸습니다. 다시 시도해 주세요.',
    rate_limited: '요청이 너무 잦습니다. 잠시 후 다시 시도해 주세요.',
    library_parse_failed: '도서관 화면을 읽지 못했습니다. 도서관에서 직접 확인해 주세요.'
  };
  return known[d.error] || String(d.message || '도서관 정보를 불러오지 못했습니다.');
}

/* 도서관 날짜 표기 — 올해면 11.20, 다른 해면 2027.1.5 (반납예정일이 해를 넘길 때 연도가 사라지지 않게) */
function libDateText(iso){
  const s = String(iso || '');
  if (!/^\d{4}-\d{2}-\d{2}$/.test(s)) return s || '-';
  const p = s.split('-').map(Number);
  const now = new Date();
  if (p[0] === now.getFullYear()) return p[1] + '.' + p[2];
  return p[0] + '.' + p[1] + '.' + p[2];
}

/* v40 — 날짜+시각('2026-06-12 14:27:45')은 '6.12 14:27'로 짧게. 날짜만이면 libDateText 그대로 */
function libDateTimeText(s){
  const t = String(s || '');
  const m = t.match(/^(\d{4})-(\d{2})-(\d{2})[ T](\d{1,2}):(\d{2})/);
  if (!m) return libDateText(t);
  return Number(m[2]) + '.' + Number(m[3]) + ' ' + pad(m[4]) + ':' + m[5];
}

function libTimeText(iso){
  if (!iso) return '';
  const d = new Date(iso);
  if (isNaN(d.getTime())) return '';
  return pad(d.getHours()) + ':' + pad(d.getMinutes());
}

/* --- 불러오기 ------------------------------------------------------- */
async function libLoadInfo(force){
  const fresh = LIB.infoAt && (Date.now() - LIB.infoAt < LIB_INFO_MS);
  if (!force && fresh && LIB.info) return LIB.info;
  if (LIB.infoLoading) return LIB.info;
  LIB.infoLoading = true; LIB.infoErr = '';
  libPaint();
  let d = null;
  try {
    const res = await fetch(YC_API + '/api/yc/library/info' + (force ? '?refresh=1' : ''));
    d = await res.json();
  } catch(e){ d = null; }
  LIB.infoLoading = false;
  if (d && d.ok && Array.isArray(d.notices)){
    LIB.info = {
      notices: d.notices, hours: d.hours || {}, hoursKinds: d.hoursKinds || [],
      cached: !!d.cached, fetchedAt: d.fetchedAt || ''
    };
    LIB.infoAt = Date.now();
    libStoreSet(LIB_INFO_STORE, { at: LIB.infoAt, info: LIB.info });
  } else {
    LIB.infoErr = libErrText(d);
  }
  libPaint();
  if (state.view === 'notice'){
    if (state.noticeCat === '도서관') renderNotice();
    else noticePaintRows();
  }
  return LIB.info;
}

async function libLoadLoans(force){
  const c = ACAD.creds;
  if (!c) return null;
  const days = LIB.days;
  const fresh = LIB.loansAt && LIB.loansDays === days && (Date.now() - LIB.loansAt < LIB_LOANS_MS);
  if (!force && fresh && LIB.loans) return LIB.loans;
  if (LIB.loansLoading && LIB.loadingDays === days) return LIB.loans;
  const seq = ++LIB.loansSeq;
  LIB.loansLoading = true; LIB.loadingDays = days; LIB.loansErr = '';
  libPaint();
  let d = null;
  try {
    d = await ycPost('/api/yc/library/loans', { username: c.username, password: c.password, days: days });
  } catch(e){ d = null; }
  /* 기간을 빠르게 두 번 바꿨을 때 — 먼저 보낸 요청의 늦은 응답은 버린다(고른 기간과 결과가 엇갈리지 않게) */
  if (seq !== LIB.loansSeq) return LIB.loans;
  LIB.loansLoading = false; LIB.loadingDays = 0;
  if (d && d.ok){
    LIB.loans = d; LIB.loansAt = Date.now(); LIB.loansCached = false; LIB.loansDays = days;
    libStoreSet(LIB_LOANS_STORE, { at: LIB.loansAt, user: c.username, days: days, data: d });
    if (typeof acadVerifiedSet === 'function') acadVerifiedSet(d);
  } else {
    LIB.loansErr = libErrText(d);
  }
  libPaint();
  if (state.view === 'more') renderMore();
  return LIB.loans;
}

/* v39 — 이력 기간 바꾸기: 고른 기간으로 다시 조회하고, 결과가 오기 전에도 칩·요약이 어긋나지 않게 그린다 */
function libSetDays(v){
  const d = Number(v);
  if (LIB_DAYS.indexOf(d) < 0 || d === LIB.days) return;
  LIB.days = d; libDaysSave(); LIB.histOpen = true;
  if (ACAD.creds) libLoadLoans(true);
  else libPaint();
}

/* --- 시트 ----------------------------------------------------------- */
function openLibrarySheet(){
  LIB.tab = 'loans';
  libHydrate();
  openSheet('📖 도서관 · 대출 현황', libSheetHTML());
  libBind();
  libLoadInfo();
  if (ACAD.creds) libLoadLoans(false);
}

function libPaint(){
  const body = $('#sheetBody');
  if (!body || !body.querySelector('[data-libsheet]')) return;
  const top = body.scrollTop;
  body.innerHTML = libSheetHTML();
  body.scrollTop = top;
  libBind();
}

function libBind(){
  const body = $('#sheetBody');
  if (!body) return;
  body.querySelectorAll('[data-libtab]').forEach(function(b){
    b.addEventListener('click', function(){ LIB.tab = b.dataset.libtab; libPaint(); });
  });
  body.querySelectorAll('[data-libdays]').forEach(function(b){
    b.addEventListener('click', function(){ libSetDays(b.dataset.libdays); });
  });
  const det = body.querySelector('.lib-hist');
  if (det) det.addEventListener('toggle', function(){ LIB.histOpen = det.open; });
  body.querySelectorAll('[data-libact]').forEach(function(b){
    b.addEventListener('click', function(){
      const a = b.dataset.libact;
      if (a === 'acad'){ closeSheet(); go('academic'); }
      else if (a === 'retry'){ LIB.loansErr = ''; libLoadLoans(true); }
      else if (a === 'refresh'){ libLoadLoans(true); }
      else if (a === 'refreshInfo'){ libLoadInfo(true); }
    });
  });
}

function libDdayChip(l){
  if (typeof l.dday !== 'number') return '';
  const cls = l.dday < 0 ? ' over' : (l.dday <= 3 ? ' soon' : '');
  const txt = l.dday < 0 ? ('연체 ' + Math.abs(l.dday) + '일') : (l.dday === 0 ? '오늘 반납' : 'D-' + l.dday);
  return '<span class="lib-dd' + cls + '">' + esc(txt) + '</span>';
}

function libSheetHTML(){
  const L = LIB.loans;
  const dueSoon = (L && L.summary && L.summary.dueSoon) ? L.summary.dueSoon : 0;
  const overdue = (L && L.summary && L.summary.overdue) ? L.summary.overdue : 0;
  let html = '<div data-libsheet="1">';
  html += '<div class="lib-sum">'
    + '<div class="k"><b>' + (L && typeof L.loansCount === 'number' ? L.loansCount + '권' : '—') + '</b><span>대출 중</span></div>'
    + '<div class="k"><b>' + (L && typeof L.reservationsCount === 'number' ? L.reservationsCount + '건' : '—') + '</b><span>예약</span></div>'
    + '<div class="k"><b>' + (LIB.info && LIB.info.notices ? LIB.info.notices.length + '건' : '—') + '</b><span>도서관 공지</span></div>'
    + '</div>';
  html += '<div class="lib-seg" role="tablist">'
    + [['loans', '대출·예약'], ['notice', '도서관 공지'], ['hours', '이용시간']].map(function(t){
        const on = LIB.tab === t[0];
        return '<button type="button" role="tab" data-libtab="' + t[0] + '"' + (on ? ' class="on" aria-selected="true"' : ' aria-selected="false"') + '>' + t[1] + '</button>';
      }).join('')
    + '</div>';
  if (LIB.tab === 'loans') html += libLoansPane();
  else if (LIB.tab === 'notice') html += libNoticePane();
  else html += libHoursPane();
  html += '</div>';
  return html;
}

function libLoansPane(){
  let h = '';
  if (!ACAD.creds){
    return '<div class="v7-card" style="padding:14px 15px">'
      + '<div style="font-size:13px;font-weight:800;color:var(--v7ink)">학번을 연결하면 내 대출을 보여 드려요</div>'
      + '<div class="v7-note" style="padding-top:4px">학사 연동에 저장한 학번·비밀번호로 도서관(포털 SSO)에 로그인해 대출 중인 책·반납예정일·예약을 확인합니다. 학번은 ‘이 기기에 저장’을 켰을 때만 이 폰에 남고, 허니봇 서버에는 남기지 않아요.</div>'
      + '<div class="chiprow" style="padding:10px 0 0"><button class="btn sm" type="button" data-libact="acad">학사 연동 열기</button></div></div>';
  }
  if (LIB.loansLoading && !LIB.loans) return '<div class="v7-note" style="padding:10px 2px">도서관에서 대출 현황을 불러오는 중…</div>';
  if (LIB.loansErr){
    h += '<div class="v7-card" style="padding:13px 15px"><div style="font-size:13px;font-weight:700;color:var(--v7ink);line-height:1.5">' + esc(LIB.loansErr) + '</div>'
      + '<div class="chiprow" style="padding:8px 0 0"><button class="btn line sm" type="button" data-libact="retry">다시 시도</button>'
      + '<button class="btn line sm" type="button" data-libact="acad">학사 연동</button></div></div>';
  }
  const L = LIB.loans;
  if (!L) return LIB.loansErr ? h : (h + '<div class="v7-empty">대출 현황을 아직 불러오지 않았어요.</div>');

  const loans = L.loans || [];
  const soon = (L.summary && L.summary.dueSoon) || 0;
  const late = (L.summary && L.summary.overdue) || 0;
  h += '<div class="m-sec-h">대출 중 ' + loans.length + '권'
    + (soon ? '<span class="lib-flag soon">반납 임박 ' + soon + '</span>' : '')
    + (late ? '<span class="lib-flag over">연체 ' + late + '</span>' : '') + '</div>';
  if (!loans.length){
    h += '<div class="v7-card" style="padding:13px 15px"><div class="v7-note" style="padding:0">지금 대출 중인 책이 없어요.</div></div>';
  } else {
    h += '<div class="v7-card" style="padding:4px 15px">';
    loans.forEach(function(l){
      h += '<div class="lib-item"><div class="lib-item-c">'
        + '<div class="lib-item-t">' + esc(l.title || '도서') + '</div>'
        + '<div class="lib-item-m">' + (l.type ? esc(l.type) + ' · ' : '')
          + '대출 ' + esc(libDateText(l.lentAt)) + ' · 반납 ' + esc(libDateText(l.dueAt))
          + (l.extend ? ' · ' + esc(l.extend) : '')
        + '</div></div><div class="lib-item-r">' + libDdayChip(l) + '</div></div>';
    });
    h += '</div>';
  }

  const res = L.reservations || [];
  h += '<div class="m-sec-h" style="margin-top:12px">예약 ' + res.length + '건</div>';
  if (!res.length){
    h += '<div class="v7-card" style="padding:13px 15px"><div class="v7-note" style="padding:0">예약한 책이 없어요.</div></div>';
  } else {
    h += '<div class="v7-card" style="padding:4px 15px">';
    res.forEach(function(r){
      h += '<div class="lib-item"><div class="lib-item-c">'
        + '<div class="lib-item-t">' + esc(r.title || '도서') + '</div>'
        + '<div class="lib-item-m">' + (r.rank ? esc(r.rank) + '번째 · ' : '') + '예약 ' + esc(libDateText(r.reservedAt))
          + (r.dueAt ? ' · 반납예정 ' + esc(libDateText(r.dueAt)) : '') + (r.hold ? ' · 보유 ' + esc(r.hold) : '')
        + '</div></div><div class="lib-item-r"><span class="lib-dd">' + esc(r.rank ? r.rank + '번' : '예약') + '</span></div></div>';
    });
    h += '</div>';
  }

  const lost = L.lost || [];
  if (lost.length){
    h += '<div class="m-sec-h" style="margin-top:12px">분실 ' + lost.length + '건</div><div class="v7-card" style="padding:4px 15px">';
    lost.forEach(function(x){
      h += '<div class="lib-item"><div class="lib-item-c"><div class="lib-item-t">' + esc(x.title || '도서') + '</div>'
        + '<div class="lib-item-m">신고 ' + esc(libDateText(x.reportedAt)) + (x.closeAt ? ' · 처리마감 ' + esc(libDateText(x.closeAt)) : '') + '</div></div>'
        + '<div class="lib-item-r"><span class="lib-dd over">분실</span></div></div>';
    });
    h += '</div>';
  }

  /* v39 — 대출 이력: 기간(30·120·365일)을 골라 다시 조회하고, 그 기간 총 대출 권수를 함께 보여 준다 */
  const hist = L.history || [];
  const want = LIB.days;
  const got = Number(L.historyDays) || want;
  const switching = LIB.loansLoading && LIB.loansDays !== want;
  const cut = Date.now() - (want - 1) * 86400000;
  const inPeriod = hist.filter(function(x){
    const t = Date.parse(String(x.lentAt || '') + 'T00:00:00+09:00');
    return !x.lentAt || isNaN(t) || t >= cut;
  });
  h += '<div class="m-sec-h" style="margin-top:12px">대출 이력'
    + '<span class="lib-flag">' + (switching ? '불러오는 중…' : '총 ' + inPeriod.length + '권 대출') + '</span></div>';
  h += '<div class="lib-days" role="group" aria-label="대출 이력 기간">'
    + LIB_DAYS.map(function(d){
        const on = want === d;
        return '<button type="button" data-libdays="' + d + '" aria-pressed="' + (on ? 'true' : 'false') + '"'
          + (on ? ' class="on"' : '') + '>' + esc(libDaysLabel(d)) + '</button>';
      }).join('')
    + '</div>';
  if (switching){
    h += '<div class="v7-note" style="padding:2px 0 0">최근 ' + want + '일 이력을 불러오는 중…</div>';
  } else if (!inPeriod.length){
    h += '<div class="v7-card" style="padding:13px 15px"><div class="v7-note" style="padding:0">최근 ' + want + '일 동안 대출한 책이 없어요.</div></div>';
  } else {
    h += '<details class="lib-hist"' + (LIB.histOpen ? ' open' : '') + '><summary>목록 보기 '
      + '<span class="n">' + inPeriod.length + '건 · 최근 ' + got + '일</span></summary>'
      + '<div class="v7-card" style="padding:4px 15px">';
    inPeriod.forEach(function(x){
      h += '<div class="lib-item"><div class="lib-item-c"><div class="lib-item-t">' + esc(x.title || '도서') + '</div>'
        + '<div class="lib-item-m">대출 ' + esc(libDateText(x.lentAt)) + (x.returnedAt ? ' · 반납 ' + esc(libDateTimeText(x.returnedAt)) : '')
        + (x.overdue && x.overdue !== '0' ? ' · 연체 ' + esc(x.overdue) : '') + '</div></div></div>';
    });
    h += '</div></details>';
  }
  if (!switching && got < want && inPeriod.length){
    h += '<div class="v7-note" style="padding:6px 0 0">도서관이 최근 ' + got + '일 자료만 돌려줘서 그 기간으로 세었습니다.</div>';
  }

  h += '<div class="chiprow" style="padding:10px 0 0">'
    + '<button class="btn line sm" type="button" data-libact="refresh"' + (LIB.loansLoading ? ' disabled' : '') + '>'
      + (LIB.loansLoading ? '불러오는 중…' : '새로고침') + '</button>'
    + '<a class="btn line sm" href="' + esc(LIB_URL.lent) + '" target="_blank" rel="noopener">도서관에서 열기</a>'
    + '</div>';
  h += '<div class="v7-note" style="padding:8px 0 0">'
    + (LIB.loansAt ? libTimeText(new Date(LIB.loansAt).toISOString()) + ' 조회' + (LIB.loansCached ? ' · 기기에 저장된 결과' : '') : '')
    + (LIB.loansAt ? ' · ' : '') + '연장·예약취소는 도서관 사이트에서 해 주세요.'
    + '</div>';
  return h;
}

function libNoticePane(){
  if (!LIB.info && !LIB.infoErr) return '<div class="v7-note" style="padding:10px 2px">도서관 공지를 불러오는 중…</div>';
  if (!LIB.info){
    return '<div class="v7-card" style="padding:13px 15px"><div class="v7-note" style="padding:0">' + esc(LIB.infoErr || '도서관 공지를 불러오지 못했어요.') + '</div>'
      + '<div class="chiprow" style="padding:8px 0 0"><button class="btn line sm" type="button" data-libact="refreshInfo">다시 시도</button></div></div>';
  }
  const list = LIB.info.notices || [];
  let h = '<div class="m-sec-h">도서관 공지 ' + list.length + '건</div>';
  h += '<div class="v7-card" style="padding:0 15px">';
  if (!list.length) h += '<div class="v7-note" style="padding:12px 0">표시할 공지가 없습니다.</div>';
  list.forEach(function(n){
    h += '<a class="lib-nr" href="' + esc(n.url || LIB_URL.board) + '" target="_blank" rel="noopener">'
      + '<div class="lib-nr-c"><div class="lib-item-t">' + esc(n.title) + '</div>'
      + '<div class="lib-item-m">' + esc(n.author || '도서관') + (n.date ? ' · ' + fmtDate(n.date) : '')
      + (n.views ? ' · 조회 ' + n.views : '') + '</div></div><span class="ar">›</span></a>';
  });
  h += '</div>';
  h += '<div class="chiprow" style="padding:10px 0 0">'
    + '<a class="btn line sm" href="' + esc(LIB_URL.board) + '" target="_blank" rel="noopener">공지 전체 보기</a>'
    + '<button class="btn line sm" type="button" data-libact="refreshInfo"' + (LIB.infoLoading ? ' disabled' : '') + '>'
      + (LIB.infoLoading ? '불러오는 중…' : '새로고침') + '</button></div>';
  h += '<div class="v7-note" style="padding:8px 0 0">' + (LIB.info.fetchedAt ? libTimeText(LIB.info.fetchedAt) + ' 기준' : '') + ' · 도서관 홈페이지(ycc4.yc.ac.kr) 공지</div>';
  return h;
}

function libHoursPane(){
  if (!LIB.info && !LIB.infoErr) return '<div class="v7-note" style="padding:10px 2px">이용시간을 불러오는 중…</div>';
  if (!LIB.info){
    return '<div class="v7-card" style="padding:13px 15px"><div class="v7-note" style="padding:0">' + esc(LIB.infoErr || '이용시간을 불러오지 못했어요.') + '</div>'
      + '<div class="chiprow" style="padding:8px 0 0"><button class="btn line sm" type="button" data-libact="refreshInfo">다시 시도</button></div></div>';
  }
  const hours = LIB.info.hours || {};
  const kinds = (LIB.info.hoursKinds && LIB.info.hoursKinds.length) ? LIB.info.hoursKinds : Object.keys(hours);
  const today = new Date();
  const dow = today.getDay();
  let h = '';
  kinds.forEach(function(k){
    const rows = hours[k] || [];
    if (!rows.length) return;
    h += '<div class="lib-hours"><div class="lib-hours-h">' + esc(k) + '</div>';
    rows.forEach(function(r){
      h += '<div class="lib-hours-r"><span class="r">' + esc(r.room) + '</span><span class="v">' + esc(r.time || '-') + '</span></div>';
    });
    h += '</div>';
  });
  if (!h) h = '<div class="v7-empty">이용시간 정보를 받지 못했어요. 도서관 홈페이지에서 확인해 주세요.</div>';
  h += '<div class="v7-note" style="padding:10px 0 0">'
    + (dow === 0 || dow === 6 ? '오늘은 주말이라 <b>주말/공휴일</b> 시간이 적용됩니다. ' : '')
    + '시험기간·공휴일에는 도서관 공지의 안내가 우선합니다.</div>';
  h += '<div class="chiprow" style="padding:8px 0 0"><a class="btn line sm" href="' + esc(LIB_URL.home) + '" target="_blank" rel="noopener">도서관 홈페이지</a></div>';
  return h;
}
