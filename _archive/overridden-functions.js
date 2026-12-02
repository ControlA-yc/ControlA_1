/* 보관용 — 로드되지 않습니다.
   원래 app.js 에는 같은 이름의 함수가 두 번 선언돼 있었고, JS 규칙상 항상 '나중 선언'만 쓰였습니다.
   아래는 쓰이지 않던 '앞 선언'(renderHome · renderProgram · renderMeal · renderAcademic)입니다. */

function renderHome(){
  const now = new Date();
  const wd = now.getDay();
  const mealDay = wd >= 1 && wd <= 5 ? DAYS[wd - 1] : null;
  const items = briefItems();
  const edit = myEdit();
  const edited = edit.drop.length || edit.add.length;

  let html = '';

  /* 데일리 브리핑 */
  html += '<div class="hero"><div class="kicker">Ai 허니봇 · 데일리 브리핑</div>'
    + '<div class="date-hero"><div class="d">' + (now.getMonth() + 1) + '.' + now.getDate() + '</div><div class="w">' + dayName(wd) + '요일</div></div>'
    + '</div><div class="rule"></div>'
    + '<div class="brief">';
  items.forEach(function(it, i){
    html += '<div class="it"><div class="no">' + pad(i + 1) + '</div><div class="tx">'
      + '<div class="t">' + esc(it.t) + '</div><div class="s">' + esc(it.s) + '</div></div></div>';
  });
  html += '<div class="more"><button type="button" id="briefMore">자세히 보기 →</button></div></div>';

  /* 메뉴 접기/보기 */
  html += '<div class="menu-wrap"><button class="menu-toggle" type="button" id="menuToggle">'
    + (state.menuOpen ? '메뉴 접기' : '메뉴 보기')
    + '<svg viewBox="0 0 12 8" aria-hidden="true"><path d="' + (state.menuOpen ? 'M1 1l5 5 5-5' : 'M1 7l5-5 5 5') + '" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/></svg>'
    + '</button></div>';

  if (state.menuOpen){
    const icons = [
      { k:'시간표', act:'tt', svg:'<rect x="3.5" y="5" width="17" height="15"/><path d="M3.5 10h17M8.5 5V3M15.5 5V3"/>' },
      { k:'학식', act:'meal', svg:'<path d="M4 10h16v2a6 6 0 0 1-6 6h-4a6 6 0 0 1-6-6z"/><path d="M9 7V4M13 7V4M17 7V4"/>' },
      { k:'호실 안내', act:'campus', svg:'<path d="M4 20V8l8-4 8 4v12"/><path d="M9 20v-5h6v5M8 11h2M14 11h2"/>' },
      { k:'출석', act:'attend', svg:'<path d="M4 5h16v14H4z"/><path d="M8 12l3 3 5-6"/>' },
      { k:'공지', act:'notice', svg:'<path d="M5 4.5h14v15H5z"/><path d="M8.5 9h7M8.5 12.5h7M8.5 16h4"/>' },
      { k:'비교과', act:'program', svg:'<path d="M7 3.5h10V21l-5-3.2L7 21z"/><path d="M10 8h4"/>' },
      { k:'트랙반', act:'track', svg:'<path d="M5 19h14M7 19V9l5-4 5 4v10"/><path d="M11 19v-5h2v5"/>' },
      { k:'내 시간표 편집', act:'edit', svg:'<path d="M4 20h4l10-10-4-4L4 16z"/><path d="M14 6l4 4"/>' },
      { k:'학사 연동', act:'academic', svg:'<path d="M12 3.5l7 3v5c0 4-3 6.4-7 7.5-4-1.1-7-3.5-7-7.5v-5z"/><path d="M9.5 11.5l2 2 3.5-4"/>' },
      { k:'연락처', act:'contacts', svg:'<path d="M5 4.5h4v15H5z"/><path d="M9 8h6.5v8.5H9M15.5 12h3.5"/><path d="M11.5 11h2M11.5 13.5h2"/>' }
    ];
    const fill = icons.length % 4 ? 4 - (icons.length % 4) : 0;
    html += '<div class="icon-grid">' + icons.map(function(ic){
      return '<button type="button" data-act="' + ic.act + '"><svg viewBox="0 0 24 24" aria-hidden="true">' + ic.svg + '</svg>' + ic.k + '</button>';
    }).join('')
      + (fill ? '<div aria-hidden="true" style="grid-column:span ' + fill + ';border-bottom:1px solid var(--line)"></div>' : '')
      + '</div>';
  }

  /* 오늘 학식 */
  html += '<div class="sect"><div class="sect-h"><h2>오늘의 학식</h2><button type="button" class="sub" data-go="meal" style="background:none;border:0;font-family:inherit">학식 안내 →</button></div>'
    + '<div class="card meal-now">';
  if (!mealDay) html += '<div class="ml"><div class="k">주말</div><div class="v">주말·공휴일은 미운영</div></div>';
  MEAL_ORDER.forEach(function(k){ html += mealPartHTML(k, true); });
  html += '</div><div class="note">' + esc(MEAL_INFO.place) + ' · ' + esc(MEAL_INFO.operator) + ' · ' + esc(MEAL_INFO.tel)
    + ' · <b>천원의 아침밥 ' + MEAL_INFO.cheap.price + '</b>(QR 인증 필수). 주간 메뉴는 밀케어 앱·현장 확인.</div></div>';

  /* 바로가기 */
  html += '<div class="sect"><div class="sect-h"><h2>바로가기</h2><span class="sub">새 창으로 열립니다</span></div>'
    + '<div class="qlinks">'
    + '<a href="https://portal.yc.ac.kr/" target="_blank" rel="noopener">학사행정<span>통합정보</span></a>'
    + '<a href="https://ness.yc.ac.kr/" target="_blank" rel="noopener">뉴칼라<span>비교과·취업</span></a>'
    + '<a href="https://lms.yc.ac.kr/" target="_blank" rel="noopener">LMS<span>강의·과제</span></a>'
    + '</div><div class="note">' + ACAD_PRIVACY + '</div></div>';

  /* 내 시간표 상태 */
  html += '<div class="sect"><div class="sect-h"><h2>내 시간표</h2><span class="sub">' + esc(clsLabel()) + '</span></div>'
    + '<div class="card"><div class="row"><div><div style="font-size:13.5px;font-weight:700">' + (edited ? '수정한 시간표 사용 중' : '기본 반 시간표') + '</div>'
    + '<div class="sub">' + (edited ? '드랍 ' + edit.drop.length + '과목 · 추가 ' + edit.add.length + '과목' : '2026-2학기 개설강좌 분반 기준')
    + (state.trackMerge ? ' · 트랙반 ' + esc(trackMergeLabel()) + ' 병합' : '') + '</div></div>'
    + '<button class="btn ghost sm" type="button" data-act="edit">' + (edited ? '편집' : '수정') + '</button></div></div></div>';

  /* 학사 연동 */
  const pendLms = (ACAD.lms && ACAD.lms.pending) ? ACAD.lms.pending : [];
  html += '<div class="sect"><div class="sect-h"><h2>학사 연동</h2><button type="button" class="sub" data-go="academic" style="background:none;border:0;font-family:inherit">학사 연동 →</button></div>';
  if (!ACAD.lms && !ACAD.icalData){
    html += '<div class="card"><div class="row"><div><div style="font-size:13.5px;font-weight:700">LMS 과제·시간표를 홈에서</div>'
      + '<div class="sub">' + ACAD_PRIVACY + ' 비밀번호 없이 iCal 주소만 쓸 수도 있습니다.</div></div>'
      + '<button class="btn ghost sm" type="button" data-go="academic">연동</button></div></div>';
  } else {
    html += '<div class="card">';
    if (pendLms.length){
      pendLms.slice(0, 3).forEach(function(a){
        const due = a.due ? String(a.due).slice(0, 10) : '';
        html += '<div class="item" data-go="academic"><div><div class="t">' + esc(a.title || '과제') + '</div>'
          + '<div class="m">' + esc(a.course || '') + (a.dueText ? ' · ' + esc(a.dueText) + ' 마감' : '') + '</div></div>'
          + (due ? ddayTag(due) : '<span class="tag">미제출</span>') + '</div>';
      });
      if (pendLms.length > 3) html += '<div class="row"><div class="sub">외 ' + (pendLms.length - 3) + '건은 학사 연동에서 확인하세요.</div></div>';
    } else {
      html += '<div class="row"><div><div style="font-size:13px;font-weight:700">미제출 과제 없음</div>'
        + '<div class="sub">' + (ACAD.lms ? '과목 ' + ((ACAD.lms.courses || []).length) + '개 · ' + esc(ACAD.lmsAt) + ' 기준' : 'iCal로 받은 일정') + '</div></div></div>';
    }
    html += '</div>';
  }
  html += '</div>';

  /* 마감 임박 */
  const urg = [];
  noticeList().forEach((n) => { if (noticeIsApply(n)){ const d = daysUntil(n.end); if (d >= 0) urg.push({ kind:'공지', title:n.title, end:n.end, d:d, org:n.org, no:n.no }); } });
  PROGRAMS.forEach((p) => { const d = daysUntil(p.applyEnd); if (d >= 0) urg.push({ kind:'비교과', title:p.title, end:p.applyEnd, d:d, org:p.org, prog:p }); });
  urg.sort((a, b) => a.d - b.d);
  html += '<div class="sect"><div class="sect-h"><h2>마감 임박</h2><button type="button" class="sub" data-go="notice" style="background:none;border:0;font-family:inherit">공지 전체 →</button></div><div class="card">';
  if (!urg.length) html += '<div class="empty">마감이 임박한 항목이 없습니다.</div>';
  urg.slice(0, 3).forEach((u) => {
    html += '<div class="item" data-urg="' + esc(JSON.stringify({ kind:u.kind, no:u.no, title:u.title })) + '">'
      + '<div><div class="t">' + esc(u.title) + '</div><div class="m">' + esc(u.kind) + ' · ' + esc(u.org) + ' · ' + fmtDate(u.end) + ' 마감</div></div>'
      + ddayTag(u.end) + '</div>';
  });
  html += '</div></div>';

  /* 학사일정 — v22: 오늘 이후 일정을 가까운 순으로 (지난 일정은 시트 안에서 접기) */
  html += '<div class="sect"><div class="sect-h"><h2>학사일정</h2><button type="button" class="sub" id="homeCalMore" style="background:none;border:0;font-family:inherit">전체 →</button></div><div class="card">';
  const acUp = acadUpcoming();
  if (!acUp.length){
    html += '<div class="empty">앞으로의 학사일정이 앱에 없어요. 학교 공지로 확인해 주세요.</div>';
  }
  acUp.slice(0, 3).forEach((a) => {
    const st = acadState(a);
    html += '<div class="row"><div><div style="font-size:13px;font-weight:600">' + esc(a.t)
      + (st === 'now' ? ' <span class="tag">진행 중</span>' : '') + '</div>'
      + '<div class="sub">' + esc(acadRangeText(a.d)) + (st === 'future' ? ' · ' + esc(ddayTag(acadStart(a)).replace(/<[^>]+>/g, '')) : '') + '</div></div></div>';
  });
  html += '</div><div class="note">출처: 학교 홈페이지·통합정보시스템 학사일정(2026-11-27 확인) · 실제 학사 정보는 학교 공지를 확인하세요.</div></div>';

  html += '<div class="note" style="padding:18px 18px 6px">Ai 허니봇 · 학과·반 시간표는 2026-2학기 개설강좌(SSU1900E) 실제 값입니다.<br>홈 화면에 추가하면 주소창 없이 앱처럼 열립니다.</div>';

  const el = $('#view-home');
  el.innerHTML = html;
  bindHome(el);
}

function renderProgram(){
  let html = '<div class="tabs" id="pQuick">'
    + ['학년 전체','1학년','2학년','3학년'].map(function(l, i){
        const v = i === 0 ? 'all' : String(i);
        return '<button type="button" data-grade="' + v + '" class="' + (state.progGrade === v ? 'on' : '') + '">' + l + '</button>';
      }).join('') + '</div>';

  html += '<div class="sect" style="padding-top:16px"><div class="sect-h"><h2>내 뉴칼라 비교과</h2><span class="sub">내 계정으로 조회·신청</span></div>'
    + acadNessHTML() + '</div>';

  html += '<div class="selector">'
    + '<select id="progDept" aria-label="학과 필터">'
    + ['전체','전기전자','스마트전기전자','기계','스마트기계','스마트SW'].map(d => '<option value="' + d + '"' + (state.progDept === d ? ' selected' : '') + '>' + (d === '전체' ? '학과 전체' : d) + '</option>').join('')
    + '</select>'
    + '<select id="progSort" aria-label="정렬">'
    + '<option value="open"' + (state.progSort === 'open' ? ' selected' : '') + '>모집중 먼저</option>'
    + '<option value="close"' + (state.progSort === 'close' ? ' selected' : '') + '>마감임박 순</option>'
    + '<option value="mileage"' + (state.progSort === 'mileage' ? ' selected' : '') + '>마일리지 높은 순</option>'
    + '</select></div>';

  let rows = PROGRAMS.slice();
  if (state.progGrade !== 'all') rows = rows.filter(p => p.grades.indexOf(+state.progGrade) >= 0);
  if (state.progDept !== '전체') rows = rows.filter(p => p.depts.indexOf('전체') >= 0 || p.depts.indexOf(state.progDept) >= 0);
  rows.sort(function(a, b){
    if (state.progSort === 'mileage') return b.mileage - a.mileage;
    const sa = progStatus(a) === '신청 마감' ? 1 : 0, sb = progStatus(b) === '신청 마감' ? 1 : 0;
    if (sa !== sb) return sa - sb;
    return daysUntil(a.applyEnd) - daysUntil(b.applyEnd);
  });

  html += '<div class="sect" style="padding-top:14px"><div class="sect-h"><h2>비교과 ' + rows.length + '건</h2><span class="sub">2026-11-26 기준</span></div>';
  if (!rows.length) html += '<div class="card"><div class="empty">조건에 맞는 프로그램이 없습니다.</div></div>';
  rows.forEach(function(p){
    const st = progStatus(p);
    const stTag = st === '모집 중' ? '<span class="tag open">모집 중</span>' : (st === '신청 마감' ? '<span class="tag">신청 마감</span>' : '<span class="tag">모집 예정</span>');
    html += '<div class="prog" data-prog="' + esc(p.title) + '" style="padding-left:0;padding-right:0">'
      + '<div style="display:flex;justify-content:space-between;gap:10px;align-items:flex-start"><h3>' + esc(p.title) + '</h3>'
      + '<div style="display:flex;gap:5px;flex:none">' + stTag + ddayTag(p.applyEnd) + '</div></div>'
      + '<div class="org">' + esc(p.org) + ' · ' + esc(p.place) + '</div>'
      + '<div class="pmeta"><span>마일리지 <b>' + (p.mileage ? p.mileage + '점' : '없음') + '</b></span>'
      + '<span>신청 <b>' + fmtDate(p.applyStart) + '~' + fmtDate(p.applyEnd) + '</b></span>'
      + '<span>정원 <b>' + esc(p.quota) + '</b></span></div></div>';
  });
  html += '</div>';
  html += '<div class="note">뉴칼라인재양성시스템(ness.yc.ac.kr) 2026-11-26 15:02 기준 · 신청은 뉴칼라에서 합니다.</div>';

  const el = $('#view-program');
  el.innerHTML = html;
  el.querySelectorAll('[data-grade]').forEach(b => b.addEventListener('click', function(){ state.progGrade = b.dataset.grade; renderProgram(); }));
  el.querySelector('#progDept').addEventListener('change', function(ev){ state.progDept = ev.target.value; renderProgram(); });
  el.querySelector('#progSort').addEventListener('change', function(ev){ state.progSort = ev.target.value; renderProgram(); });
  el.querySelectorAll('[data-prog]').forEach(function(node){
    node.addEventListener('click', function(){
      const p = PROGRAMS.find(x => x.title === node.dataset.prog);
      if (p) openProgramSheet(p);
    });
  });
  el.querySelectorAll('[data-ness]').forEach(function(b){ b.addEventListener('click', function(){ acadNess(b.dataset.ness); }); });
  el.querySelectorAll('[data-apply]').forEach(function(b){
    b.addEventListener('click', function(){
      const p = ACAD.ness && ACAD.ness.programs && ACAD.ness.programs[+b.dataset.apply];
      if (p) openNessApply(p);
    });
  });
  el.querySelectorAll('[data-acad]').forEach(function(b){ b.addEventListener('click', function(){ go('academic'); }); });
}

/* ---------------- 학식 ---------------- */
function renderMeal(){
  const now = new Date();
  const wd = now.getDay();
  const weekend = !(wd >= 1 && wd <= 5);
  let html = '<div class="tt-head" style="padding-top:24px"><div class="kicker">학식</div><h3>학생식당 운영 안내</h3>'
    + '<div class="sub">' + esc(MEAL_INFO.place) + ' · ' + esc(MEAL_INFO.operator) + ' · ' + esc(MEAL_INFO.tel) + '</div></div>';

  if (weekend){
    html += '<div class="note" style="padding-top:12px;color:var(--accent-text)"><b>오늘은 주말</b>이라 학생식당을 운영하지 않습니다. 금요일 석식, 주말·공휴일은 미운영입니다.</div>';
  }

  html += '<div class="meal-day"><h3>배식 안내</h3>';
  MEAL_ORDER.forEach(function(k){ html += mealPartHTML(k, false); });
  html += '</div>';

  html += '<div class="sect"><div class="sect-h"><h2>천원의 아침밥</h2><span class="sub">2026-2학기 시행 중</span></div>'
    + '<div class="card"><div class="row"><div><div style="font-size:13.5px;font-weight:700">조식 ' + esc(MEAL_INFO.cheap.price) + ' · QR 인증 필수</div>'
    + '<div class="sub">' + esc(MEAL_INFO.cheap.note) + '</div></div></div></div></div>';

  html += '<div class="sect"><div class="sect-h"><h2>주간 식단표</h2><span class="sub">앱에서 제공하지 않음</span></div>'
    + '<div class="card"><div class="row" style="flex-direction:column;gap:5px;align-items:stretch"><div style="font-size:13px;font-weight:700">' + esc(MEAL_INFO.apps.name) + '</div>'
    + '<div class="sub">' + esc(MEAL_INFO.menuNote) + '</div></div>'
    + '<div class="row"><div><div style="font-size:13px;font-weight:600">App Store</div><div class="sub">iPhone · iPad</div></div>'
    + '<a class="btn sm line" href="' + MEAL_INFO.apps.ios + '" target="_blank" rel="noopener">열기</a></div>'
    + '<div class="row"><div><div style="font-size:13px;font-weight:600">Google Play</div><div class="sub">Android</div></div>'
    + '<a class="btn sm line" href="' + MEAL_INFO.apps.android + '" target="_blank" rel="noopener">열기</a></div>'
    + '</div><div class="note">' + esc(MEAL_INFO.srcNote) + ' · 운영은 학기·예산에 따라 바뀔 수 있습니다.</div></div>';

  const el = $('#view-meal');
  el.innerHTML = html;
}

function renderAcademic(){
  const c = ACAD.creds;
  const saved = ACAD.saveCreds && c;
  let html = '<div class="tt-head" style="padding-top:24px"><div class="kicker">학사 연동</div><h3>학사 · LMS · 뉴칼라</h3>'
    + '<div class="sub">' + ACAD_PRIVACY + ' 연동을 켜면 LMS 미제출 과제·시간표를 홈에서 바로 보고, 뉴칼라 비교과를 확인 창을 거쳐 신청할 수 있습니다.</div></div>';

  /* 계정 */
  html += '<div class="sect" style="padding-top:18px"><div class="sect-h"><h2>계정</h2><span class="sub">' + (saved ? '이 기기에 저장됨' : '저장 안 함') + '</span></div>';
  if (c){
    html += '<div class="card" style="padding-top:6px"><div class="row"><div><div style="font-size:13.5px;font-weight:700">학번 ' + esc(c.username) + '</div>'
      + '<div class="sub">' + (saved ? '비밀번호를 이 기기에 저장했습니다. 앱을 다시 열어도 연동됩니다.' : '이번 실행 동안에만 메모리에 있습니다. 앱을 닫으면 지워집니다.') + '</div></div>'
      + '<button class="btn line sm" type="button" id="acadClear">지우기</button></div></div>';
  } else {
    html += '<div class="card" style="padding-top:8px"><div class="form">'
      + '<div><label>학번</label><input id="acadUser" type="text" inputmode="numeric" autocomplete="username" placeholder="예: 20261234"></div>'
      + '<div><label>비밀번호</label><input id="acadPass" type="password" autocomplete="current-password" placeholder="포털·LMS 비밀번호"></div>'
      + '<div class="row" style="border:0;padding:2px 0">'
      + '<div><div style="font-size:13px;font-weight:700">이 기기에 저장</div><div class="sub">끄면 이번 연동에만 쓰고 저장하지 않습니다</div></div>'
      + '<div class="sw' + (ACAD.saveCreds ? ' on' : '') + '" id="acadSaveSw" role="switch" aria-checked="' + (!!ACAD.saveCreds) + '"></div>'
      + '</div>'
      + '<input type="checkbox" id="acadSave" ' + (ACAD.saveCreds ? 'checked' : '') + ' style="display:none">'
      + '</div></div>';
  }
  html += '<div style="display:flex;gap:6px;flex-wrap:wrap;padding:12px 18px 0">'
    + '<button class="btn sm" type="button" data-test="lms"' + (ACAD.busy ? ' disabled' : '') + '>LMS 확인</button>'
    + '<button class="btn line sm" type="button" data-test="portal"' + (ACAD.busy ? ' disabled' : '') + '>포털 확인</button>'
    + '<button class="btn line sm" type="button" data-test="ness"' + (ACAD.busy ? ' disabled' : '') + '>뉴칼라 확인</button>'
    + '<button class="btn line sm" type="button" data-test="mtais"' + (ACAD.busy ? ' disabled' : '') + '>학사행정 확인</button>'
    + '</div>'
    + (ACAD.msg ? '<div class="msgline' + (ACAD.msgOk ? ' ok' : '') + '">' + esc(ACAD.msg) + '</div>' : '<div class="msgline"></div>')
    + '<div class="note">요청을 처리하는 동안에도 중계 서버는 비밀번호를 저장하거나 기록하지 않아요. 학사행정은 포털과 비밀번호가 다를 수 있습니다.</div></div>';

  /* LMS */
  html += '<div class="sect"><div class="sect-h"><h2>LMS · 과제</h2><span class="sub">' + (ACAD.lmsAt ? ACAD.lmsAt + ' 기준' : '수동 조회') + '</span></div>'
    + acadLmsHTML() + '<div class="note" style="padding:10px 0 0">과제 마감·제출 여부는 LMS 강좌별 과제 화면에서 가져옵니다. 미제출 과제는 홈 데일리 브리핑에도 표시됩니다.</div></div>';

  /* iCal */
  html += '<div class="sect"><div class="sect-h"><h2>비밀번호 없이 마감만</h2><span class="sub">iCal</span></div>' + acadIcalHTML() + '</div>';

  /* 뉴칼라 */
  html += '<div class="sect"><div class="sect-h"><h2>뉴칼라 비교과</h2><span class="sub">동시접속 1개</span></div>' + acadNessHTML() + '</div>';

  /* 학사행정 */
  html += '<div class="sect"><div class="sect-h"><h2>학사행정</h2><span class="sub">통합정보시스템</span></div>'
    + '<div class="card" style="padding-top:6px"><div class="row"><div><div style="font-size:13.5px;font-weight:700">학사행정 바로가기</div>'
    + '<div class="sub">시간표·성적·학적 화면은 자동 조회 대신 바로 엽니다.</div></div>'
    + '<a class="btn sm line" href="https://portal.yc.ac.kr/SSO/goToLink?systemid=ncs_stud" target="_blank" rel="noopener">열기</a></div>'
    + '<div class="row" style="flex-direction:column;gap:7px;align-items:stretch"><div><div style="font-size:13.5px;font-weight:700">학사행정 전용 비밀번호</div>'
    + '<div class="sub">' + (ACAD.mtais && ACAD.mtais.password ? '전용 비밀번호 저장됨' : '포털·LMS와 비밀번호가 다를 때 따로 넣습니다') + '</div></div>'
    + '<input id="acadMtaisPass" type="password" autocomplete="off" placeholder="학사행정 비밀번호" style="width:100%;font-family:inherit;font-size:13.5px;border:1px solid var(--line2);border-radius:2px;padding:10px;background:var(--card);color:var(--ink)">'
    + '<div class="chiprow" style="padding:0"><button class="btn line sm" type="button" id="acadMtaisSave">저장</button>'
    + '<button class="btn sm" type="button" id="acadMtaisTest">로그인 테스트</button></div></div>'
    + '<div class="row"><div><div style="font-size:13.5px;font-weight:700">내 학번 복사</div>'
    + '<div class="sub">' + (c ? esc(c.username) : '계정을 먼저 입력해 주세요') + '</div></div>'
    + '<button class="btn line sm" type="button" id="acadCopyId"' + (c ? '' : ' disabled') + '>복사</button></div></div>'
    + '<div class="note">학사행정(mtais.yc.ac.kr:447)은 화면이 동적 앱이라 자동 조회 대신 링크로 엽니다. 로그인 확인은 위 [학사행정 확인] 버튼을 씁니다.</div></div>';

  html += '<div class="note" style="padding:18px 18px 6px">연동 결과(과제·과목 목록)는 이 기기에만 저장돼요. 공용 기기에서는 [지우기]로 학번·비밀번호를 지워 주세요.</div>';

  const el = $('#view-academic');
  el.innerHTML = html;

  const sw = el.querySelector('#acadSaveSw');
  if (sw) sw.addEventListener('click', function(){
    ACAD.saveCreds = !ACAD.saveCreds;
    const box = $('#acadSave'); if (box) box.checked = ACAD.saveCreds;
    sw.classList.toggle('on', ACAD.saveCreds);
    sw.setAttribute('aria-checked', String(ACAD.saveCreds));
    if (!ACAD.saveCreds && ACAD.creds) { /* 저장만 끄고 메모리는 유지 */ }
    acadSave();
  });
  el.querySelectorAll('[data-test]').forEach(function(b){ b.addEventListener('click', function(){ acadTest(b.dataset.test); }); });
  const lb = el.querySelector('#acadLmsBtn'); if (lb) lb.addEventListener('click', acadLms);
  const gl = el.querySelector('#acadGradesLoad'); if (gl) gl.addEventListener('click', acadGrades);
  const sl = el.querySelector('#acadSchLoad'); if (sl) sl.addEventListener('click', acadScholarship);
  const is1 = el.querySelector('#acadIcalSave'); if (is1) is1.addEventListener('click', function(){ acadIcal(true); });
  const ig = el.querySelector('#acadIcalGet'); if (ig) ig.addEventListener('click', function(){ acadIcal(false); });
  el.querySelectorAll('[data-ness]').forEach(function(b){ b.addEventListener('click', function(){ acadNess(b.dataset.ness); }); });
  el.querySelectorAll('[data-apply]').forEach(function(b){
    b.addEventListener('click', function(){
      const p = ACAD.ness && ACAD.ness.programs && ACAD.ness.programs[+b.dataset.apply];
      if (p) openNessApply(p);
    });
  });
  const cc = el.querySelector('#acadClear'); if (cc) cc.addEventListener('click', acadClearCreds);
  const ms = el.querySelector('#acadMtaisSave'); if (ms) ms.addEventListener('click', function(){ acadMtaisSave(false); });
  const mt = el.querySelector('#acadMtaisTest'); if (mt) mt.addEventListener('click', function(){ acadMtaisSave(true); });
  const cp = el.querySelector('#acadCopyId'); if (cp) cp.addEventListener('click', function(){ if (ACAD.creds) copyText(ACAD.creds.username, cp); });
}
