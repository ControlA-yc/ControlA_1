const NOTICE = { items:null, meta:null, error:'', loading:false };
const NSEARCH = { q:'', scope:'title', page:0, rows:[], total:null, loading:false, error:'', seq:0, timer:0 };
const KEYWORDS = ['장학', '취업', '비교과', '행사'];
const KEYWORD_RULES = {
  '장학': n => n.cat === '장학' || /장학/.test(n.title),
  '취업': n => n.cat === '취업' || /채용|취업|인턴|트랙/.test(n.title),
  '비교과': n => n.cat === '비교과' || /비교과|모집|프로그램|특강|캠프|경진/.test(n.title),
  '행사': n => n.cat === '행사' || /행사|축제|이벤트|공모/.test(n.title)
};
const PUSH = { supported:false, subscribed:false, busy:false, msg:'' };

async function readJson(res){
  const text = await res.text();
  try{ return JSON.parse(text); }
  catch(e){ throw new Error(/^\s*</.test(text) ? '서버 대신 웹페이지가 돌아왔어요 (/w 프록시 확인)' : '응답 형식 오류'); }
}

function mapNotice(n){
  return { no:String(n.articleNo), cat:n.category || '일반', title:n.title, org:n.author || '', date:n.date || '', end:n.deadline || '',
    kind:n.deadlineKind || '', dday:typeof n.dday === 'number' ? n.dday : null, url:n.url || '', isNew:!!n.isNew, hasFile:!!n.hasFile, live:true };
}

function noticeItems(){
  const base = NOTICE.items && NOTICE.items.length ? NOTICE.items : NOTICES_FALLBACK;
  const seen = {};
  return base.filter(function(n){
    if (!n || !n.title) return false;
    const k = String(n.no || n.title);
    if (seen[k]) return false;
    seen[k] = 1; return true;
  });
}

// 받은 공지가 없을 때: 불러오는 중 / 실패 안내
function noticeEmptyHTML(){
  if (NOTICE.loading || (!NOTICE.items && !NOTICE.error)) return '<div class="skeleton-list"><i></i><i></i><i></i></div>';
  // 못 받으면 '불러오지 못했어요' 안내 (예비 목록 없음)
  if (NOTICE.error) return emptyState('bell',
    '공지를 불러오지 못했어요', '잠시 뒤 새로고침해 주세요.');
  return emptyState('bell', '공지가 없어요', '');
}

function noticeKind(n){
  const k = n.kind || '';
  if (k === 'apply' || k === 'operation' || k === 'unknown') return k;
  return n.end ? 'apply' : '';
}

function noticeDeadline(n){
  const k = noticeKind(n);
  if (!k || !n.end) return '';
  if (k === 'operation') return '<span class="dl op">운영 종료 ' + shortDate(n.end) + '</span>';
  if (k === 'unknown') return '<span class="dl op">기한은 원문 확인</span>';
  const d = typeof n.dday === 'number' ? n.dday : daysUntil(n.end);
  const cls = d < 0 ? 'past' : d <= 3 ? 'hot' : '';
  return '<span class="dl ' + cls + '">' + (d < 0 ? '마감' : ddayText(d)) + ' · ' + shortDate(n.end) + ' 마감</span>';
}

function myKeywords(){ return store.get(KEYS.keywords, []).filter(k => KEYWORDS.indexOf(k) >= 0); }
function keywordHit(n){ return myKeywords().some(k => KEYWORD_RULES[k](n)); }

async function loadNotices(force){
  if (NOTICE.loading) return;
  NOTICE.loading = true; NOTICE.error = '';
  if (state.view === 'notices') paintNoticeList();
  try{
    const res = await fetch(API + '/api/notices?limit=20' + (force ? '&refresh=1' : ''), { cache:'no-store' });
    if (!res.ok) throw new Error('HTTP ' + res.status);
    const d = await readJson(res);
    if (!d.ok || !Array.isArray(d.notices)) throw new Error(d.error || d.message || '응답 형식 오류');
    NOTICE.items = d.notices.map(mapNotice);
    NOTICE.meta = { fetchedAt:d.fetchedAt, total:d.totalCount };
  }catch(e){ NOTICE.error = String(e && e.message || e); }
  NOTICE.loading = false;
  if (state.view === 'notices') paintNoticeList();
  if (state.view === 'home') rerender();
}

async function searchNotices(reset){
  const q = state.noticeQuery.trim();
  if (q.length < 2) return;
  const seq = ++NSEARCH.seq;
  if (reset){ NSEARCH.rows = []; NSEARCH.page = 0; NSEARCH.total = null; }
  NSEARCH.q = q; NSEARCH.loading = true; NSEARCH.error = '';
  paintNoticeList();
  const page = NSEARCH.page + 1;
  try{
    const res = await fetch(API + '/api/notices?q=' + encodeURIComponent(q) + '&searchKey=' + (NSEARCH.scope === 'all' ? 'all' : 'article_title')
      + '&limit=20&page=' + page, { cache:'no-store' });
    const d = await readJson(res);
    if (seq !== NSEARCH.seq) return;
    if (!res.ok || !d || !d.ok) throw new Error((d && (d.message || d.error)) || 'HTTP ' + res.status);
    const rows = (d.notices || []).map(mapNotice);
    NSEARCH.rows = NSEARCH.rows.concat(rows);
    NSEARCH.page = page;
    NSEARCH.total = typeof d.totalCount === 'number' ? d.totalCount : NSEARCH.rows.length;
  }catch(e){
    if (seq !== NSEARCH.seq) return;
    NSEARCH.error = String(e && e.message || e);
  }
  NSEARCH.loading = false;
  paintNoticeList();
}

function noticeRowHTML(n){
  const hit = keywordHit(n);
  return '<button type="button" class="notice-row' + (state.noticeOpen === n.no ? ' on' : '') + '" data-notice="' + esc(n.no) + '">'
    + '<div class="nr-top"><span class="cat">' + esc(n.cat || '공지') + '</span>'
    + (n.isNew ? '<span class="new">NEW</span>' : '')
    + (hit ? '<span class="kw">관심</span>' : '')
    + (n.hasFile ? icon('file', 'xs') : '')
    + '<span class="date">' + esc(shortDate(n.date)) + '</span></div>'
    + '<b>' + esc(n.title) + '</b>'
    + '<div class="nr-bottom">' + (n.org ? '<span>' + esc(n.org) + '</span>' : '') + noticeDeadline(n) + '</div>'
    + '</button>';
}

function noticeStatusHTML(){
  if (NOTICE.loading) return '<span class="live wait"></span>학교 공지를 불러오는 중';
  if (NOTICE.error) return '<span class="live off"></span><span>서버 연결 실패 · 저장된 공지를 보여 드려요<br><small class="err-detail">' + esc(NOTICE.error) + ' · 설정 › 서버 연결에서 확인</small></span>';
  if (NOTICE.items){
    const t = NOTICE.meta && NOTICE.meta.fetchedAt ? new Date(NOTICE.meta.fetchedAt) : new Date();
    return '<span class="live"></span>실시간 · ' + pad(t.getHours()) + ':' + pad(t.getMinutes()) + ' 갱신';
  }
  return '<span class="live wait"></span>저장된 공지';
}

function noticeListHTML(){
  const q = state.noticeQuery.trim();
  if (q.length >= 2){
    const pending = NSEARCH.loading || NSEARCH.q !== q;
    let h = '<div class="list-meta"><span>‘' + esc(q) + '’ ' + (pending && !NSEARCH.rows.length ? '찾는 중…' : '검색 결과 ' + (NSEARCH.total == null ? NSEARCH.rows.length : NSEARCH.total) + '건') + '</span>'
      + '<div class="mini-seg"><button type="button" data-scope="title" class="' + (NSEARCH.scope !== 'all' ? 'on' : '') + '">제목</button><button type="button" data-scope="all" class="' + (NSEARCH.scope === 'all' ? 'on' : '') + '">제목+내용</button></div></div>';
    if (!NSEARCH.rows.length){
      h += pending ? '<div class="skeleton-list"><i></i><i></i><i></i></div>'
        : NSEARCH.error ? emptyState('bell', '검색에 실패했어요', '잠시 뒤 다시 시도해 주세요.')
        : emptyState('search', '맞는 공지가 없어요', '다른 낱말로 찾거나 ‘제목+내용’으로 넓혀 보세요.');
      return h;
    }
    h += '<div class="notice-list">' + NSEARCH.rows.map(noticeRowHTML).join('') + '</div>';
    if (NSEARCH.total != null && NSEARCH.rows.length < NSEARCH.total) h += '<button type="button" class="btn ghost block" id="nsMore">' + (NSEARCH.loading ? '불러오는 중…' : '더 보기') + '</button>';
    return h;
  }
  const items = noticeItems();
  const cats = ['전체', '관심'].concat(Array.from(new Set(items.map(n => n.cat).filter(Boolean))));
  if (cats.indexOf(state.noticeCat) < 0) state.noticeCat = '전체';
  const list = state.noticeCat === '전체' ? items : state.noticeCat === '관심' ? items.filter(keywordHit) : items.filter(n => n.cat === state.noticeCat);
  let h = '<div class="chips scroll">' + cats.map(c => '<button type="button" class="chip' + (c === state.noticeCat ? ' on' : '') + '" data-cat="' + esc(c) + '">' + esc(c) + '</button>').join('') + '</div>'
    + '<div class="list-meta"><span>' + noticeStatusHTML() + '</span><button type="button" class="icon-btn sm" id="nRefresh" aria-label="새로고침">' + icon('refresh', 'sm') + '</button></div>';
  if (!items.length) return h + noticeEmptyHTML();
  if (!list.length) return h + emptyState('bell', state.noticeCat === '관심' ? '관심 키워드 공지가 없어요' : '공지가 없어요', state.noticeCat === '관심' ? '‘알림 설정’에서 관심 키워드를 골라 보세요.' : '');
  return h + '<div class="notice-list">' + list.map(noticeRowHTML).join('') + '</div>';
}

function findNotice(no){
  return noticeItems().concat(NSEARCH.rows).find(n => n.no === no) || null;
}

function noticeDetailHTML(n){
  if (!n) return emptyState('bell', '공지를 골라 주세요', '왼쪽 목록에서 공지를 누르면 내용이 여기에 나와요.');
  const url = n.url || ('https://www.yc.ac.kr/www/yc-notice.do?mode=view&articleNo=' + n.no);
  return '<div class="notice-detail">'
    + '<div class="nd-head"><span class="cat">' + esc(n.cat || '공지') + '</span><h2>' + esc(n.title) + '</h2>'
    + '<p>' + esc(n.org || '') + (n.date ? ' · ' + esc(n.date.slice(0, 10)) : '') + ' ' + noticeDeadline(n) + '</p></div>'
    + '<div id="noticeBody">' + (n.summary && n.summary.length ? '<ul class="nd-sum">' + n.summary.map(s => '<li>' + esc(s) + '</li>').join('') + '</ul>'
      : n.live ? '<div class="skeleton-list"><i></i><i></i><i class="short"></i></div>' : '<p class="muted">자세한 내용은 학교 홈페이지 원문에서 확인해 주세요.</p>') + '</div>'
    + '<a class="btn primary block" href="' + esc(url) + '" target="_blank" rel="noopener">' + icon('external', 'sm') + esc(n.urlLabel || '학교 홈페이지 원문 보기') + '</a>'
    + '</div>';
}

function resolveUrl(u){ return !u ? '' : /^https?:\/\//.test(u) ? u : API + u; }

async function loadNoticeDetail(n){
  if (!n || !n.live) return;
  let d = null;
  try{
    const res = await fetch(API + '/api/notices/' + encodeURIComponent(n.no), { cache:'no-store' });
    const j = await res.json();
    d = j && j.notice;
  }catch(e){ d = null; }
  const box = $('#noticeBody');
  if (!box || state.noticeOpen !== n.no) return;
  if (!d){ box.innerHTML = '<p class="muted">본문을 불러오지 못했어요. 아래 원문에서 확인해 주세요.</p>'; return; }
  let h = '';
  if (d.summary && d.summary.length){
    h += '<div class="nd-key"><h4>' + icon('sparkle', 'sm') + '핵심 요약</h4>' + d.summary.map(s => '<div class="nd-kv"><span>' + esc(s.label || '요약') + '</span><p>' + esc(s.text) + '</p></div>').join('') + '</div>';
  }
  if (d.images && d.images.length){
    h += '<div class="nd-imgs">' + d.images.map(function(im, i){
      const src = resolveUrl(im.url);
      const fb = /^https?:\/\//.test(im.url || '') ? API + '/api/notices/image?url=' + encodeURIComponent(im.url) : '';
      return '<a href="' + esc(src) + '" target="_blank" rel="noopener"><img src="' + esc(src) + '" alt="' + esc(im.alt || '공지 이미지 ' + (i + 1)) + '" loading="lazy" data-fallback="' + esc(fb) + '"></a>';
    }).join('') + '</div>';
  }
  if (d.attachments && d.attachments.length){
    h += '<div class="nd-files"><h4>첨부파일 ' + d.attachments.length + '개</h4>' + d.attachments.map(f => '<a class="nd-file" href="' + esc(f.url || '#') + '" target="_blank" rel="noopener">'
      + '<span class="ext">' + esc((f.type || 'file').toUpperCase()) + '</span><span class="nm">' + esc(f.name || f.fileName || '첨부파일') + '</span>' + icon('download', 'sm') + '</a>').join('') + '</div>';
  }
  const body = (d.body || '').trim();
  if (body) h += '<details class="nd-raw"' + (h ? '' : ' open') + '><summary>본문 전체 보기</summary><div class="nd-body">' + esc(body) + '</div></details>';
  box.innerHTML = h || '<p class="muted">본문이 없어요. 원문에서 확인해 주세요.</p>';
  $$('img[data-fallback]', box).forEach(function(img){
    img.addEventListener('error', function(){
      const fb = img.getAttribute('data-fallback');
      if (fb && !img.dataset.retried){ img.dataset.retried = '1'; img.src = fb; } else img.parentNode.remove();
    });
  });
}

function openNotice(no){
  const n = findNotice(no);
  if (!n) return;
  state.noticeOpen = no;
  if (UI.desktop && state.view === 'notices'){
    $$('.notice-row').forEach(r => r.classList.toggle('on', r.getAttribute('data-notice') === no));
    const pane = $('#noticePane');
    pane.innerHTML = noticeDetailHTML(n);
    pane.scrollTop = 0;
  } else {
    openPanel('공지사항', noticeDetailHTML(n), { wide:true, onClose:function(){ state.noticeOpen = null; } });
  }
  loadNoticeDetail(n);
}

function paintNoticeList(){
  const box = $('#noticeList');
  if (!box) return;
  box.innerHTML = noticeListHTML();
  bindNoticeList(box);
}

function bindNoticeList(box){
  $$('[data-notice]', box).forEach(b => b.addEventListener('click', () => openNotice(b.getAttribute('data-notice'))));
  $$('[data-cat]', box).forEach(b => b.addEventListener('click', function(){ state.noticeCat = b.getAttribute('data-cat'); paintNoticeList(); }));
  $$('[data-scope]', box).forEach(b => b.addEventListener('click', function(){ NSEARCH.scope = b.getAttribute('data-scope'); searchNotices(true); }));
  const r = $('#nRefresh', box); if (r) r.addEventListener('click', () => loadNotices(true));
  const m = $('#nsMore', box); if (m) m.addEventListener('click', () => searchNotices(false));
}

function pushSupported(){ return 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window; }

function urlB64(b){
  const p = '='.repeat((4 - b.length % 4) % 4);
  const raw = atob((b + p).replace(/-/g, '+').replace(/_/g, '/'));
  return Uint8Array.from(raw, c => c.charCodeAt(0));
}

async function pushCheck(){
  PUSH.supported = pushSupported();
  if (!PUSH.supported) return;
  try{
    const reg = await navigator.serviceWorker.ready;
    PUSH.subscribed = !!(await reg.pushManager.getSubscription());
  }catch(e){}
}

async function pushToggle(){
  if (PUSH.busy) return;
  PUSH.busy = true; PUSH.msg = ''; paintAlertPanel();
  try{
    const reg = await navigator.serviceWorker.ready;
    if (PUSH.subscribed){
      const sub = await reg.pushManager.getSubscription();
      if (sub){
        try{ await fetch(API + '/api/unsubscribe', { method:'POST', headers:{ 'Content-Type':'application/json' }, body:JSON.stringify({ endpoint:sub.endpoint }) }); }catch(e){}
        await sub.unsubscribe();
      }
      PUSH.subscribed = false; PUSH.msg = '알림을 껐어요.';
    } else {
      const perm = await Notification.requestPermission();
      if (perm !== 'granted') throw new Error(perm === 'denied' ? '알림 권한이 차단돼 있어요. 기기 설정에서 허용해 주세요.' : '알림 권한이 허용되지 않았어요.');
      const pk = await (await fetch(API + '/api/vapid-public-key')).json();
      const sub = (await reg.pushManager.getSubscription()) || (await reg.pushManager.subscribe({ userVisibleOnly:true, applicationServerKey:urlB64(pk.publicKey) }));
      const d = await (await fetch(API + '/api/subscribe', { method:'POST', headers:{ 'Content-Type':'application/json' }, body:JSON.stringify({ subscription:sub.toJSON(), keywords:myKeywords() }) })).json();
      if (!d.ok) throw new Error(d.message || d.error || '알림 등록에 실패했어요.');
      PUSH.subscribed = true; PUSH.msg = '새 공지 알림을 켰어요.';
    }
  }catch(e){ PUSH.msg = String(e && e.message || e); }
  PUSH.busy = false; paintAlertPanel();
}

async function pushSyncKeywords(){
  if (!PUSH.subscribed) return;
  try{
    const reg = await navigator.serviceWorker.ready;
    const sub = await reg.pushManager.getSubscription();
    if (sub) await fetch(API + '/api/preferences', { method:'POST', headers:{ 'Content-Type':'application/json' }, body:JSON.stringify({ endpoint:sub.endpoint, keywords:myKeywords() }) });
  }catch(e){}
}

function alertPanelHTML(){
  const mine = myKeywords();
  return '<div class="form"><div class="field"><span>관심 키워드</span><div class="kw-grid">'
    + KEYWORDS.map(k => '<label class="kw-opt"><input type="checkbox" value="' + k + '"' + (mine.indexOf(k) >= 0 ? ' checked' : '') + '><span>' + k + '</span></label>').join('')
    + '</div><em>고른 키워드에 맞는 공지에 ‘관심’ 표시가 붙고, 알림을 켜면 새 공지를 받아요.</em></div>'
    + '<div class="push-box">' + icon('bell') + '<div><b>새 공지 알림</b><small>' + (!PUSH.supported ? '이 브라우저는 웹 알림을 지원하지 않아요. 아이폰은 홈 화면에 추가한 뒤 사용할 수 있어요.' : PUSH.subscribed ? '켜져 있어요' : '꺼져 있어요') + '</small></div>'
    + (PUSH.supported ? '<button type="button" class="btn ' + (PUSH.subscribed ? 'ghost' : 'primary') + ' sm" id="pushToggle">' + (PUSH.busy ? '처리 중…' : PUSH.subscribed ? '끄기' : '켜기') + '</button>' : '') + '</div>'
    + (PUSH.msg ? '<p class="muted small">' + esc(PUSH.msg) + '</p>' : '') + '</div>';
}

function paintAlertPanel(){
  const body = $('#alertPanel');
  if (!body) return;
  body.innerHTML = alertPanelHTML();
  $$('.kw-opt input', body).forEach(c => c.addEventListener('change', function(){
    store.set(KEYS.keywords, $$('.kw-opt input', body).filter(x => x.checked).map(x => x.value));
    pushSyncKeywords(); paintNoticeList();
  }));
  const t = $('#pushToggle', body); if (t) t.addEventListener('click', pushToggle);
}

function openAlertPanel(){
  openPanel('알림 설정', '<div id="alertPanel"></div>');
  paintAlertPanel();
  pushCheck().then(paintAlertPanel);
}

PAGES.notices = {
  render(main){
    const search = '<label class="search">' + icon('search') + '<input id="noticeSearch" type="search" placeholder="학교 공지 전체에서 검색" value="' + esc(state.noticeQuery) + '"></label>';
    const alertBtn = '<button type="button" class="btn soft sm" id="alertBtn">' + icon('bell', 'sm') + '알림 설정</button>';
    if (UI.desktop){
      const open = state.noticeOpen ? findNotice(state.noticeOpen) : null;
      main.innerHTML = pageHead('공지사항', '연암공과대학교 홈페이지 공지를 실시간으로 모아 보여 드려요.', alertBtn)
        + '<div class="notice-layout"><section class="card notice-side">' + search + '<div id="noticeList"></div></section>'
        + '<section class="card notice-pane" id="noticePane">' + noticeDetailHTML(open) + '</section></div>';
      if (open) loadNoticeDetail(open);
    } else {
      main.innerHTML = '<div class="page"><div class="search-row">' + search + '<button type="button" class="icon-btn" id="alertBtn" aria-label="알림 설정">' + icon('bell') + '</button></div><div id="noticeList"></div></div>';
    }
    paintNoticeList();
    $('#alertBtn').addEventListener('click', openAlertPanel);
    const s = $('#noticeSearch');
    s.addEventListener('input', function(){
      state.noticeQuery = s.value;
      clearTimeout(NSEARCH.timer);
      if (state.noticeQuery.trim().length < 2){ NSEARCH.seq++; NSEARCH.rows = []; NSEARCH.q = ''; paintNoticeList(); return; }
      paintNoticeList();
      NSEARCH.timer = setTimeout(() => searchNotices(true), 400);
    });
    if (!NOTICE.items && !NOTICE.loading && !NOTICE.error) loadNotices();
  }
};
