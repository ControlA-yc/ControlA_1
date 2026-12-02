/* js/features/academic/panels.js — 학사 연동 패널(LMS·iCal·뉴칼라 카드)와 복사 도구 */

function acadMtaisSave(test){
  // 학사행정은 포털 통합 SSO(ncs_stud)로 열린다 — 별도 비밀번호를 받지 않는다.
  const c = acadEnsureCreds();
  if (!c){ ACAD.msg = '학번과 비밀번호를 먼저 입력해 주세요.'; ACAD.msgOk = false; renderAcademic(); return; }
  acadTest('mtais');
}

function acadClearCreds(){
  ACAD.creds = null; ACAD.mtais = null; ACAD.saveCreds = false;
  ACAD.verified = null;   /* v22 — 지우면 학생증 바코드도 사라진다 */
  /* v30 — 기기에 남겨 둔 조회 결과도 함께 지운다(공용 기기 대비) */
  ACAD.lms = null; ACAD.mileage = null; ACAD.special = null; ACAD.grades = null; ACAD.sch = null;
  ACAD.ness = null; ACAD.nessAll = null; ACAD.myApps = null;
  ACAD.mileageCached = false; ACAD.specialCached = false; ACAD.gradesCached = false; ACAD.schCached = false; ACAD.nessCached = false;
  acadCacheClear();
  acadSave(); ACAD.msg = '이 기기에 저장한 학번·비밀번호와 조회 결과를 지웠습니다.'; ACAD.msgOk = true;
  renderAcademic();
}

function copyText(text, btn){
  const done = function(){
    if (!btn) return;
    const old = btn.textContent;
    btn.textContent = '복사됨';
    setTimeout(function(){ btn.textContent = old; }, 1200);
  };
  if (navigator.clipboard && navigator.clipboard.writeText){
    navigator.clipboard.writeText(text).then(done).catch(function(){ fallbackCopy(text, done); });
  } else {
    fallbackCopy(text, done);
  }
}

function fallbackCopy(text, done){
  try {
    const ta = document.createElement('textarea');
    ta.value = text; ta.style.position = 'fixed'; ta.style.opacity = '0';
    document.body.appendChild(ta); ta.select(); document.execCommand('copy');
    document.body.removeChild(ta); if (done) done();
  } catch (e){}
}

function acadLmsHTML(){
  if (!ACAD.lms){
    return '<div class="card"><div class="row"><div><div style="font-size:13.5px;font-weight:700">아직 불러오지 않았습니다</div>'
      + '<div class="sub">수강 과목·시간표·미제출 과제를 LMS에서 가져옵니다.</div></div>'
      + '<button class="btn sm" type="button" id="acadLmsBtn"' + (ACAD.busy ? ' disabled' : '') + '>' + (ACAD.busy === 'lms' ? '불러오는 중' : '불러오기') + '</button></div></div>';
  }
  const d = ACAD.lms;
  const user = d.user || {};
  const pending = (d.pending || []).slice();
  const courses = d.courses || [];
  const tt = d.timetable || [];
  let html = '<div class="card" style="padding-top:6px"><div class="row"><div><div style="font-size:13.5px;font-weight:700">'
    + esc(user.name || '내 LMS') + (user.userId ? ' <span class="badge-soft">' + esc(user.userId) + '</span>' : '') + '</div>'
    + '<div class="sub">과목 ' + courses.length + '개 · 미제출 과제 ' + pending.length + '개</div></div>'
    + '<button class="btn line sm" type="button" id="acadLmsBtn"' + (ACAD.busy ? ' disabled' : '') + '>' + (ACAD.busy === 'lms' ? '갱신 중' : '새로고침') + '</button></div></div>';

  html += '<div class="sect-h" style="padding:14px 0 4px"><h2>미제출 과제</h2><span class="sub">' + pending.length + '건</span></div>';
  if (!pending.length){
    html += '<div class="card"><div class="empty">미제출 과제가 없습니다.</div></div>';
  } else {
    html += '<div class="card">';
    pending.forEach(function(a){
      const due = a.due ? String(a.due).slice(0, 10) : '';
      html += '<div class="due"><div><div class="t">' + esc(a.title || '과제') + '</div>'
        + '<div class="m">' + esc(a.course || '') + (a.dueText ? ' · ' + esc(a.dueText) + ' 마감' : '') + '</div>'
        + (a.url ? '<div class="m"><a href="' + esc(a.url) + '" target="_blank" rel="noopener" style="color:var(--head)">LMS에서 열기 →</a></div>' : '')
        + '</div>' + (due ? ddayTag(due) : '') + '</div>';
    });
    html += '</div>';
  }

  html += '<div class="sect-h" style="padding:16px 0 4px"><h2>수강 과목</h2><span class="sub">' + courses.length + '과목</span></div><div class="card">';
  courses.forEach(function(c){
    html += '<div class="row lmsc-open" data-lms-course="' + esc(String(c.id)) + '" role="button" tabindex="0"><div><div style="font-size:13px;font-weight:600">' + esc(c.shortName || ttSpaced(c.name)) + '</div>'
      + '<div class="sub">' + esc(c.kind || '') + (c.professor ? ' · ' + esc(c.professor) : '')
      + ((c.slots || []).length ? ' · ' + c.slots.map(function(s){ return esc(s.day) + ' ' + esc(s.start) + '~' + esc(s.end); }).join(', ') : '') + '</div></div>'
      + '<div class="arr">›</div></div>';
  });
  if (!courses.length) html += '<div class="empty">수강 과목이 없습니다.</div>';
  html += '</div>';

  if (tt.length){
    html += '<div class="sect-h" style="padding:16px 0 2px"><h2>LMS 시간표</h2><span class="sub">' + tt.length + '타임</span></div><div class="card"><div class="lms-tt">';
    tt.forEach(function(s){
      html += '<div class="d">' + esc(s.day) + '</div><div class="c">' + esc(s.start) + '~' + esc(s.end) + ' · ' + esc(s.course) + (s.professor ? ' (' + esc(s.professor) + ')' : '') + '</div>';
    });
    html += '</div></div>';
  }
  return html;
}

function acadIcalHTML(){
  let html = '<div class="card" style="padding-top:8px">'
    + '<div class="sub">LMS 달력의 내보내기(iCal) 주소만 넣으면 <b>학번·비밀번호 없이</b> 일정·과제 마감을 받아볼 수 있습니다. LMS → 달력 → 내보내기에서 주소를 복사하세요.</div>'
    + '<div class="form" style="margin-top:10px"><div><label>LMS iCal 주소</label>'
    + '<input id="acadIcal" type="url" inputmode="url" autocomplete="off" placeholder="https://lms.yc.ac.kr/calendar/export_execute.php?..." value="' + esc(ACAD.ical) + '"></div></div>'
    + '<div class="chiprow" style="padding:0 0 4px"><button class="btn line" type="button" id="acadIcalSave">주소 저장</button>'
    + '<button class="btn" type="button" id="acadIcalGet"' + (ACAD.busy ? ' disabled' : '') + '>' + (ACAD.busy === 'ical' ? '불러오는 중' : '마감 불러오기') + '</button></div>'
    + '</div>';
  const d = ACAD.icalData;
  if (d){
    const up = (d.upcoming || []).filter(function(e){ return e.due; }).slice(0, 8);
    html += '<div class="sect-h" style="padding:14px 0 4px"><h2>다가오는 일정</h2><span class="sub">' + esc(ACAD.icalAt) + '</span></div><div class="card">';
    if (!up.length) html += '<div class="empty">다가오는 일정이 없습니다.</div>';
    up.forEach(function(e){
      const due = String(e.due).slice(0, 10);
      html += '<div class="due"><div><div class="t">' + esc(e.summary || '일정') + '</div>'
        + '<div class="m">' + esc(e.course || '') + ' · ' + esc(String(e.due).slice(0, 10)) + '</div></div>' + ddayTag(due) + '</div>';
    });
    html += '</div>';
  }
  return html;
}

function acadNessHTML(){
  let html = '<div class="card" style="padding-top:8px"><div class="sub">내 계정 기준 <b>신청 내역·프로그램</b>을 조회하고, 확인 창을 거쳐 신청합니다.</div>'
    + (ACAD.creds ? '' : '<div class="chiprow" style="padding:8px 0 4px"><button class="btn line sm" type="button" data-acad="1">학사 연동에서 학번 저장</button></div>')
    + '<div class="chiprow" style="padding:10px 0 4px">'
    + '<button class="btn ' + (ACAD.nessTab === 'my' ? '' : 'line') + '" type="button" data-ness="my"' + (ACAD.busy ? ' disabled' : '') + '>' + (ACAD.busy === 'ness' && ACAD.nessTab === 'my' ? '조회 중…' : '내 신청 내역') + '</button>'
    + '<button class="btn ' + (ACAD.nessTab === 'all' ? '' : 'line') + '" type="button" data-ness="all"' + (ACAD.busy ? ' disabled' : '') + '>' + (ACAD.busy === 'ness' && ACAD.nessTab === 'all' ? '조회 중…' : '전체 프로그램') + '</button>'
    + '</div></div>';
  const d = ACAD.ness;
  if (d){
    const tabs = d.tabs || {};
    const list = d.programs || [];
    html += '<div class="sect-h" style="padding:14px 0 4px"><h2>' + (ACAD.nessTab === 'my' ? '내 신청 내역' : '전체 프로그램') + ' ' + list.length + '건</h2>'
      + '<span class="sub">' + (d.total ? '전체 ' + d.total + '건' : '') + '</span></div>';
    if (Object.keys(tabs).length){
      html += '<div class="sub" style="padding:0 0 6px">' + Object.keys(tabs).map(function(k){ return esc(k) + ' ' + esc(String(tabs[k])); }).join(' · ') + '</div>';
    }
    html += '<div class="card">';
    if (!list.length) html += '<div class="empty">표시할 프로그램이 없습니다.</div>';
    list.forEach(function(p, i){
      const open = p.canApply && !/마감|완료/.test(p.status || '');
      html += '<div class="ct-item"><div style="display:flex;justify-content:space-between;gap:10px;align-items:flex-start">'
        + '<div style="min-width:0"><div class="nm" style="font-size:13px;line-height:1.42">' + esc(p.title) + '</div>'
        + '<div class="ln">' + (p.status ? '<span class="badge-soft">' + esc(p.status) + '</span>' : '')
        + (p.applyFrom || p.applyTo ? '신청 ' + esc(p.applyFrom || '-') + '~' + esc(p.applyTo || '-') : '')
        + (p.mileage ? ' · 마일리지 ' + p.mileage + '점' : '') + '</div></div>'
        + (open ? '<button class="btn sm" type="button" data-apply="' + i + '">신청</button>' : '')
        + '</div></div>';
    });
    html += '</div>';
    html += '<div class="note" style="padding:10px 0 0">뉴칼라는 <b>동시 접속 1개</b>만 허용합니다. 앱이 조회하는 순간 다른 기기·브라우저의 뉴칼라 세션이 끊길 수 있습니다.'
      + ' <a href="https://ness.yc.ac.kr/Career/CareerTask/ProgramList.aspx" target="_blank" rel="noopener" style="color:var(--head)">뉴칼라에서 열기 →</a></div>';
  }
  if (state.view === 'program' && ACAD.msg && ACAD.msgKind === 'ness'){
    html += '<div class="msgline' + (ACAD.msgOk ? ' ok' : '') + '">' + esc(ACAD.msg) + '</div>';
  }
  return html;
}
