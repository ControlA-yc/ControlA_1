/* js/features/dorm.js — 기숙사·생활관 안내와 상남숙사 공지 */

/* ---------- v23 ④ 기숙사 · 생활관 ---------- */
const DORM_LOOK = { part:'', busy:false, data:null, err:'', msg:'', cached:false, at:0 };

function dormPartLabel(p){
  const m = { apply:'기숙사 신청', rollcall:'점호·외박 신청', points:'상벌점', meal:'1000원의 밥상' };
  return m[p] || p;
}

function dormLookHTML(){
  const c = ACAD.creds;
  let h = '<div class="sect-h" style="padding:4px 0 6px"><h2>학사행정 기숙사</h2><span class="sub">내 정보 조회</span></div>'
    + '<div class="v7-card" style="padding:12px 14px">'
    + '<div class="v7-note" style="padding:0 0 6px">학사행정(ncs.yc.ac.kr) 기숙사 메뉴 조회 · 학번·비밀번호는 이 기기에서만 씁니다.</div>';
  if (!c){
    h += '<div class="v7-empty">학사 연동을 하면 기숙사 신청 상태·점호·외박·상벌점·1000원의 밥상 이용내역을 볼 수 있어요.</div>'
      + '<div class="row" style="padding-top:10px"><button class="pill dark" type="button" id="dormGoAcad">학사 연동 열기</button></div>';
  } else {
    h += '<div class="row" style="flex-wrap:wrap;gap:6px">'
      + ['apply','rollcall','points','meal'].map(function(p){
          return '<button class="pill' + (DORM_LOOK.part === p ? ' dark' : '') + '" type="button" data-dormpart="' + p + '">' + esc(dormPartLabel(p)) + '</button>';
        }).join('')
      + '</div>';
    h += '<div id="dormLive" style="padding-top:8px">';
    if (DORM_LOOK.busy && !DORM_LOOK.data) h += '<div class="v7-empty">학사행정에서 불러오는 중…</div>';
    else if (DORM_LOOK.err && !DORM_LOOK.data) h += '<div class="v7-empty">' + esc(DORM_LOOK.err) + '</div>';
    else if (DORM_LOOK.data) h += dormLiveHTML() + (DORM_LOOK.busy ? '<div class="v7-note">새로 불러오는 중…</div>' : '');
    else h += '<div class="v7-empty">위 버튼을 눌러 조회해 보세요.</div>';
    h += '</div>';
  }
  h += '</div>';
  return h;
}

function dormLiveHTML(){
  const d = DORM_LOOK.data || {};
  const part = d.part || DORM_LOOK.part;
  let h = '';
  if (DORM_LOOK.cached && DORM_LOOK.at) h += '<div class="v30-stamp">기기에 저장된 마지막 결과 <span class="v30-cache">' + esc(acadCacheAgo(DORM_LOOK.at)) + '</span> · 버튼을 누르면 학사행정에서 새로 가져옵니다.</div>';
  /* 기간 아님 카드 안에 같은 문구를 다시 넣으므로, 그때는 위쪽 안내를 생략한다. */
  if (d.message && !(part === 'apply' && d.open === false)) h += '<div class="v7-note" style="padding:0 0 6px">' + esc(d.message) + '</div>';
  if (part === 'apply'){
    /* v41-4 — 기간 아님은 오류가 아니라 정상 안내. 서버가 open:false 로 내려 준다. */
    if (d.open === false){
      const n = DORM_NOTICES.find(function(x){ return x.id === 'd47'; }) || null;
      const period = n && n.summary && n.summary[0] ? String(n.summary[0]).replace(/^신청\s*/, '') : '';
      h += '<div data-dormclosed="1" style="padding:2px 0">'
        + '<div style="font-size:14px;font-weight:800;color:var(--v7ink);word-break:keep-all">신청 내역이 없어요</div>'
        + (period ? '<div class="sub" style="padding-top:5px;line-height:1.55;word-break:keep-all">27-1학기 ' + esc(period) + '</div>' : '')
        + '<div class="v7-note" style="padding-top:6px">' + esc(d.message || '지금은 기숙사 신청 기간이 아닙니다.') + '</div>'
        + '<div class="row" style="padding-top:10px;flex-wrap:wrap;gap:6px">'
        + (n ? '<a class="pill" href="' + esc(n.url) + '" target="_blank" rel="noopener">신청 공지 보기 ↗</a>' : '')
        + '<a class="pill dark" data-dormopenacad="1" href="' + esc((DORM_INFO.programs[0] || {}).url || 'https://ncs.yc.ac.kr/') + '" target="_blank" rel="noopener">학사행정에서 열기 ↗</a>'
        + '</div></div>';
    } else {
      h += '<div style="font-size:13px;font-weight:700">신청 상태: ' + esc(d.status || '확인하지 못했어요') + '</div>';
      const sub = [];
      if (d.termLabel) sub.push(d.termLabel);
      if (d.deadline) sub.push('마감 ' + d.deadline);
      if (d.appliedAt) sub.push('신청일 ' + d.appliedAt);
      if (sub.length) h += '<div class="sub" style="padding-top:4px">' + esc(sub.join(' · ')) + '</div>';
      if (Number(d.penalty) !== 0) h += '<div class="v7-note" style="padding-top:4px">상벌점 누적 ' + Number(d.penalty) + '점' + (Number(d.penalty) <= -10 ? ' · -10점 이하는 신청할 수 없습니다' : '') + '</div>';
    }
  } else if (part === 'rollcall'){
    const rows = d.items || [];
    const meta = [];
    if (d.termLabel) meta.push(d.termLabel);
    if (typeof d.stay === 'boolean') meta.push(d.stay ? '입사생' : '비사생');
    if (meta.length) h += '<div class="sub" style="padding-bottom:4px">' + esc(meta.join(' · ')) + '</div>';
    h += '<div style="font-size:12.5px;font-weight:700;padding-bottom:4px">이번 학기 신청 내역 ' + rows.length + '건</div>';
    if (!rows.length) h += '<div class="v7-empty">이번 학기 신청 내역이 없습니다.<br><span class="sub">' + esc(d.note || '현재 입사생만 신청할 수 있습니다.') + '</span></div>';
    rows.forEach(function(r){
      h += '<div data-dormrow="1" style="display:flex;gap:8px;padding:6px 0;border-top:1px solid var(--v7line);font-size:12.5px">'
        + '<span style="font-weight:700;min-width:52px">' + esc(r.date || '-') + '</span><span style="flex:1;min-width:0;word-break:keep-all">' + esc(r.kind || '') + (r.reason ? ' <span style="color:var(--v7sub);font-size:11px">' + esc(r.reason) + '</span>' : '') + '</span>'
        + '<span class="sub">' + esc(r.state || '') + '</span></div>';
    });
  } else if (part === 'points'){
    /* v29 — 점수(sco)·날짜(eventDt) 누락 수정 + 누적 요약 배너(Dmt0242e fShowSummary 와 같은 합계) */
    const rows = d.items || [];
    const s = d.summary || null;
    if (s){
      const total = Number(s.total) || 0;
      const plus = Number(s.plus) || 0;
      const minus = Number(s.minus) || 0;
      const sem = Number(s.sem) || 0;
      const limit = s.limit == null ? -10 : Number(s.limit);
      const warn = total <= limit;
      const sign = function(v){ return (v > 0 ? '+' : '') + v; };
      h += '<div data-dormsummary="1" class="v31-dormsum' + (warn ? ' warn' : '') + '">'
        + '<div style="display:flex;justify-content:space-between;align-items:flex-start;gap:10px">'
        + '<div><div class="sub">누적 상벌점</div><div class="big">' + sign(total) + '점</div></div>'
        + '<div style="text-align:right;font-size:12px;line-height:1.7">'
        + '<div class="sub">상점 <b style="color:var(--green-text)">' + sign(plus) + '점</b></div>'
        + '<div class="sub">벌점 <b style="color:var(--red-text)">' + sign(minus) + '점</b></div>'
        + '<div class="sub">이번 학기 <b style="color:var(--v7ink)">' + sign(sem) + '점</b>' + (s.semKey ? ' <span style="color:var(--v7sub)">' + esc(s.semKey) + '</span>' : '') + '</div>'
        + '</div></div>'
        + '<div class="v7-note" style="padding-top:6px;' + (warn ? 'color:var(--red-text);font-weight:700' : '') + '">'
        + (warn ? '누적 ' + limit + '점 이하입니다. 입사가 제한될 수 있으니 학생생활관(055-751-2032)에 문의하세요.'
                : '누적 ' + limit + '점 이하면 입사가 제한됩니다.') + '</div>'
        + '</div>';
    }
    h += '<div style="font-size:12.5px;font-weight:700;padding:10px 0 4px">상벌점 내역 ' + rows.length + '건</div>';
    if (!rows.length) h += '<div class="v7-empty">상벌점 내역이 없습니다.<br><span class="sub">' + esc(d.note || '비사생이면 내역이 없습니다.') + '</span></div>';
    rows.forEach(function(r){
      const neg = Number(r.sco) < 0 || /^-/.test(String(r.point || ''));
      h += '<div data-dormrow="1" style="display:flex;gap:8px;padding:7px 0;border-top:1px solid var(--v7line);font-size:12.5px;align-items:baseline">'
        + '<span style="font-weight:700;min-width:66px;color:var(--v7muted);font-variant-numeric:tabular-nums">' + esc(r.date || '-') + '</span>'
        + '<span style="flex:1;min-width:0;word-break:keep-all">' + esc(r.reason || '') + (r.category ? ' <span style="color:var(--v7sub);font-size:11px">' + esc(r.category) + '</span>' : '') + '</span>'
        + '<span style="flex:none;font-weight:800;color:' + (neg ? 'var(--red-text)' : 'var(--green-text)') + '">' + esc(r.point || '') + '</span></div>';
    });
  } else if (part === 'meal'){
    /* v41-4 — Dmt0280e 표는 메뉴·금액이 아니라 월별 이용 횟수(regMonth·mealCount·remark)다. */
    const t = d.summary || {};
    h += '<div style="display:flex;gap:14px;flex-wrap:wrap"><div><div class="sub">이용 횟수</div><div style="font-size:18px;font-weight:800">' + (t.count == null ? '-' : t.count) + '회</div></div>'
      + (Number(t.over) ? '<div><div class="sub">초과</div><div style="font-size:18px;font-weight:800;color:var(--red-text)">' + Number(t.over) + '회</div></div>' : '')
      + '<div><div class="sub">조회 연도</div><div style="font-size:18px;font-weight:800">' + esc(String(d.year || '')) + '</div></div></div>';
    const rows = d.items || [];
    if (!rows.length) h += '<div class="v7-empty" style="padding-top:6px">이용 내역이 없습니다.<br><span class="sub">' + esc(d.note || '비사생·미이용이면 내역이 없습니다.') + '</span></div>';
    rows.slice(0, 10).forEach(function(r){
      h += '<div data-dormrow="1" style="display:flex;gap:8px;padding:6px 0;border-top:1px solid var(--v7line);font-size:12.5px">'
        + '<span style="font-weight:700;min-width:64px">' + esc(r.month || r.date || '-') + '</span><span style="flex:1;min-width:0;word-break:keep-all">' + esc(r.place || '') + '</span>'
        + '<span class="sub">' + (Number(r.count) ? Number(r.count) + '회' : '') + (Number(r.over) ? ' · 초과 ' + Number(r.over) : '') + '</span></div>';
    });
  }
  return h;
}

function dormLook(part){
  const c = ACAD.creds;
  if (!c){ return; }
  DORM_LOOK.part = part; DORM_LOOK.err = '';
  /* v30 — 직전 결과가 기기에 있으면 먼저 보여 주고, 새 결과는 뒤에서 받아 바꾸다 */
  const hit = acadCacheGet('dorm:' + part);
  DORM_LOOK.data = hit && hit.v ? hit.v : null;
  DORM_LOOK.cached = !!(hit && hit.v);
  DORM_LOOK.at = hit ? hit.at : 0;
  DORM_LOOK.busy = true;
  renderDormLive();
  ycPost('/api/yc/dorm', { username: c.username, password: c.password, part: part })
    .then(function(d){
      DORM_LOOK.busy = false;
      if (!d || !d.ok){
        DORM_LOOK.err = acadErr(d) || '기숙사 정보를 불러오지 못했어요.';
        if (!DORM_LOOK.data) DORM_LOOK.data = null;
      } else {
        DORM_LOOK.data = d;
        DORM_LOOK.cached = false;
        DORM_LOOK.at = Date.now();
        acadCachePut('dorm:' + part, d);   /* v30 */
      }
      renderDormLive();
    })
    .catch(function(){ DORM_LOOK.busy = false; DORM_LOOK.err = '학사행정에 연결하지 못했어요. 잠시 후 다시 시도해 주세요.'; renderDormLive(); });
}

function renderDormLive(){
  const el = $('#sheetBody');
  if (!el) return;
  const box = el.querySelector('#dormLiveBox');
  if (!box) return;
  box.innerHTML = '<div class="card" style="padding-top:6px">' + dormLookHTML() + '</div>' + '<div id="dormLiveBox2" style="display:none"></div>';
  bindDorm();
}

function bindDorm(){
  const el = $('#sheetBody');
  if (!el) return;
  const ga = el.querySelector('#dormGoAcad');
  if (ga) ga.addEventListener('click', function(){ closeSheet(); go('academic'); });
  $$('#sheetBody [data-dormpart]').forEach(function(b){
    b.addEventListener('click', function(){ dormLook(b.dataset.dormpart); });
  });
  bindDormNotices();
}

/* ============================================================
   v41-14 — 기숙사 공지 최신성 (사용자 v41 요청 14번)
   · 앱을 열면 Worker(`/api/yc/dorm/notices`)가 상남숙사 게시판
     (nws/noticeList.do)을 직접 읽어 와 목록을 새로 받는다.
   · 성공: 목록 위 배지가 '마지막 확인 2026. 11. 29. 14:20'(초록 점 · '실시간')
   · 실패: 앱에 담아 둔 DORM_NOTICES + '마지막 확인 2026. 11. 29.'(회색 점) 로 되돌아가고
     새 글·변경사항은 원문 사이트에서 보라는 안내와 [상남숙사 사이트 ↗] 단추를 맨 위에 둔다.
   ============================================================ */
const DORM_LIVE_KEY = 'yc.dorm.live.v1';

const DORM_LIVE = { busy:false, items:null, at:'', via:'', err:'', total:0 };

function dormDateLabel(ymd){
  const m = String(ymd || '').match(/^(\d{4})-(\d{2})-(\d{2})/);
  return m ? (m[1] + '. ' + Number(m[2]) + '. ' + Number(m[3]) + '.') : String(ymd || '');
}

function dormStampLabel(iso){
  const d = new Date(iso);
  if (!d || isNaN(d.getTime())) return '';
  return d.getFullYear() + '. ' + (d.getMonth() + 1) + '. ' + d.getDate() + '. ' + pad(d.getHours()) + ':' + pad(d.getMinutes());
}

function dormNewFloor(){ const t = new Date(); t.setHours(0, 0, 0, 0); return t.getTime() - 6 * 86400000; }

function dormIsNew(ymd){ const t = Date.parse(String(ymd || '') + 'T00:00:00'); return isFinite(t) && t >= dormNewFloor(); }

function dormPostIdOf(n){
  if (n && n.postId) return Number(n.postId) || 0;
  const m = String((n && n.url) || '').match(/postId=(\d+)/);
  return m ? Number(m[1]) : 0;
}

/* 응답이 정말 기숙사 공지인지 확인한다 — 다른 API(공지 목록 등)가 같은 모양(ok·notices)으로 와도
   기숙사 공지로 착각하지 않도록, 모든 행에 postId(상남숙사 게시판 번호)가 있어야 한다. */
function dormLivePayloadOk(d){
  if (!d || d.ok !== true || !Array.isArray(d.notices) || !d.notices.length) return false;
  return d.notices.every(function(n){ return n && Number(n.postId) > 0; });
}

function dormLiveLoad(){
  try {
    const v = JSON.parse(localStorage.getItem(DORM_LIVE_KEY) || 'null');
    if (!v || !v.at || !Array.isArray(v.items) || !v.items.length) return null;
    if (!v.items.every(function(n){ return n && Number(n.postId) > 0; })) return null;
    if (!isFinite(Date.parse(v.at)) || Date.now() - Date.parse(v.at) > 60 * 86400000) return null;
    return v;
  } catch (e) { return null; }
}

function dormLiveSave(){
  try {
    if (DORM_LIVE.items && DORM_LIVE.items.length) {
      localStorage.setItem(DORM_LIVE_KEY, JSON.stringify({ at: DORM_LIVE.at, via: DORM_LIVE.via, total: DORM_LIVE.total, items: DORM_LIVE.items }));
    }
  } catch (e) {}
}

/* 목록 한 줄의 자료 — 실시간 목록이 있으면 그것을, 없으면 앱에 담아 둔 목록을 쓴다.
   앱에 담아 둔 공지의 정리(summary)는 사람이 확인한 값이라 실시간 목록에서도 그대로 살린다. */
function dormNoticeRows(){
  const live = (DORM_LIVE.items && DORM_LIVE.items.length) ? DORM_LIVE.items : null;
  if (!live){
    return DORM_NOTICES.map(function(n){
      return { id:n.id, postId:dormPostIdOf(n), title:n.title, date:n.date, org:n.org, summary:n.summary || null,
               isNew:!!n.isNew, url:n.url, urlAlt:'', live:false };
    });
  }
  const out = live.map(function(n){
    const pid = dormPostIdOf(n);
    const cur = DORM_NOTICES.find(function(x){ return dormPostIdOf(x) === pid; }) || null;
    return {
      id: n.id || ('d' + pid), postId: pid,
      title: n.title || (cur ? cur.title : ''),
      date: n.date || (cur ? cur.date : ''),
      org: (cur && cur.org) || '학생생활관',
      summary: (cur && cur.summary) || n.preview || null,
      isNew: dormIsNew(n.date), url: n.url || (cur && cur.url) || DORM_INFO.url,
      urlAlt: n.urlAlt || '', live: true
    };
  });
  DORM_NOTICES.forEach(function(x){
    const pid = dormPostIdOf(x);
    if (!out.some(function(n){ return n.postId === pid; })) out.push({ id:x.id, postId:pid, title:x.title, date:x.date, org:x.org, summary:x.summary || null, isNew:!!x.isNew, url:x.url, urlAlt:'', live:false });
  });
  return out;
}

function dormNoticeRowHTML(n){
  return '<div data-dormnotice="' + esc(n.id) + '" style="padding:9px 0;border-top:1px solid var(--v7line);cursor:pointer">'
    + '<div style="font-size:13px;font-weight:700;word-break:keep-all">' + (n.isNew ? '<span class="newbadge">NEW</span>' : '') + esc(n.title) + '</div>'
    + '<div class="sub">' + esc(fmtDate(n.date)) + ' · ' + esc(n.org) + '</div>'
    + (n.summary ? '<div class="sub" style="padding-top:2px;line-height:1.5">' + esc(n.summary[0]) + '</div>' : '')
    + '</div>';
}

/* 방금 받았으면 '실시간', 기기에 저장해 둔 예전 목록을 그대로 보여 줄 때는 '저장된 실시간'(그 시각 그대로). */
function dormLiveFresh(){
  const t = Date.parse(DORM_LIVE.at);
  return isFinite(t) && Date.now() - t < 3 * 3600000;
}

function dormNoticeBoxHTML(){
  const live = (DORM_LIVE.items && DORM_LIVE.items.length) ? true : false;
  const fresh = live && dormLiveFresh();
  const rows = dormNoticeRows();
  const stamp = live ? dormStampLabel(DORM_LIVE.at) : dormDateLabel(DORM_INFO.checkedAt);
  const note = !live && DORM_LIVE.err
    ? '지금은 상남숙사에서 새 공지를 받지 못해 ' + dormDateLabel(DORM_INFO.checkedAt) + ' 확인분까지 보여 드려요.'
    : '';
  let h = '<div class="dormf" data-dormfresh="1">'
    + '<div class="dormf-top">'
    + '<span class="dormf-badge"><i class="dormf-dot' + (live ? ' on' : '') + '"></i>마지막 확인 ' + esc(stamp) + '</span>'
    + '<span class="dormf-src' + (fresh ? '' : ' off') + '">' + (live ? (fresh ? '실시간' : '저장된 실시간') : '앱에 담은 목록') + '</span>'
    + '</div>'
    + '<div class="dormf-msg">새 글·변경사항은 원문 사이트에서 확인하세요</div>'
    + (DORM_LIVE.busy ? '<div class="dormf-note">상남숙사에서 새 공지를 확인하는 중…</div>' : '')
    + (note ? '<div class="dormf-note">' + esc(note) + '</div>' : '')
    + '<div class="dormf-btns"><a class="pill dark" href="' + esc(DORM_INFO.url) + '" target="_blank" rel="noopener">상남숙사 사이트 ↗</a>'
    + '<a class="pill" href="' + esc(DORM_INFO.haeksa) + '" target="_blank" rel="noopener">기숙사 안내(학교) ↗</a></div>'
    + '</div>';
  const latest = rows.slice(0, 3);
  const rest = rows.slice(3);
  h += '<div class="sect-h" style="padding:0 0 6px"><h2>기숙사 공지</h2><span class="sub">상남숙사 · ' + rows.length + '건</span></div>'
    + '<div class="card">'
    + latest.map(dormNoticeRowHTML).join('')
    + (rest.length
        ? '<details><summary style="cursor:pointer;font-size:12px;font-weight:700;color:var(--v7sub);padding:9px 0 2px;border-top:1px solid var(--v7line)">지난 공지 ' + rest.length + '건 더 보기</summary>'
          + rest.map(dormNoticeRowHTML).join('') + '</details>'
        : '')
    + '</div>';
  return h;
}

function dormRenderNoticeBox(){
  const box = document.getElementById('dormNoticeBox');
  if (!box) return;
  box.innerHTML = dormNoticeBoxHTML();
  bindDormNotices();
}

function bindDormNotices(){
  $$('#dormNoticeBox [data-dormnotice]').forEach(function(el){
    el.addEventListener('click', function(){ dormNoticeOpen(el.dataset.dormnotice); });
  });
}

function dormNoticeOpen(id){
  const n = dormNoticeRows().find(function(x){ return x.id === id; });
  if (!n) return;
  const liveAt = n.live ? dormStampLabel(DORM_LIVE.at) : dormDateLabel(DORM_INFO.checkedAt);
  let b = '<div style="font-size:15px;font-weight:800;color:var(--head)">' + esc(n.title) + '</div>'
    + '<div class="sub" style="padding:4px 0 10px">' + esc(fmtDate(n.date)) + ' · ' + esc(n.org) + '</div>'
    + (n.summary ? '<ul style="margin:0;padding-left:18px;font-size:13px;line-height:1.7;color:var(--v7ink)">' + n.summary.map(function(x){ return '<li>' + esc(x) + '</li>'; }).join('') + '</ul>' : '<div class="v7-note">본문은 상남숙사 사이트에서 확인하세요.</div>')
    + '<div class="row" style="padding-top:12px;flex-wrap:wrap;gap:6px"><a class="btn sm" href="' + esc(n.url) + '" target="_blank" rel="noopener">공지 원문 열기</a>'
    + (n.urlAlt && n.urlAlt !== n.url ? '<a class="pill" href="' + esc(n.urlAlt) + '" target="_blank" rel="noopener">443 주소로 열기</a>' : '')
    + '</div>'
    + '<div class="v7-note" style="padding-top:10px">' + (n.live ? 'Worker 가 상남숙사 게시판에서 읽은 목록입니다 · 마지막 확인 ' + esc(liveAt) : '앱에 담아 둔 목록입니다 · 마지막 확인 ' + esc(liveAt)) + '. 새 글·변경사항은 원문 사이트에서 확인해 주세요.</div>';
  openSheet('기숙사 공지', b);
}

async function dormLiveRefresh(){
  if (DORM_LIVE.busy) return;
  DORM_LIVE.busy = true;
  DORM_LIVE.err = '';
  dormRenderNoticeBox();
  try {
    const ctrl = (typeof AbortController !== 'undefined') ? new AbortController() : null;
    const timer = ctrl ? setTimeout(function(){ try{ ctrl.abort(); }catch (e) {} }, 9000) : null;
    let d = null;
    try {
      const res = await fetch(HONEY_API + '/api/yc/dorm/notices', ctrl ? { signal: ctrl.signal } : {});
      d = await res.json();
    } finally { if (timer) clearTimeout(timer); }
    DORM_LIVE.busy = false;
    if (dormLivePayloadOk(d)){
      DORM_LIVE.items = d.notices;
      DORM_LIVE.at = d.fetchedAt || new Date().toISOString();
      DORM_LIVE.via = d.via || '';
      DORM_LIVE.total = Number(d.totalCount) || d.notices.length;
      DORM_LIVE.err = '';
      dormLiveSave();
    } else {
      DORM_LIVE.err = (d && d.message) || '상남숙사에서 공지를 받지 못했어요.';
    }
  } catch (e) {
    DORM_LIVE.busy = false;
    DORM_LIVE.err = '상남숙사에서 공지를 받지 못했어요.';
  }
  dormRenderNoticeBox();
}

function openDormSheet(){
  DORM_LOOK.part = ''; DORM_LOOK.busy = false; DORM_LOOK.data = null; DORM_LOOK.err = ''; DORM_LOOK.cached = false; DORM_LOOK.at = 0;
  /* v30 — 직전에 본 상벌점 결과가 기기에 있으면 시트를 열자마자 보여 준다(사용자 제보: 항목만 보이고 느림) */
  const cachedPts = ACAD.creds ? acadCacheGet('dorm:points') : null;
  if (cachedPts && cachedPts.v){
    DORM_LOOK.part = 'points'; DORM_LOOK.data = cachedPts.v; DORM_LOOK.cached = true; DORM_LOOK.at = cachedPts.at;
  }
  const info = DORM_INFO;
  /* v24 — 사용자 "상남숙사 구성은 굳이 필요없을 것 같아서 삭제" + "기숙사 공지는 기숙사 코너에 따로".
     관별 호실/인원 박스를 빼고, 기숙사 코너 안에 ①기숙사 공지 ②학사행정 기숙사 ③생활수칙·연락처 요약 순으로 둔다.
     공지 탭에서는 기숙사 공지를 빼서 일반 대학 공지와 섞이지 않게 했다(noticeList 참고).
     v41-14 — 기기에 저장해 둔 마지막 실시간 목록이 있으면 먼저 보여 주고(목록 위 배지가 그 시각),
     새로 읽어 오는 동안에도 목록이 비지 않는다. */
  if (!DORM_LIVE.items){
    const kept = dormLiveLoad();
    if (kept){ DORM_LIVE.items = kept.items; DORM_LIVE.at = kept.at; DORM_LIVE.via = kept.via || ''; DORM_LIVE.total = Number(kept.total) || kept.items.length; }
  }
  let h = '<div class="v7-note" style="padding:0 0 8px">상남숙사 · 학생생활관 · 학사행정 기숙사 (확인 ' + esc(info.checkedAt) + ')</div>';
  /* ① 기숙사 공지 — 최신성 배지·원문 안내(dormNoticeBoxHTML) + 목록 */
  h += '<div id="dormNoticeBox">' + dormNoticeBoxHTML() + '</div>';
  /* ② 학사행정 기숙사 — 제목은 dormLookHTML 안에 있으므로 한 번만 */
  h += '<div id="dormLiveBox" style="padding-top:6px"><div class="card" style="padding-top:6px">' + dormLookHTML() + '</div></div>';
  /* ③ 생활 안내 요약 — v36: 한 줄에 여러 항목을 붙여 두지 않고 글머리 목록으로 나눈다 */
  const li = function(arr, cls){
    return '<ul class="v36-ul' + (cls ? ' ' + cls : '') + '">' + arr.map(function(t){ return '<li>' + esc(t) + '</li>'; }).join('') + '</ul>';
  };
  h += '<div class="sect-h" style="padding:14px 0 6px"><h2>생활 안내</h2><span class="sub">수칙 · 식사 · 연락처</span></div>'
    + '<div class="card" style="padding:2px 14px">'
    + '<dl class="dl" style="padding:6px 0">'
    + '<dt>생활수칙</dt><dd>' + li(info.rules) + '</dd>'
    + '<dt>식사</dt><dd>' + li(info.meals, 'tight') + '</dd>'
    + '<dt>문의</dt><dd><a href="tel:0557512032">' + esc(info.tel) + '</a> (학생생활관 사무실)</dd>'
    + '<dt>선발</dt><dd>' + li(info.select) + '</dd>'
    + '<dt>방학 이용</dt><dd>' + li(info.vacation) + '</dd>'
    + '</dl></div>'
    + '<div class="v7-note" style="padding-top:8px">기숙사 신청·외박·상벌점은 학사행정시스템 메뉴로 연결됩니다. 신청 기간이 아니면 앱에서도 신청 화면이 열리지 않아요.</div>'
    + '<div class="v7-note">출처: ' + esc(info.source) + ' · 학교 기숙사 안내 · 확인 ' + esc(info.checkedAt) + '</div>';
  openSheet('기숙사 · 생활관', h);
  bindDorm();
  /* v41-14 — 시트를 연 뒤 상남숙사 게시판에서 새 목록을 읽어 온다(들어오면 배지가 '실시간'으로 바뀐다). */
  dormLiveRefresh();
}
