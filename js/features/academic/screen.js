/* js/features/academic/screen.js — 내 정보·학사 연동 화면과 헤더 계정 칩 */

/* ---------- 계정 · 학사 연동 ---------- */
/* v18 — E-1: 첫 화면 맨 위 '비밀번호 없이 시작하기(iCal)' 접힘 카드.
   저장 키는 기존 그대로(ACAD.ical·icalData·icalAt), 서버로 보내지 않는다. 주소는 화면에 다시 그리지 않고 가린다. */
function v7IcalCard(){
  const has = !!ACAD.ical;
  const cnt = (ACAD.icalData && ACAD.icalData.count) || 0;
  const savedLine = '저장됨 · 일정 ' + cnt + '건' + (ACAD.icalAt ? ' · ' + esc(ACAD.icalAt) + ' 기준' : '');
  return '<div class="v7-sec"><details class="v7-card" id="acadIcalCard" style="padding:0"' + (ACAD.icalOpen ? ' open' : '') + '>'
    + '<summary style="list-style:none;cursor:pointer;padding:15px">'
    + '<div style="display:flex;align-items:flex-start;justify-content:space-between;gap:10px">'
    + '<div style="flex:1;min-width:0">'
    + '<div style="font-size:14.5px;font-weight:800">비밀번호 없이 시작하기'
    + ' <span style="font-size:11px;font-weight:700;color:var(--v7sub);border:1px solid var(--v7line2);border-radius:6px;padding:1px 5px;vertical-align:1px">iCal</span></div>'
    + '<div class="v7-note" style="padding-top:4px">LMS → 캘린더 → 내보내기 주소만 넣으면 과제 마감만 받습니다. 학번·비밀번호는 넣지 않아요.</div>'
    + (has ? '<div class="v7-note" style="padding-top:5px;color:var(--green-text);font-weight:700">' + esc(savedLine) + '</div>' : '')
    + '</div><span class="ar" style="color:var(--v7sub);font-size:18px;line-height:1.2">›</span></div>'
    + '</summary>'
    + '<div style="padding:0 15px 15px">'
    + '<input id="acadIcal" type="url" inputmode="url" autocomplete="off" spellcheck="false" placeholder="' + esc(has ? '새 주소를 넣으면 바뀝니다 (저장된 주소는 가려 둡니다)' : 'https://lms.yc.ac.kr/calendar/export_execute.php?...') + '" style="width:100%;font-family:inherit;font-size:13px;border:1px solid var(--v7line2);border-radius:9px;padding:10px 11px">'
    + '<div class="btnrow" style="padding-top:9px"><button class="pill" type="button" id="acadIcalSave">iCal 주소 넣기</button>'
    + '<button class="pill dark" type="button" id="acadIcalGet"' + (ACAD.busy ? ' disabled' : '') + '>' + (ACAD.busy === 'ical' ? '불러오는 중…' : '마감 가져오기') + '</button>'
    + (has ? '<button class="pill" type="button" id="acadIcalClear">지우기</button>' : '')
    + '</div>'
    + '<div class="v7-note" style="padding-top:9px">LMS → 캘린더 → 내보내기(iCal)에서 주소를 복사합니다. 그 주소에는 캘린더 열람 토큰이 들어 있어 다른 사람과 공유하지 마세요. 허니봇은 이 주소를 서버에 보내지 않고 이 기기에만 둡니다.</div>'
    + '</div></details></div>';
}

function renderAcademic(){
  const c = ACAD.creds;
  const saved = ACAD.saveCreds && c;
  let html = '<div class="v7" style="padding-top:14px">'
    + '<div class="v7-note" style="padding:0">' + ACAD_PRIVACY + ' '
    + '연동하면 LMS 과제·마감과 뉴칼라 비교과 신청을 앱에서 바로 처리합니다.</div></div>';

  /* v18 — E-1: 안내문 바로 아래에 '비밀번호 없이 시작하기(iCal)' — 가벼운 선택지를 먼저 둔다 */
  html += v7IcalCard();

  html += '<div class="v7" style="padding:4px 18px 0"><div style="border-top:1px solid var(--v7line2)"></div></div>'
    + '<div class="v7-note" style="padding:9px 18px 0">학번으로 연동하면 <b>미제출 과제·제출 여부·비교과 신청</b>까지 됩니다.</div>';

  html += '<div class="v30-sep"></div>';
  html += '<div class="v7-sec"><div class="v7-h"><h2>계정</h2><span style="font-size:11.5px;color:' + (saved ? 'var(--green-text)' : 'var(--v7sub)') + '">' + (saved ? '이 기기에 저장됨' : '저장 안 함') + '</span></div>'
    + '<div class="v7-card" style="padding:15px">';
  if (c){
    html += '<div style="display:flex;align-items:center;justify-content:space-between;gap:10px">'
      + '<div><div style="font-size:15px;font-weight:800">학번 ' + esc(c.username) + '</div>'
      + '<div class="v7-note" style="padding-top:3px">' + (saved ? '앱을 다시 열어도 연동됩니다.' : '이번 실행 동안에만 메모리에 있습니다.') + '</div></div>'
      + '<button class="pill" type="button" id="acadClear">지우기</button></div>';
  } else {
    html += '<div class="acc"><div class="f"><label for="acadUser">학번</label>'
      + '<input id="acadUser" type="text" inputmode="numeric" autocomplete="username" placeholder="예: 20261234"></div>'
      + '<div class="f"><label for="acadPass">비밀번호</label>'
      + '<input id="acadPass" type="password" autocomplete="current-password" placeholder="포털·LMS 비밀번호"></div>'
      + '<div class="acc-sw"><div><div class="t">이 기기에 저장</div><div class="s">끄면 이번 연동에만 쓰고 저장하지 않습니다</div></div>'
      + '<div class="sw' + (ACAD.saveCreds ? ' on' : '') + '" id="acadSaveSw" role="switch" aria-checked="' + (!!ACAD.saveCreds) + '"></div>'
      + '<input type="checkbox" id="acadSave"' + (ACAD.saveCreds ? ' checked' : '') + ' style="display:none"></div>'
      + '<div class="btnrow"><button class="pill dark" type="button" id="acadConnect">연결하고 LMS 불러오기</button>'
      + '<button class="pill" type="button" data-test="portal">포털 확인</button></div></div>';
  }
  html += '</div>';

  if (c){
    html += '<div class="btnrow" style="padding:10px 2px 0">'
      + '<button class="pill" type="button" data-test="lms"' + (ACAD.busy ? ' disabled' : '') + '>LMS 확인</button>'
      + '<button class="pill" type="button" data-test="portal"' + (ACAD.busy ? ' disabled' : '') + '>포털</button>'
      + '<button class="pill" type="button" data-test="ness"' + (ACAD.busy ? ' disabled' : '') + '>뉴칼라</button>'
      + '<button class="pill" type="button" data-test="mtais"' + (ACAD.busy ? ' disabled' : '') + '>학사행정</button></div>';
  }
  if (ACAD.msg) html += '<div class="v7-note" style="color:' + (ACAD.msgOk ? 'var(--green-text)' : 'var(--red-text)') + '">' + esc(ACAD.msg) + '</div>';
  html += '<div class="v7-note">요청을 처리하는 동안에도 중계 서버는 비밀번호를 저장하거나 기록하지 않아요.</div></div>';

  /* LMS */
  html += '<div class="v30-sep"></div>';
  html += '<div class="v7-sec"><div class="v7-h"><h2>LMS · 과제</h2><span style="font-size:11.5px;color:var(--v7sub)">' + (ACAD.lmsAt ? esc(ACAD.lmsAt) + ' 기준' : '수동 조회') + '</span></div>'
    + '<div class="v7-card" style="padding:14px 15px">'
    + '<div style="display:flex;align-items:center;justify-content:space-between;gap:10px"><div><div style="font-size:13.5px;font-weight:700">'
    + (ACAD.lms ? '미제출 과제 ' + ((ACAD.lms.pending || []).length) + '개 · 과목 ' + ((ACAD.lms.courses || []).length) + '개' : 'LMS 과제·시간표 가져오기')
    + '</div><div class="v7-note" style="padding-top:2px">' + (ACAD.lms ? '비교과·LMS 탭에서 자세히 봅니다.' : '수강 과목·미제출 과제·마감을 가져옵니다.') + '</div></div>'
    + '<button class="pill" type="button" id="acadLmsBtn"' + (ACAD.busy ? ' disabled' : '') + '>' + (ACAD.busy === 'lms' ? '불러오는 중…' : '불러오기') + '</button></div>'
    + '</div></div>';

  /* v41-16 — 사용자 #33001: 성적·장학금 상세는 '성적 · 장학금' 화면(#view-grades) 하나로 모았다.
     학사 연동 화면에는 연동 상태 요약과 [성적 · 장학금 보기] 바로가기만 두고, 같은 내용을 두 번 그리지 않는다. */
  html += '<div class="v30-sep"></div>';
  const gTot = ACAD.grades ? (ACAD.grades.total || {}) : null;
  const gRank = ACAD.grades ? v419RankOf(ACAD.grades, v419TermList(ACAD.grades)) : null;
  const gBits = [];
  if (gTot){
    if (gTot.gpa != null) gBits.push('평점 ' + v419GpaTxt(gTot.gpa));
    if (gTot.earned != null) gBits.push(v20Num(gTot.earned) + '학점');
    if (gRank) gBits.push(gRank.label + ' ' + gRank.v);
  }
  html += '<div class="v7-sec"><div class="v7-h"><h2>성적 · 장학금 · 등록금</h2>'
    + '<span style="font-size:11.5px;color:var(--v7sub)">'
    + ((ACAD.grades || ACAD.sch)
      ? (ACAD.gradesAt ? esc(ACAD.gradesAt) + ' 기준' + (ACAD.gradesCached ? ' · 기기 저장' : '') : '기기 저장')
      : '학사행정') + '</span></div>'
    + '<div class="v7-card" style="padding:14px 15px">'
    + '<div style="font-size:13.5px;font-weight:700;color:var(--v7ink)">'
    + (gBits.length ? esc(gBits.join(' · ')) : '학기별 성적표 · 장학금 수혜내역') + '</div>'
    + '<div class="v7-note" style="padding-top:3px">'
    + ((ACAD.grades || ACAD.sch || ACAD.tui) ? '학기별 성적표·장학금·등록금 내역은 ‘성적 · 장학금 · 등록금’ 화면에서 봅니다.'
                               : '학번을 연결하면 ‘성적 · 장학금 · 등록금’ 화면에서 바로 불러옵니다.') + '</div>'
    + '<div class="btnrow" style="padding-top:10px">'
    + '<button class="pill dark" type="button" data-grades-jump="1">성적 · 장학금 · 등록금 보기 ›</button></div>'
    + '</div></div>';

  /* v16 — C-1 과제 마감 D-day 알림 동의 스위치(기본 꺼짐) */
  html += '<div class="v30-sep"></div>';
  html += '<div class="v7-sec"><div class="v7-h"><h2>과제 마감 알림</h2><span style="font-size:11.5px;color:var(--v7sub)">D-1 20:00 · D-day 08:00</span></div>'
    + '<div class="v7-card" style="padding:14px 15px">'
    + '<div style="display:flex;align-items:flex-start;justify-content:space-between;gap:10px">'
    + '<div style="flex:1;min-width:0"><div style="font-size:13.5px;font-weight:700">마감 하루 전 저녁·당일 아침에 알려 드려요</div>'
    + '<div class="v7-note" style="padding-top:3px">과목명·과제명·마감 시각만 서버에 마감 다음 날까지 임시 저장하며 학번·비밀번호는 보내지 않습니다. 끄면 바로 지웁니다.</div></div>'
    + '<button type="button" class="sw' + (HW.on ? ' on' : '') + '" id="hwSw" role="switch" aria-checked="' + (HW.on ? 'true' : 'false') + '" aria-label="LMS 과제 마감 알림"' + (HW.busy ? ' disabled' : '') + '></button>'
    + '</div>'
    + (HW.on && HW.count ? '<div class="v7-note" style="padding-top:9px;color:var(--green-text);font-weight:700">서버에 등록된 과제 ' + HW.count + '개 · ' + esc(HW.at || '') + ' 동기화</div>' : '')
    + (HW.on && ACAD.lms && !HW.count ? '<div class="v7-note" style="padding-top:9px">지금은 미제출 과제가 없어 서버에 등록된 과제가 없습니다.</div>' : '')
    + (HW.on && !ACAD.lms ? '<div class="v7-note" style="padding-top:9px">LMS를 불러오면 미제출 과제가 자동으로 등록됩니다.</div>' : '')
    + (HW.msg ? '<div class="v7-note" style="padding-top:7px;color:' + (HW.msgOk ? 'var(--green-text)' : 'var(--red-text)') + '">' + esc(HW.msg) + '</div>' : '')
    + (HW.on && !ACAD.lms ? '<div class="btnrow" style="padding-top:9px"><button class="pill" type="button" id="hwSyncNow">LMS 불러오고 동기화</button></div>' : '')
    + '</div></div>';

  /* iCal 섹션은 v18에서 화면 맨 위 카드로 옮겼다(중복 제거) */

  /* 학사행정 */
  html += '<div class="v30-sep"></div>';
  html += '<div class="v7-sec"><div class="v7-h"><h2>학사행정 <span>포털 통합 SSO</span></h2></div><div class="v7-card" style="padding:14px 15px">'
    + '<div style="display:flex;align-items:center;justify-content:space-between;gap:10px"><div><div style="font-size:13.5px;font-weight:700">시간표·성적·학적(ncs)</div>'
    + '<div class="v7-note" style="padding-top:2px">포털 계정으로 통합 SSO(학사행정시스템)를 거쳐 열립니다. 학사행정 비밀번호를 따로 넣지 않습니다.</div></div>'
    + '<a class="pill dark" href="https://portal.yc.ac.kr/ezPortal/MainPage/Index" target="_blank" rel="noopener">포털 열기</a></div>'
    + '<div class="btnrow" style="padding-top:10px"><button class="pill" type="button" id="acadMtaisTest"' + (ACAD.busy ? ' disabled' : '') + '>' + (ACAD.busy === 'test' ? '확인 중…' : '포털 계정으로 연결 확인') + '</button></div>'
    + '<div class="v7-note" style="padding-top:8px">학사행정 화면은 동적 앱이라 데이터는 앱에서 직접 긁지 않고, 포털에서 [학사행정시스템]을 눌러 엽니다.</div></div></div>';

  html += '<div class="v7-note" style="padding:14px 18px 6px">공용 기기에서는 [지우기]로 학번·비밀번호를 지워 주세요.</div>';

  const el = $('#view-academic');
  el.innerHTML = html;
  el.querySelectorAll('[data-test]').forEach(function(b){ b.addEventListener('click', function(){ acadTest(b.dataset.test); }); });
  el.querySelectorAll('[data-lms-course]').forEach(function(row){
    const open = function(){ openLmsCourseSheet(row.dataset.lmsCourse); };
    row.addEventListener('click', open);
    row.addEventListener('keydown', function(ev){ if (ev.key === 'Enter' || ev.key === ' '){ ev.preventDefault(); open(); } });
  });
  const sw = el.querySelector('#acadSaveSw');
  if (sw) sw.addEventListener('click', function(){
    ACAD.saveCreds = !ACAD.saveCreds;
    const box = $('#acadSave'); if (box) box.checked = ACAD.saveCreds;
    sw.classList.toggle('on', ACAD.saveCreds);
    sw.setAttribute('aria-checked', String(ACAD.saveCreds));
    acadSave(); v7SyncAcct();
  });
  const lb = el.querySelector('#acadLmsBtn'); if (lb) lb.addEventListener('click', acadLms);
  el.querySelectorAll('[data-grades-jump]').forEach(function(b){ b.addEventListener('click', function(){ go('grades'); }); });
  const cn = el.querySelector('#acadConnect');
  if (cn) cn.addEventListener('click', function(){
    const sw2 = el.querySelector('#acadSaveSw');
    if (sw2) ACAD.saveCreds = sw2.classList.contains('on');
    const c2 = acadEnsureCreds();
    if (!c2){ ACAD.msg = '학번과 비밀번호를 입력해 주세요.'; ACAD.msgOk = false; renderAcademic(); return; }
    acadLms();
  });
  const is1 = el.querySelector('#acadIcalSave'); if (is1) is1.addEventListener('click', function(){ acadIcal(true); });
  const ig = el.querySelector('#acadIcalGet'); if (ig) ig.addEventListener('click', function(){ acadIcal(false); });
  const icl = el.querySelector('#acadIcalClear'); if (icl) icl.addEventListener('click', acadIcalClear);
  const icd = el.querySelector('#acadIcalCard');
  if (icd) icd.addEventListener('toggle', function(){ ACAD.icalOpen = icd.open; });
  const cc = el.querySelector('#acadClear'); if (cc) cc.addEventListener('click', acadClearCreds);
  const ms = el.querySelector('#acadMtaisSave'); if (ms) ms.addEventListener('click', function(){ acadMtaisSave(false); });
  const mt = el.querySelector('#acadMtaisTest'); if (mt) mt.addEventListener('click', function(){ acadMtaisSave(true); });
  /* v16 — C-1 마감 알림 스위치 */
  const hwSw = el.querySelector('#hwSw');
  if (hwSw) hwSw.addEventListener('click', function(){ hwSwitch(!HW.on); });
  const hwNow = el.querySelector('#hwSyncNow');
  if (hwNow) hwNow.addEventListener('click', function(){ acadLms(); });
}

/* ---------- 헤더 상태 ---------- */
function v7SyncAcct(){
  const chip = $('#acctChip');
  if (!chip) return;
  const on = !!ACAD.creds;
  chip.textContent = on ? '연동됨' : '학사 연동';
  chip.classList.toggle('on', on);
}
