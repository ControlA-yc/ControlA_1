/* js/features/notices/list.js — 공지 목록·실시간 API·공지 검색·공지 탭 화면 */

/* ---------------- 공지 · 실시간 API + 웹 푸시 ---------------- */
const HONEY_API = '/w';   // 중계 서버는 Pages Functions 프록시(/w)를 지난다 — 브라우저에는 백엔드 주소가 보이지 않는다

const LIVE = { items:null, meta:null, error:'', loading:false };

function noticeList(){
  const base = (LIVE.items && LIVE.items.length) ? LIVE.items : NOTICES;
  /* v24 — 상남숙사 공지(DORM_NOTICES)는 공지 탭에 섞지 않고 기숙사·생활관 시트에서만 보여 준다. */
  const seen = {};
  const out = [];
  base.forEach(function(n){
    if (!n || !n.title) return;
    const key = String(n.no || n.articleNo || n.title);
    if (seen[key]) return;
    seen[key] = 1; out.push(n);
  });
  return out;
}

function dormNoticeList(){ return DORM_NOTICES.slice(); }

/* v41-6 — 공지 검색(학교 게시판 전체).
   기존 : 화면에 불러온 최근 20건만 클라이언트에서 걸러 예전 공지가 안 나왔다.
   지금 : 입력을 멈추면(400ms) Worker /api/notices?q=… 로 게시판 자체 검색(srSearchVal)을 부르고,
          결과·전체 건수·더보기(다음 쪽)를 보여 준다. 검색어를 지우면 원래 최근 공지로 돌아간다. */
const NSEARCH = { q:'', key:'title', page:0, rows:[], total:null, pages:null, loading:false, error:'', at:0, seq:0, timer:0 };

const NSEARCH_MIN = 2;      // 한 글자는 너무 넓어서 두 글자부터

const NSEARCH_DEBOUNCE = 400;

const NSEARCH_LIMIT = 20;

function noticeMap(n){
  return { no:String(n.articleNo), cat:n.category || '일반', title:n.title, org:n.author || '', date:n.date || '', end:n.deadline || '',
    kind:n.deadlineKind || '',
    ddayLabel:n.ddayLabel || null, dday:(typeof n.dday === 'number' ? n.dday : null), url:n.url || '',
    isNew:!!n.isNew, hasFile:!!n.hasFile, live:true };
}

/* 검색 결과는 2017년 같은 예전 공지까지 나오므로, 해가 다르면 연도를 함께 보여 준다 */
function noticeSearchDate(s){
  const d = dateOnly(s); if (!d) return '-';
  const p = d.split('-');
  if (Number(p[0]) === new Date().getFullYear()) return fmtDate(s);
  return p[0] + '.' + (+p[1]) + '.' + (+p[2]);
}

function noticeSearchActive(){
  return state.noticeCat !== '도서관' && state.noticeQ.trim().length >= NSEARCH_MIN;
}

function noticeSearchKeyParam(){
  return NSEARCH.key === 'all' ? 'all' : 'article_title';
}

function noticeSearchReset(){
  NSEARCH.q = ''; NSEARCH.page = 0; NSEARCH.rows = []; NSEARCH.total = null; NSEARCH.pages = null;
  NSEARCH.loading = false; NSEARCH.error = ''; NSEARCH.seq++;
  clearTimeout(NSEARCH.timer);
}

async function noticeSearchRun(reset, force){
  const q = state.noticeQ.trim();
  if (q.length < NSEARCH_MIN || state.noticeCat === '도서관') return;
  clearTimeout(NSEARCH.timer);
  if (reset && NSEARCH.q !== q){ NSEARCH.rows = []; NSEARCH.page = 0; NSEARCH.total = null; NSEARCH.pages = null; }
  const seq = ++NSEARCH.seq;
  NSEARCH.q = q; NSEARCH.loading = true; NSEARCH.error = '';
  noticePaintRows();
  const page = reset ? 1 : NSEARCH.page + 1;
  try {
    const res = await fetch(HONEY_API + '/api/notices?q=' + encodeURIComponent(q)
      + '&searchKey=' + encodeURIComponent(noticeSearchKeyParam())
      + '&limit=' + NSEARCH_LIMIT + '&page=' + page + (force ? '&refresh=1' : ''), { cache:'no-store' });
    const d = await res.json();
    if (seq !== NSEARCH.seq) return;                        // 더 새로운 검색이 있으면 이 응답은 버린다
    if (!res.ok || !d || !d.ok) throw new Error((d && (d.message || d.error)) || ('HTTP ' + res.status));
    const rows = (d.notices || []).map(noticeMap).map(function(n){
      n.dateLabel = noticeSearchDate(n.date);
      if (n.end) n.endLabel = noticeSearchDate(n.end);
      return n;
    });
    NSEARCH.rows = page === 1 ? rows : NSEARCH.rows.concat(rows);
    NSEARCH.page = page;
    NSEARCH.total = (typeof d.totalCount === 'number') ? d.totalCount : rows.length;
    NSEARCH.pages = (typeof d.totalPages === 'number') ? d.totalPages : page;
    NSEARCH.at = Date.now();
  } catch (e){
    if (seq !== NSEARCH.seq) return;
    NSEARCH.error = String(e && e.message || e);
  }
  NSEARCH.loading = false;
  noticePaintRows();
}

function noticeSearchSchedule(){
  clearTimeout(NSEARCH.timer);
  const q = state.noticeQ.trim();
  if (q.length < NSEARCH_MIN){ noticeSearchReset(); noticePaintRows(); return; }
  if (NSEARCH.q !== q || NSEARCH.error){
    NSEARCH.rows = []; NSEARCH.page = 0; NSEARCH.total = null; NSEARCH.pages = null; NSEARCH.error = '';
  }
  NSEARCH.timer = setTimeout(function(){ noticeSearchRun(true); }, NSEARCH_DEBOUNCE);
}

function noticeSearchLeftHTML(){
  return '<div class="ns-keys" role="group" aria-label="검색 범위">'
    + '<button type="button" class="ns-key' + (NSEARCH.key !== 'all' ? ' on' : '') + '" data-nskey="title" aria-pressed="' + (NSEARCH.key !== 'all') + '">제목</button>'
    + '<button type="button" class="ns-key' + (NSEARCH.key === 'all' ? ' on' : '') + '" data-nskey="all" aria-pressed="' + (NSEARCH.key === 'all') + '">제목+내용</button>'
    + '<button type="button" class="ns-clear" id="nsClear">검색 지우기</button></div>';
}

function noticeSearchRowsHTML(){
  const q = state.noticeQ.trim();
  const name = esc(q);
  const total = NSEARCH.total;
  const shown = NSEARCH.rows.length;
  const pending = NSEARCH.loading || (!!q && NSEARCH.q !== q);   // 디바운스 대기 중에도 "찾는 중"으로 보인다
  const head = (!shown && pending)
    ? '‘' + name + '’ 찾는 중…'
    : (NSEARCH.error ? '‘' + name + '’ 검색 실패' : '‘' + name + '’ 검색 결과 ' + (total == null ? shown + '건' : total + '건'));
  let html = '<div class="v30-sep"></div>'
    + '<div class="sect" style="padding-top:14px"><div class="sect-h"><h2>' + head + '</h2><span class="sub">학교 게시판 전체</span></div>'
    + noticeSearchLeftHTML()
    + '<div class="card" id="nsCard">';
  if (!shown && pending){
    html += '<div class="empty">학교 게시판에서 찾는 중…</div>';
  } else if (NSEARCH.error && !shown){
    html += '<div class="empty">검색에 실패했어요 · 잠시 뒤 다시 시도해 주세요</div>';
  } else if (!shown && !pending){
    html += '<div class="empty">‘' + name + '’에 맞는 공지가 없습니다.<br>다른 낱말로 찾거나 ‘제목+내용’으로 넓혀 보세요.</div>';
  } else {
    NSEARCH.rows.forEach(function(n){ html += v31NoticeRow(n, false); });
    html += '<div class="ns-more-row" data-no-filler="1">'
      + '<span class="ns-more-info">' + (total != null ? '전체 ' + total + '건 중 ' + shown + '건' : shown + '건')
      + (NSEARCH.loading ? ' · 불러오는 중…' : '') + '</span>'
      + (total != null && shown < total ? '<button class="btn line sm" type="button" id="nsMore">' + (NSEARCH.loading ? '…' : '더보기') + '</button>' : '')
      + '</div>';
  }
  html += '</div>';
  html += '<div class="note" style="padding:9px 0 0">최근 20건만이 아니라 학교 게시판 전체에서 찾은 결과예요. 검색어를 지우면 최근 공지로 돌아갑니다.</div>';
  html += '</div>';
  return { html: html, kwCount: 0 };
}

async function loadNotices(force){
  if (LIVE.loading) return;
  LIVE.loading = true; LIVE.error = '';
  if (state.view === 'notice') renderNotice();
  try {
    const res = await fetch(HONEY_API + '/api/notices?limit=20' + (force ? '&refresh=1' : ''), { cache:'no-store' });
    if (!res.ok) throw new Error('HTTP ' + res.status);
    const d = await res.json();
    if (!d.ok || !Array.isArray(d.notices)) throw new Error('응답 형식 오류');
    LIVE.items = d.notices.map(noticeMap);
    LIVE.meta = { fetchedAt:d.fetchedAt, totalCount:d.totalCount, cached:!!d.cached, source:d.source };
  } catch (e){ LIVE.error = String(e && e.message || e); }
  LIVE.loading = false;
  if (state.view === 'notice') renderNotice();
  renderHome();
}

function liveStatusHTML(){
  if (LIVE.loading) return '<div class="status"><i class="dot wait"></i>실시간 공지를 불러오는 중…</div>';
  if (LIVE.error) return '<div class="status"><i class="dot off"></i>실시간 연결 실패 · 저장된 공지 ' + NOTICES.length + '건을 보여 줍니다</div>';
  if (LIVE.items){
    const t = LIVE.meta && LIVE.meta.fetchedAt ? new Date(LIVE.meta.fetchedAt) : new Date();
    return '<div class="status"><i class="dot"></i>실시간 공지 ' + LIVE.items.length + '건 · ' + pad(t.getHours()) + ':' + pad(t.getMinutes()) + ' 갱신'
      + (LIVE.meta && LIVE.meta.cached ? ' (캐시)' : '') + ' · 전체 ' + (LIVE.meta ? LIVE.meta.totalCount : '-') + '건</div>';
  }
  return '<div class="status"><i class="dot wait"></i>저장된 공지를 표시하고 있습니다</div>';
}

/* v31 — 공지 한 줄: 홈 '주요 공지'와 같은 모양(왼쪽 코랄 D-day 배지 · 제목 · 오른쪽 마감일).
   기한이 없는 공지는 왼쪽에 분류를 둔다. */
function v31NoticeChip(n){
  const k = noticeKind(n);
  if (k === 'apply'){
    const dd = noticeDdayText(n);
    const d = (typeof n.dday === 'number') ? n.dday : (n.end ? daysUntil(n.end) : null);
    return '<span class="ddx' + (d != null && d > 7 ? ' op' : '') + '">' + esc(dd || '신청') + '</span>';
  }
  if (k === 'operation') return '<span class="ddx op">운영</span>';
  if (k === 'unknown') return '<span class="ddx op">원문</span>';
  return '<span class="v31-cat">' + esc(n.cat || '공지') + '</span>';
}

function v31NoticeRight(n){
  const k = noticeKind(n);
  const end = n.endLabel || fmtDate(n.end);
  if (k === 'apply') return end + ' 마감';
  if (k === 'operation') return end + ' 종료';
  if (k === 'unknown') return '원문 확인';
  return '';
}

function v31NoticeRow(n, kwHit){
  const right = v31NoticeRight(n);
  /* v41-12 — 시험 시간표 공지는 목록에서 바로 D-day로 가져올 수 있게 한다 */
  const examGet = v4112ExamNotice(n)
    ? '<button class="v4112-go" type="button" data-examget="' + esc(n.no) + '" aria-label="' + esc(n.title) + ' 시험 시간표를 내 시험 D-day로 가져오기">가져오기</button>'
    : '';
  return '<div class="item v31-nr" data-no="' + esc(n.no) + '">'
    + '<div class="v31-chip">' + v31NoticeChip(n) + '</div>'
    + '<div class="v31-c"><div class="t">' + esc(n.title) + '</div>'
    + '<div class="m">' + (n.isNew ? '<i class="v31-new" aria-label="새 공지"></i>' : '')
    + esc(n.cat) + ' · ' + esc(n.org) + ' · ' + esc(n.dateLabel || fmtDate(n.date))
    + (n.hasFile ? ' · 첨부' : '') + (kwHit ? ' · <b style="color:var(--amber-text)">내 키워드</b>' : '') + '</div></div>'
    + (examGet ? '<div class="v31-r" style="max-width:64px">' + examGet + '</div>'
       : (right ? '<div class="v31-r">' + esc(right) + '</div>' : '<div class="v31-r">›</div>'))
    + '</div>';
}

/* v38 — 공지 탭의 '도서관' 갈래: 도서관 홈페이지 공지(원문 링크로 연다) */
/* v38 — 도서관 갈래에서는 학교 공지 상태줄 대신 도서관 공지 상태를 보여 준다 */
function libStatusHTML(){
  if (LIB.infoLoading && !LIB.info) return '<div class="status"><i class="dot wait"></i>도서관 공지를 불러오는 중…</div>';
  if (!LIB.info) return '<div class="status"><i class="dot off"></i>도서관 연결 실패 · 도서관 홈페이지에서 확인해 주세요</div>';
  const at = LIB.info.fetchedAt ? new Date(LIB.info.fetchedAt) : null;
  const hm = (at && !isNaN(at.getTime())) ? (pad(at.getHours()) + ':' + pad(at.getMinutes()) + ' 갱신') : '도서관 홈페이지 기준';
  return '<div class="status"><i class="dot"></i>도서관 공지 ' + (LIB.info.notices || []).length + '건 · ' + hm
    + (LIB.info.cached ? ' (캐시)' : '') + '</div>';
}

function libCatRowsHTML(){
  const qi = state.noticeQ.trim();
  const all = (LIB.info && LIB.info.notices) ? LIB.info.notices : [];
  let rows = all.slice();
  if (qi) rows = rows.filter(function(n){ return (n.title + ' ' + (n.author || '')).indexOf(qi) >= 0; });
  let html = '<div class="v30-sep"></div>';
  html += '<div class="sect" style="padding-top:14px"><div class="sect-h"><h2>도서관 공지 ' + rows.length + '건</h2><span class="sub">ycc4.yc.ac.kr</span></div><div class="card">';
  if (!all.length && LIB.infoLoading) html += '<div class="empty">도서관 공지를 불러오는 중…</div>';
  else if (!all.length && LIB.infoErr) html += '<div class="empty">' + esc(LIB.infoErr) + '</div>';
  else if (!rows.length) html += '<div class="empty">조건에 맞는 도서관 공지가 없습니다.</div>';
  rows.forEach(function(n){
    html += '<a class="item v31-nr lib-nrlink" href="' + esc(n.url || LIB_URL.board) + '" target="_blank" rel="noopener">'
      + '<div class="v31-chip"><span class="v31-cat">도서관</span></div>'
      + '<div class="v31-c"><div class="t">' + esc(n.title) + '</div>'
      + '<div class="m">' + esc(n.author || '도서관') + (n.date ? ' · ' + fmtDate(n.date) : '') + (n.views ? ' · 조회 ' + n.views : '') + '</div></div>'
      + '<div class="v31-r">›</div></a>';
  });
  html += '</div><div class="note" style="padding-left:0;padding-right:0">도서관 공지는 도서관 홈페이지 원문으로 열립니다. 이용시간·내 대출은 [더보기 → 도서관 · 대출 현황]에서 볼 수 있어요.</div></div>';
  return { html: html, kwCount: 0 };
}

/* v35 — 공지 검색도 입력창을 그대로 두고 목록·키워드 칩 숫자만 갱신한다(한글 IME 조합 유지). */
function noticeRowsHTML(){
  if (state.noticeCat === '도서관') return libCatRowsHTML();
  if (noticeSearchActive()) return noticeSearchRowsHTML();
  const kwOn = activeKeywords();
  const kwHit = n => kwOn.some(k => KW_RULES[k] && KW_RULES[k](n));
  const q = state.noticeQ.trim();
  let rows = noticeList().slice();
  if (state.noticeCat !== '전체') rows = rows.filter(n => n.cat === state.noticeCat);
  if (q) rows = rows.filter(n => (n.title + ' ' + n.org).indexOf(q) >= 0);
  const kwCount = rows.filter(kwHit).length;
  if (state.noticeKw) rows = rows.filter(kwHit);
  let html = '<div class="v30-sep"></div>';
  html += '<div class="sect" style="padding-top:14px"><div class="sect-h"><h2>' + (state.noticeKw ? '내 키워드 공지' : state.noticeCat + ' 공지') + ' ' + rows.length + '건</h2>'
    + (kwOn.length ? '<span class="sub">키워드 ' + esc(kwOn.join('·')) + '</span>' : '') + '</div><div class="card">';
  if (q && q.length < NSEARCH_MIN) html += '<div class="empty">두 글자 이상 입력하면 학교 게시판 전체에서 찾아요.</div>';
  else if (!rows.length) html += '<div class="empty">조건에 맞는 공지가 없습니다.</div>';
  rows.forEach(function(n){ html += v31NoticeRow(n, kwOn.length && kwHit(n)); });
  html += '</div></div>';
  return { html: html, kwCount: kwCount };
}

function noticeRowsBind(scope){
  scope.querySelectorAll('[data-no]').forEach(function(row){
    row.addEventListener('click', function(){
      const no = row.dataset.no;
      const n = noticeList().find(x => x.no === no) || NSEARCH.rows.find(x => x.no === no);
      if (n) openNoticeSheet(n);
    });
  });
  /* v41-12 — 목록 행의 [가져오기]: 공지 상세를 거치지 않고 바로 시험 시간표 가져오기 */
  scope.querySelectorAll('[data-examget]').forEach(function(b){
    b.addEventListener('click', function(ev){
      ev.stopPropagation();
      ev.preventDefault();
      const no = b.dataset.examget;
      const n = noticeList().find(x => x.no === no) || NSEARCH.rows.find(x => x.no === no) || { no: no, title: '' };
      v4112Open(n);
    });
  });
}

/* v41-6 — 검색 결과 화면의 버튼(범위 전환·더보기·검색 지우기) */
function noticeSearchBind(scope){
  if (!scope) return;
  scope.querySelectorAll('[data-nskey]').forEach(function(b){
    b.addEventListener('click', function(){
      const k = b.dataset.nskey === 'all' ? 'all' : 'title';
      if (k === NSEARCH.key) return;
      NSEARCH.key = k;
      NSEARCH.rows = []; NSEARCH.page = 0; NSEARCH.total = null; NSEARCH.pages = null;
      noticeSearchRun(true);
    });
  });
  const more = scope.querySelector('#nsMore');
  if (more) more.addEventListener('click', function(){ if (!NSEARCH.loading) noticeSearchRun(false); });
  const clr = scope.querySelector('#nsClear');
  if (clr) clr.addEventListener('click', function(){
    state.noticeQ = '';
    noticeSearchReset();
    const input = $('#noticeQ');
    if (input) input.value = '';
    noticePaintRows();
    if (input && input.focus) input.focus();
  });
}

function noticePaintRows(){
  const box = $('#noticeRows');
  if (!box) return null;
  const searching = noticeSearchActive();
  const view = $('#view-notice');
  if (view && view.classList) view.classList.toggle('searching', searching);
  const out = noticeRowsHTML();
  box.innerHTML = out.html;
  noticeRowsBind(box);
  if (searching) noticeSearchBind(box);
  const chip = $('#kwChip');
  if (chip) chip.textContent = state.noticeKw ? '내 키워드 보는 중' : '내 키워드 ' + out.kwCount + '건';
  return box;
}

function renderNotice(){
  if (!PUSH.checked){ setTimeout(pushInit, 0); }

  let html = '<div class="tabs" id="nTabs">'
    + NOTICE_CATS.map(c => '<button type="button" data-cat="' + c + '" class="' + (state.noticeCat === c ? 'on' : '') + '">' + c + '</button>').join('')
    + '</div>';
  html += '<div id="liveStatus">' + (state.noticeCat === '도서관' ? libStatusHTML() : liveStatusHTML()) + '</div>';
  html += '<div class="search"><input id="noticeQ" type="search" placeholder="' + (state.noticeCat === '도서관' ? '도서관 공지 검색' : '공지 검색 · 학교 게시판 전체') + '" value="' + esc(state.noticeQ) + '" aria-label="공지 검색">'
    + '<button class="btn line sm" type="button" id="noticeRefresh">' + (LIVE.loading ? '…' : '새로고침') + '</button></div>';

  const kwOn = activeKeywords();
  html += (state.noticeCat === '도서관' ? '' : '<div class="kwchips">'
    + '<button type="button" id="kwChip" class="' + (state.noticeKw ? 'on' : '') + '">' + (state.noticeKw ? '내 키워드 보는 중' : '내 키워드 0건') + '</button>'
    + kwOn.map(k => '<button type="button" data-kwtoggle="' + esc(k) + '" class="kw">#' + esc(k) + ' ✓</button>').join('')
    + '</div>');

  html += '<div id="noticeRows"></div>';

  html += '<div class="v30-sep"></div>';
  html += '<div class="sect" style="padding-top:14px"><div class="sect-h"><h2>푸시 알림</h2><span class="sub">' + (PUSH.subscribed ? '켜짐' : '꺼짐') + '</span></div>'
    + '<div class="pushcard" style="padding-left:0;padding-right:0"><div style="min-width:0"><b>키워드 푸시 알림</b>'
    + '<div class="sub">새 공지가 올라오면 15분 안에 알려드립니다.<br>' + (PUSH.subscribed ? '받는 키워드: <b>' + (kwOn.length ? esc(kwOn.join('·')) : '전체 공지') + '</b>' : '알림을 켜면 이 기기로 푸시가 옵니다.') + '</div>'
    + (PUSH.msg ? '<div class="st">' + esc(PUSH.msg) + '</div>' : '') + '</div>'
    + '<button class="btn sm" type="button" id="pushBtn"' + (PUSH.busy ? ' disabled' : '') + '>' + (PUSH.busy ? '처리 중' : (PUSH.subscribed ? '알림 끄기' : '알림 받기')) + '</button></div>'
    + '<div class="note" style="padding-left:0;padding-right:0">아이폰은 <b>홈 화면에 추가</b>한 앱에서만 푸시를 받을 수 있습니다(Safari 16.4 이상).</div></div>';

  html += '<div class="v30-sep"></div>';
  html += '<div class="sect" style="padding-top:14px"><div class="sect-h"><h2>알림 키워드</h2><span class="sub">' + (PUSH.subscribed ? '켜면 바로 반영' : '이 기기에 저장') + '</span></div><div class="card subs" style="padding:0">';
  KW_LIST.forEach(function(k){
    html += '<div class="row" data-sub="' + esc(k) + '"><div><div style="font-size:13px;font-weight:700">' + esc(k) + '</div>'
      + '<div class="sub">' + esc(KW_DESC[k] || (k + ' 관련 공지')) + '</div></div>'
      + '<div class="sw' + (state.subs[k] ? ' on' : '') + '" role="switch" aria-checked="' + (!!state.subs[k]) + '"></div></div>';
  });
  html += '</div><div class="note" style="padding-left:0;padding-right:0">공지 목록에서 ‘내 키워드’로 모아 볼 수 있고, 푸시를 켜 두면 같은 키워드의 새 공지를 알림으로 받습니다.</div></div>';
  html += '<div class="note">공지 원문: 학교 홈페이지 공지사항(www.yc.ac.kr) · 실시간 API(yc-honeybot-api) 기준.</div>';

  const el = $('#view-notice');
  el.innerHTML = html;

  el.querySelectorAll('[data-cat]').forEach(b => b.addEventListener('click', function(){
    state.noticeCat = b.dataset.cat;
    if (state.noticeCat === '도서관'){
      state.noticeKw = false;
      if (!LIB.info && !LIB.infoLoading && !LIB.infoErr) libLoadInfo();
    }
    renderNotice();
  }));
  const qi = el.querySelector('#noticeQ');
  qi.addEventListener('compositionstart', function(){ state.noticeComposing = true; });
  qi.addEventListener('compositionend', function(){ state.noticeComposing = false; state.noticeQ = qi.value; noticeSearchSchedule(); });
  qi.addEventListener('input', function(ev){
    if (ev.isComposing || state.noticeComposing) return;
    state.noticeQ = qi.value;
    noticeSearchSchedule();
  });
  qi.addEventListener('search', function(){ state.noticeQ = qi.value; noticeSearchSchedule(); });
  el.querySelector('#noticeRefresh').addEventListener('click', function(){
    if (noticeSearchActive()) noticeSearchRun(true, true); else loadNotices(true);
  });
  el.querySelectorAll('[data-sub]').forEach(function(row){
    row.addEventListener('click', function(){
      const k = row.dataset.sub; state.subs[k] = !state.subs[k]; store.set('yc_subs', state.subs);
      renderNotice(); pushSyncKeywords();
      if (state.subs[k]) askPushOnFirstKeyword();
    });
  });
  const kc = el.querySelector('#kwChip');
  if (kc) kc.addEventListener('click', function(){ state.noticeKw = !state.noticeKw; renderNotice(); });
  el.querySelectorAll('[data-kwtoggle]').forEach(function(b){
    b.addEventListener('click', function(){ state.subs[b.dataset.kwtoggle] = false; store.set('yc_subs', state.subs); renderNotice(); pushSyncKeywords(); });
  });
  el.querySelector('#pushBtn').addEventListener('click', function(){ if (PUSH.subscribed) pushUnsubscribe(); else pushSubscribe(); });
  if (state.noticeCat === '도서관'){
    const onb = el.querySelector('#nTabs button.on');
    try { if (onb && onb.scrollIntoView) onb.scrollIntoView({ block:'nearest', inline:'center' }); } catch(e){}
    if (!LIB.info && !LIB.infoLoading && !LIB.infoErr) libLoadInfo();
  }
  noticePaintRows();
  /* v41-6 — 다른 화면을 다녀오거나 갈래를 바꿔 다시 그릴 때도 검색을 이어 간다(결과가 없거나 검색어가 바뀜) */
  if (noticeSearchActive()){
    const q = state.noticeQ.trim();
    if (NSEARCH.q !== q || (!NSEARCH.rows.length && !NSEARCH.loading)) noticeSearchSchedule();
  }
}
