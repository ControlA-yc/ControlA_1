/* js/features/home/render.js — 홈 화면(브리핑·퀵메뉴·주요 공지) */

/* ---------------- 홈 ---------------- */
function briefItems(){
  const list = allBlocks();
  const nc = nextClass(list);
  const items = [];
  if (nc){
    items.push({
      t: nc.name + ' · ' + (nc.isToday ? '오늘' : dayName(nc.day) + '요일') + ' ' + periodLabel(nc),
      s: timeRange(nc) + ' · ' + roomText(nc.room) + (nc.prof ? ' · ' + nc.prof : ''),
      go: 'timetable'
    });
  } else {
    items.push({ t:'이번 주 남은 수업이 없습니다', s:'내 시간표에서 수업을 추가할 수 있습니다', go:'timetable' });
  }
  const pend = (ACAD.lms && ACAD.lms.pending) ? ACAD.lms.pending : [];
  if (pend.length){
    const p = pend[0];
    const dd = p.due ? daysUntil(String(p.due).slice(0, 10)) : null;
    items.push({
      t: '미제출 과제 · ' + (p.title || '과제'),
      s: (p.course || '') + (p.dueText ? ' · ' + p.dueText + ' 마감' : '') + (typeof dd === 'number' && dd >= 0 ? ' (D-' + dd + ')' : ''),
      go: 'academic'
    });
  }
  const urg = [];
  noticeList().forEach(n => { if (noticeIsApply(n)){ const d = daysUntil(n.end); if (d >= 0) urg.push({ t:n.title, end:n.end, d:d, org:n.org, kind:'공지', no:n.no }); } });
  PROGRAMS.forEach(p => { const d = daysUntil(p.applyEnd); if (d >= 0) urg.push({ t:p.title, end:p.applyEnd, d:d, org:p.org, kind:'비교과', prog:p }); });
  urg.sort((a, b) => a.d - b.d);
  if (urg.length) items.push({ t: urg[0].t, s: urg[0].kind + ' · ' + urg[0].org + ' · ' + fmtDate(urg[0].end) + ' 마감 (D-' + urg[0].d + ')', go: urg[0].kind === '공지' ? 'notice' : 'program' });
  const nt = noticeList()[0];
  if (nt) items.push({ t: nt.title, s: '공지 · ' + nt.org + ' · ' + fmtDate(nt.date), go:'notice', no:nt.no });
  return items.slice(0, 3);
}

function bindHome(root){
  root.querySelectorAll('[data-go]').forEach((b) => b.addEventListener('click', () => go(b.dataset.go)));
  root.querySelectorAll('[data-act]').forEach((b) => b.addEventListener('click', () => runAct(b.dataset.act)));
  const mt = root.querySelector('#menuToggle');
  if (mt) mt.addEventListener('click', () => { state.menuOpen = !state.menuOpen; renderHome(); });
  const bm = root.querySelector('#briefMore');
  if (bm) bm.addEventListener('click', openBriefSheet);
  const hcal = root.querySelector('#homeCalMore');
  if (hcal) hcal.addEventListener('click', function(){ if (typeof v7Calendar === 'function') v7Calendar(); });
  root.querySelectorAll('[data-urg]').forEach((row) => row.addEventListener('click', () => {
    let u; try{ u = JSON.parse(row.dataset.urg); }catch(e){ return; }
    if (u.kind === 'lms'){ go('academic'); return; }
    if (u.kind === '공지'){
      const n = noticeList().find(x => x.no === u.no);
      if (n) openNoticeSheet(n); else go('notice');
    } else {
      const p = PROGRAMS.find(x => x.title === u.title);
      if (p) openProgramSheet(p); else go('program');
    }
  }));
}

function runAct(act){
  if (act === 'meal'){ go('meal'); return; }
  if (act === 'attend'){ openAttendSheet(); return; }
  if (act === 'track'){ go('track'); return; }
  if (act === 'edit'){ state.ttEdit = true; go('timetable'); return; }
  go(act);
}

function openBriefSheet(){
  const list = allBlocks();
  const nc = nextClass(list);
  const body = ''
    + '<div class="dl" style="margin-bottom:14px">'
    + '<dt>오늘</dt><dd>' + (function(){ const d = new Date(); return d.getFullYear() + '.' + (d.getMonth() + 1) + '.' + d.getDate() + ' ' + dayName(d.getDay()) + '요일'; })() + '</dd>'
    + '<dt>학과·반</dt><dd>' + esc(deptName(state.dept)) + ' ' + esc(state.cls) + '</dd>'
    + '<dt>다음 수업</dt><dd>' + (nc ? esc(ttSpaced(nc.name)) + ' · ' + (nc.isToday ? '오늘 ' : dayName(nc.day) + '요일 ') + periodLabel(nc) + ' ' + timeRange(nc) + '<br>' + esc(roomText(nc.room)) : '이번 주 남은 수업 없음') + '</dd>'
    + '</div>';
  const rows = groupCourses(list).map(function(c){
    const b = c.blocks.slice().sort((x, y) => x.day - y.day || x.start - y.start)[0];
    return '<div class="row"><div><div style="font-size:13px;font-weight:600">' + esc(ttSpaced(c.name)) + '</div>'
      + '<div class="sub">' + c.blocks.map(function(x){ return dayName(x.day) + ' ' + periodLabel(x); }).join(' · ') + ' · ' + esc(shortRoom(c.room)) + (c.prof ? ' · ' + esc(c.prof) : '') + '</div></div></div>';
  }).join('');
  openSheet('오늘의 브리핑', body + '<div class="card" style="margin-top:4px">' + rows + '</div>'
    + '<div class="note" style="padding:10px 0 0">내 시간표는 [홈 → 내 시간표 편집]에서 수업을 드랍·추가할 수 있습니다.</div>');
}

/* ---------- 홈 ---------- */
/* v30 — 홈 퀵메뉴 6칸(내정보 · 학생증 · 버스 · 학식 · 기숙사 · 자격증). 에브리타임 2안. */
/* v39 — 6번째 칸을 자격증 → 도서관으로 (사용자 #30320 A안). 자격증·큐넷은 더보기 [학사 정보·안내]에 그대로. */
const V30_QUICK = [
  ['__info', '내정보', '<circle cx="12" cy="8.4" r="3.4"/><path d="M4.8 20c0-3.4 3.2-5.6 7.2-5.6s7.2 2.2 7.2 5.6"/>', 'q1'],
  ['__idcard', '학생증', '<rect x="3" y="5" width="18" height="14" rx="2.5"/><path d="M6.4 9.6h4.2M6.4 13h3"/><path d="M14.8 9v6M17 9v6M19.2 9v6"/>', 'q2'],
  ['__bus', '버스', '<rect x="5" y="4" width="14" height="12.6" rx="3"/><path d="M5 11h14M8.4 20v-3.4M15.6 20v-3.4"/><circle cx="8.7" cy="14.1" r=".9"/><circle cx="15.3" cy="14.1" r=".9"/>', 'q3'],
  ['meal', '학식', '<path d="M4 10.4h16v1.9a5.7 5.7 0 0 1-5.7 5.7H9.7A5.7 5.7 0 0 1 4 12.3z"/><path d="M9 7.4V4M13 7.4V4M17 7.4V4"/>', 'q4'],
  ['__dorm', '기숙사', '<path d="M4 20V9.2L12 4l8 5.2V20"/><path d="M9.4 20v-5.6h5.2V20"/>', 'q5'],
  ['__library', '도서관', '<path d="M4 5.5h6.2A2.8 2.8 0 0 1 13 8.3V19a2.2 2.2 0 0 0-2.2-2.2H4z"/><path d="M20 5.5h-6.2A2.8 2.8 0 0 0 11 8.3V19a2.2 2.2 0 0 1 2.2-2.2H20z"/>', 'q6']
];

/* v40 — 홈 '주요 공지'는 학생에게 중요한 공지 위주로 4건(사용자 #30640).
   학교 공지에는 조교·교직원 채용 공고가 섞여 올라와 학사·장학·비교과·특강·모집 공지를 가린다.
   교직원 채용성 공고는 뒤로 미룰 뿐 지우지 않는다 — 공지 탭 전체 목록에는 기존대로 모두 있다. */
const V40_STAFF_NOTICE = /조교\s*(채용|모집)|단기\s*계약직|행정\s*인턴|직원\s*채용|직원\s*모집|교직원\s*(채용|모집)|계약직\s*(채용|모집|직원)/;

function v40HomeNotices(max){
  const all = noticeList().filter(function(n){ return n && n.title; });
  return all.map(function(n, i){ return { n: n, i: i, stuck: V40_STAFF_NOTICE.test(String(n.title)) ? 1 : 0 }; })
    .sort(function(a, b){ return a.stuck - b.stuck || a.i - b.i; })
    .slice(0, max || 4)
    .map(function(x){ return x.n; });
}

function renderHome(){
  v7MealLoadCached();
  const now = new Date();
  const wd = now.getDay();
  const nn = v7NowNext();
  const today = nn.today || [];
  const todayAll = v7TodayAll();
  const persToday_ = todayAll.filter(b => b.pers);
  const todo = today.filter(b => v7ClassState(b) !== 'past').length;
  const pend = (ACAD.lms && ACAD.lms.pending) ? ACAD.lms.pending.slice() : [];
  pend.sort((a, b) => String(a.due || '').localeCompare(String(b.due || '')));

  let html = '';

  /* v30 — 인사·날씨 한 줄 · 6개 둥근 아이콘 퀵메뉴 */
  html += '<div class="v30-top"><div class="v30-hello" id="homeGreet">' + esc(v7Greeting(nn, todo)) + '</div>'
    + '<div id="homeWx" data-compact="1">' + v23WxHTML(true) + '</div></div>';
  html += '<div class="v30-qstrip">' + V30_QUICK.map(function(q){
    return '<button type="button" class="v30-qtile ' + q[3] + '" data-quick="' + q[0] + '">'
      + '<span class="v30-qico"><svg viewBox="0 0 24 24" aria-hidden="true">' + q[2] + '</svg></span>'
      + '<span class="lb">' + q[1] + '</span></button>';
  }).join('') + '</div>';

  /* 내 캠퍼스 요약 — 2단 위젯 + 주간 미니 시간표 */
  html += '<div class="v30-h"><h2>내 캠퍼스 요약</h2><span class="r">' + (now.getMonth() + 1) + '월 ' + now.getDate() + '일 (' + dayName(wd) + ')</span></div>';
  html += '<div class="v30-sum">' + v30ClassWidget(nn) + v30TodoWidget(pend) + '</div>';
  /* v39 — 수업·과제 카드 바로 아래 학교 주요 일정(다가오는 3건) */
  html += v39CalHTML();
  html += v30MiniTT();
  /* 어느 시간표인지 — 학과·반(고르기 전에는 예시) */
  html += '<div class="v30-stamp" style="padding:6px 16px 0">' + esc(clsLabel()) + ' 시간표'
    + (v28ClassChosen() ? '' : ' · 예시') + '</div>';

  /* v41-9 — 학번이 연결돼 있으면 성적·장학금으로 바로 가는 한 줄 */
  html += v419HomeCard();

  /* 오늘 수업이 있으면 출석 체크로 바로(미니 시간표 아래 한 줄) */
  if (nn.mode === 'now' || nn.mode === 'next'){
    html += '<div class="v30-cta" style="padding:9px 16px 0">'
      + '<button class="pill amber" type="button" id="nowAttend">출석 체크 · ' + esc(ttSpaced(nn.b.name)) + '</button>'
      + '<button class="pill" type="button" data-go="timetable">주간 시간표</button></div>';
  }

  /* 첫 방문 — 예시 시간표 안내(건너뛰면 안내 상자는 숨기고 위젯 한 줄에만 남긴다) */
  if (!v28ClassChosen() && !v28ClassSkipped()){
    html += '<div class="v30-ex"><div class="n">지금 보이는 시간표는 예시(' + esc(clsLabel()) + ')예요. 내 학과·반을 고르면 홈·시간표·호실 안내가 함께 바뀝니다.</div>'
      + '<button class="pill dark" type="button" id="nowClsPick">내 학과·반 선택</button>'
      + (v28ClassSkipped() ? '' : '<button class="pill" type="button" id="skipCls">학식·공지만 볼게요</button>')
      + '</div>';
  }

  /* 시험 D-day(직접 입력) — 실제 시험이 있으면 요약 바로 아래, 없으면 학식 아래로(첫 화면은 에브리타임처럼 요약 중심) */
  const examCardHtml = v17ExamHomeHTML();
  const examHasData = v17ExamUpcoming().length > 0;
  if (examHasData && examCardHtml) html += examCardHtml;

  /* 주요 공지 — v40: 학생에게 중요한 공지 위주로 4건(교직원·조교 채용 공고는 뒤로) */
  const ns = v40HomeNotices(4);
  html += '<div class="v30-sep"></div>';
  html += '<div class="v30-h"><h2>주요 공지</h2><button class="r" type="button" data-go="notice">전체보기 ›</button></div>';
  html += '<div class="v30-list">';
  if (!ns.length) html += '<div class="v30-empty">공지를 불러오는 중입니다.</div>';
  ns.forEach(function(n){
    const k = noticeKind(n);
    const dd = noticeDdayText(n);
    const right = k === 'apply' ? fmtDate(n.end) + ' 마감'
      : k === 'operation' ? fmtDate(n.end) + ' 종료'
      : k === 'unknown' ? '원문 확인'
      : fmtDate(n.date || '');
    const chip = (k === 'apply' && dd)
      ? '<span class="ddx' + (typeof n.dday === 'number' && n.dday > 7 ? ' op' : '') + '">' + esc(dd) + '</span>'
      : (k === 'operation' ? '<span class="ddx op">운영</span>' : (k === 'unknown' ? '<span class="ddx op">원문 확인</span>' : ''));
    html += '<button type="button" class="v30-row" data-notice="' + esc(String(n.no || n.articleNo || '')) + '">'
      + chip + '<span class="t">' + esc(n.title) + '</span>'
      + '<span class="dt">' + esc(k === 'unknown' ? '' : right) + '</span></button>';
  });
  html += '</div>';

  /* 오늘 학식 */
  html += '<div class="v30-sep"></div>';
  html += '<div class="v30-h"><h2>오늘 학식</h2><button class="r" type="button" data-go="meal">주간 식단 ›</button></div>';
  html += v30MealRows();

  /* 시험이 아직 없을 때의 입력 안내 카드(아래로 미룬다) */
  if (!examHasData && examCardHtml) html += examCardHtml;

  /* v40 — 과제는 위 '내 캠퍼스 요약' 오른쪽 카드 하나로 정리(사용자 #30640 중복 제거). 아래 '과제' 섹션은 두지 않는다. */

  /* 오늘 개인 일정(있을 때만 — 수업은 위 미니 시간표·수업 카드에 이미 있다) */
  if (persToday_.length){
    html += '<div class="v30-sep"></div>';
    html += '<div class="v30-h"><h2>오늘 개인 일정</h2><button class="r" type="button" data-go="timetable">시간표 ›</button></div>';
    html += '<div class="v30-list">';
    persToday_.slice().sort((a, b) => a.start - b.start).forEach(function(b){
      html += '<button type="button" class="v30-row" data-pers="' + esc(b.uid) + '">'
        + '<span class="dt" style="min-width:38px">' + esc(PERIODS[b.start - 1][1].slice(0, 5)) + '</span>'
        + '<span class="t">' + esc(ttSpaced(b.name)) + '</span>'
        + '<span class="dt">' + esc(b.kind || '개인') + '</span></button>';
    });
    html += '</div>';
  }

  /* 학사 연동 안내(연동 전에만 · 시험 안내 카드가 뜬 날은 하루 1개 규칙으로 숨김) */
  if (!ACAD.creds && !examCardHtml){
    html += '<div class="v30-list" style="padding-top:4px"><div class="v30-row" style="cursor:default;border-top:0">'
      + '<span class="t" style="white-space:normal">학번을 한 번 연결하면 과제·마일리지·비교과를 앱에서 바로 봅니다. '
      + '<button type="button" id="homeAcadMore" style="background:none;border:0;padding:0 2px;font:inherit;font-weight:800;color:var(--head);text-decoration:underline;cursor:pointer">자세히</button></span>'
      + '<button class="pill dark" type="button" data-go="academic" style="flex:none">연결</button></div>'
      + '<div id="homeAcadPrivacy" class="v7-note" style="display:none;padding:0 0 8px">' + ACAD_PRIVACY + '</div></div>';
  }

  /* 허니봇에게 물어보기(AI) */
  html += '<div class="v7-sec"><div class="v7-card" style="padding:13px 15px">'
    + '<div style="display:flex;align-items:center;gap:9px">'
    + '<div style="flex:1;min-width:0"><div style="font-size:13.5px;font-weight:700">허니봇에게 물어보기</div>'
    + '<div class="v7-note" style="padding-top:2px">학교 공식 공지·안내에 있는 내용만 답합니다.</div></div>'
    + '<button class="pill dark" type="button" id="homeAsk">질문하기</button></div>'
    + '<div class="kwchips" style="padding:10px 0 0;flex-wrap:wrap">'
    + ASK_CHIPS.map(function(c){ return '<button type="button" class="kw" data-askq="' + esc(c) + '">' + esc(c) + '</button>'; }).join('')
    + '</div></div></div>';

  /* 연락처 — 한 줄로 바로 들어가기 */
  html += '<div class="v7-sec"><div class="v7-card" style="padding:0">'
    + '<div data-go="contacts" style="display:flex;align-items:center;gap:10px;padding:14px 15px;cursor:pointer">'
    + '<div style="flex:1"><div style="font-size:13.5px;font-weight:700">연락처</div>'
    + '<div class="v7-note" style="padding-top:2px">교수 45명 · 학과사무실 6곳 · 사업단·부서 19곳 · 전화·메일 바로 걸기</div></div>'
    + '<span style="color:var(--v7muted);font-size:16px;line-height:1">›</span></div></div></div>';

  const el = $('#view-home');
  el.innerHTML = html;
  /* v41-7 — 홈 맨 위 설치 배너. 그리는 일은 설치 도우미가 맡고(환경별 문구·닫기 14일·홈 화면 앱이면 숨김),
     여기서는 화면을 다시 그린 뒤에도 맨 위 자리를 되찾아 준다. */
  if (window.HoneybotInstall && typeof window.HoneybotInstall.mountBanner === 'function'){
    window.HoneybotInstall.mountBanner(el);
  }

  el.querySelectorAll('[data-go]').forEach(function(b){ b.addEventListener('click', function(){ go(b.dataset.go); }); });
  el.querySelectorAll('#nowClsPick').forEach(function(b){ b.addEventListener('click', openClassSheet); });
  const sk = el.querySelector('#skipCls');
  if (sk) sk.addEventListener('click', function(){ store.set('yc_skip_class', true); renderHome(); });
  const na = el.querySelector('#nowAttend'); if (na) na.addEventListener('click', function(){ openAttendSheet(nn && nn.b ? nn.b : null); });
  const mr = el.querySelector('#mealRetry'); if (mr) mr.addEventListener('click', function(){ v7MealFetch(true); });
  /* v40 — 도우미(과제) 카드: 아직 안 불러왔거나 실패했으면 눌러서 바로 불러온다 */
  el.querySelectorAll('[data-home-todo]').forEach(function(b){
    b.addEventListener('click', function(){
      const a = b.getAttribute('data-home-todo');
      if (a === 'load'){ ACAD.lmsErr = ''; acadLms(); }
      else if (a === 'go') go('program');
    });
  });
  const hwLoad = el.querySelector('#hwLoad'); if (hwLoad) hwLoad.addEventListener('click', function(){ acadLms(); });
  const hwRetry = el.querySelector('#hwRetry'); if (hwRetry) hwRetry.addEventListener('click', function(){ ACAD.lmsErr = ''; acadLms(); });
  const am = el.querySelector('#homeAcadMore');
  if (am) am.addEventListener('click', function(){
    const pv = el.querySelector('#homeAcadPrivacy');
    if (!pv) return;
    const open = pv.style.display !== 'none';
    pv.style.display = open ? 'none' : 'block';
    am.textContent = open ? '자세히' : '접기';
  });
  const ha = el.querySelector('#homeAttend'); if (ha) ha.addEventListener('click', openAttendSheet);
  const hCal = el.querySelector('#homeCal'); if (hCal) hCal.addEventListener('click', v7Calendar);
  const hAsk = el.querySelector('#homeAsk'); if (hAsk) hAsk.addEventListener('click', function(){ openAskSheet(); });
  v17ExamBind(el);
  /* 6개 퀵메뉴 */
  el.querySelectorAll('[data-quick]').forEach(function(b){
    b.addEventListener('click', function(){
      const k = b.dataset.quick;
      if (k === '__info') go('academic');
      else if (k === '__idcard') openStudentCard();
      else if (k === '__bus') openBusInfo();
      else if (k === '__ask') openAskSheet();
      else if (k === '__dorm') openDormSheet();
      else if (k === '__cert') openCertSheet();
      else if (k === '__library') openLibrarySheet();
      else go(k);
    });
  });
  el.querySelectorAll('[data-askq]').forEach(function(b){ b.addEventListener('click', function(){ openAskSheet(b.dataset.askq); }); });
  el.querySelectorAll('[data-notice]').forEach(function(row){
    row.addEventListener('click', function(){
      const no = row.dataset.notice;
      const n = noticeList().find(x => String(x.no || x.articleNo || '') === String(no));
      if (n) openNoticeSheet(n);
    });
  });
  /* 개인 일정 — 홈 목록에서 바로 수정 */
  el.querySelectorAll('[data-pers]').forEach(function(node){
    const open = function(){ openPersSheet(node.dataset.pers); };
    node.addEventListener('click', open);
    node.addEventListener('keydown', function(ev){ if (ev.key === 'Enter' || ev.key === ' '){ ev.preventDefault(); open(); } });
  });
  if (!V7S.mealWeek && !V7S.mealBusy) v7MealFetch(false);
  bindWx();
  if (!WEATHER.data && !WEATHER.busy) weatherLoad(false);
}

function v7NowCard(nn){
  /* v28 — 학과·반을 아직 고르지 않았으면 예시 시간표임을 카드 안에서 밝힌다.
     '학식·공지만 볼게요'를 누른 경우에는 배지 버튼을 빼고 한 줄 안내만 남긴다. */
  const chosen = v28ClassChosen();
  const ex = !chosen && !v28ClassSkipped();
  const clsLine = ex
    ? '<button class="clspick" type="button" id="nowClsPick">예시 시간표 · 내 학과·반 선택</button>'
    : (chosen ? '<span class="clstip">' + esc(clsLabel()) + ' 시간표</span>'
              : '<span class="clstip">예시 시간표 · 학과·반은 위 칩에서 고를 수 있어요</span>');
  if (nn.mode === 'now' || nn.mode === 'next'){
    const b = nn.b;
    const live = nn.mode === 'now';
    const st = toMin(PERIODS[b.start - 1][1]), en = toMin(PERIODS[b.end - 1][2]);
    const gap = live ? (en - v7NowMin()) : (st - v7NowMin());
    return '<div class="nowcard' + (live ? ' live' : '') + '">'
      + '<div class="k' + (live ? '' : ' nv') + '">' + (live ? '지금 수업 · ' + gap + '분 남음' : '다음 수업 · ' + (gap >= 60 ? Math.floor(gap / 60) + '시간 ' + (gap % 60) + '분' : gap + '분') + ' 뒤') + '</div>'
      + '<div class="t">' + esc(ttSpaced(b.name)) + '</div>'
      + '<div class="m"><b>' + esc(timeRange(b)) + '</b> · ' + esc(v7RoomText(b.room)) + (b.prof ? '<br>' + esc(b.prof) + ' 교수님' : '') + '</div>'
      + '<div class="clsline">' + clsLine + '</div>'
      + '<div class="row"><button class="pill dark" type="button" id="nowAttend">출석 체크</button>'
      + '<button class="pill" type="button" data-go="timetable">시간표</button><div class="sp"></div>'
      + '<span class="v7-muted" style="font-size:11.5px">' + esc(periodLabel(b)) + '</span></div></div>';
    /* 버튼 바인딩은 renderHome 끝에서 */
  }
  if (nn.mode === 'tomorrow'){
    const b = nn.b;
    return '<div class="nowcard"><div class="k nv">다음 수업 · ' + (nn.dayGap === 1 ? '내일' : dayName(b.day) + '요일') + '</div>'
      + '<div class="t">' + esc(ttSpaced(b.name)) + '</div>'
      + '<div class="m"><b>' + esc(timeRange(b)) + '</b> · ' + esc(v7RoomText(b.room)) + (b.prof ? '<br>' + esc(b.prof) + ' 교수님' : '') + '</div>'
      + '<div class="clsline">' + clsLine + '</div></div>';
  }
  return '<div class="nowcard"><div class="k nv">오늘</div><div class="empty-t">수업이 없습니다</div>'
    + '<div class="empty-s">' + (chosen ? '시간표 탭에서 학과·반을 확인하세요.' : '학과·반을 고르면 내 시간표로 바뀝니다.') + '</div>'
    + '<div class="clsline">' + clsLine + '</div></div>';
}
