/* js/features/programs/panels.js — 뉴칼라·LMS 패널과 비교과 신청 시트 */

function v7NessPanel(){
  let html = '';
  V7_NESS = null;
  html += v7MileageCard();
  html += '<div class="v30-sep"></div>';
  html += v7SpecialCreditCard();
  html += '<div class="v30-sep"></div>';
  if (!ACAD.creds){
    /* v18 — 학사 연동 버튼은 위 마일리지 카드에 하나만 둔다(중복 버튼 제거), 여기서는 무엇이 열리는지만 알린다 */
    html += '<div class="v7"><div class="v7-card" style="padding:14px 15px">'
      + '<div style="font-size:13.5px;font-weight:700">뉴칼라 비교과 · LMS 과제</div>'
      + '<div class="v7-note" style="padding-top:4px">학사 연동을 하면 모집중 프로그램·내 신청 내역·마일리지·신청기간이 여기에 뜨고, 확인 시트를 거쳐 앱에서 바로 신청까지 됩니다. LMS 수강 과목과 미제출 과제도 함께 가져옵니다.</div>'
      + '</div></div>';
    return html;
  }
  if (!ACAD.ness && !ACAD.busy && !V7S.nessTried){ V7S.nessTried = true; setTimeout(function(){ acadNess('all'); }, 30); }
  html += '<div class="v7"><div class="seg-line" style="padding-top:0">'
    + '<button type="button" data-ness="open" class="' + (V7S.nessView === 'open' ? 'on' : '') + '">모집중</button>'
    + '<button type="button" data-ness="all" class="' + (V7S.nessView === 'all' ? 'on' : '') + '">전체</button>'
    + '<button type="button" data-ness="my" class="' + (V7S.nessView === 'my' ? 'on' : '') + '">내 신청</button>'
    + '<button type="button" id="nessRefresh" class="' + (ACAD.busy === 'ness' ? 'on' : '') + '">새로고침</button>'
    + '</div>';

  if (ACAD.msg && ACAD.msgKind === 'ness'){
    html += '<div class="v7-note" style="color:' + (ACAD.msgOk ? 'var(--green-text)' : 'var(--red-text)') + '">' + esc(ACAD.msg) + '</div>';
  }

  /* v11: 탭마다 필요한 목록을 메모리에서 고른다 — '내 신청'은 d.my.programs, 모집중·전체는 전체 목록 */
  const base = nessList(V7S.nessView);
  if (!base){
    html += '<div class="v7-card" style="margin-top:12px"><div class="v7-empty">'
      + (ACAD.busy === 'ness' ? '뉴칼라에서 프로그램을 불러오는 중…'
          : (ACAD.ness && ACAD.ness.programs ? '이 탭의 목록을 아직 받지 않았습니다.' : '뉴칼라 프로그램을 아직 불러오지 않았습니다.')
            + '<div style="margin-top:10px"><button class="pill dark" type="button" id="nessLoad">뉴칼라에서 불러오기</button></div>')
      + '</div></div>';
    html += '</div>';
    return html;
  }

  let list = base.slice();
  if (V7S.nessView === 'open') list = list.filter(p => p.canApply && (!p.applyTo || daysUntil(p.applyTo) >= 0));
  list.sort(function(a, b){
    const da = a.applyTo ? daysUntil(a.applyTo) : 999, db = b.applyTo ? daysUntil(b.applyTo) : 999;
    const oa = (a.canApply && !nessApplied(a)) ? 0 : 1, ob = (b.canApply && !nessApplied(b)) ? 0 : 1;
    return oa - ob || da - db;
  });

  const myCount = (ACAD.myApps && ACAD.myApps.length) || (ACAD.ness.my && ACAD.ness.my.total) || 0;
  html += '<div class="v7-note">' + (V7S.nessView === 'my' ? '내 신청 · ' : (V7S.nessView === 'open' ? '모집중 · ' : '전체 프로그램 · ')) + list.length + '건'
    + (V7S.nessView !== 'my' ? ' · 내 신청 ' + myCount + '건' : '')
    + (ACAD.myAt ? ' (' + esc(ACAD.myAt) + ' 기준)' : '') + '</div></div>';

  html += '<div class="v7">';
  if (!list.length){
    html += '<div class="v7-card"><div class="v7-empty">' + (V7S.nessView === 'open' ? '지금 신청할 수 있는 프로그램이 없습니다.' : V7S.nessView === 'my' ? '내 신청 내역이 없습니다.' : '표시할 프로그램이 없습니다.') + '</div></div>';
  }
  V7_NESS = list;
  list.forEach(function(p, i){
    const idx = i;
    const done = nessApplied(p);
    const open = !done && p.canApply && (!p.applyTo || daysUntil(p.applyTo) >= 0);
    const n = p.applyTo ? daysUntil(p.applyTo) : null;
    html += '<div class="pgm' + (done ? ' done' : '') + '"><div class="top"><div class="t">' + esc(p.title) + '</div>'
      + (done
          ? '<span class="st done">신청완료</span>'
          : '<span class="st' + (open ? ' open' : '') + '">' + (open ? (n != null && n <= 3 ? '마감임박' : '모집중') : esc(p.status || '마감')) + '</span>') + '</div>'
      + '<div class="m"><span>신청 <b>' + fmtDate(p.applyFrom) + '~' + fmtDate(p.applyTo) + '</b></span>'
      + (p.mileage ? '<span>마일리지 <b>' + esc(p.mileage) + '점</b></span>' : '')
      + (p.eduFrom ? '<span>교육 ' + fmtDate(p.eduFrom) + '~' + fmtDate(p.eduTo) + '</span>' : '') + '</div>'
      + (done ? '<div class="m"><span>내 신청 <b>' + esc(done.status || '신청완료') + '</b></span>'
          + (done.cancelable ? '<span>취소 가능</span>' : (done.certified ? '<span>이수 완료</span>' : '')) + '</div>' : '')
      + '<div class="acts">'
      + '<button class="pill ghost" type="button" data-detail="' + idx + '">상세</button>'
      + (done
          ? '<span class="pill done-pill">신청완료</span>'
          : (open ? '<button class="pill dark" type="button" data-apply="' + idx + '">바로 신청</button>'
                  : (p.detailUrl ? '<a class="pill ghost" href="' + esc(p.detailUrl) + '" target="_blank" rel="noopener">뉴칼라에서 보기</a>' : '')))
      + '</div></div>';
  });
  html += '</div>';

  html += '<div class="v7-note" style="padding:10px 18px 14px">뉴칼라(ness.yc.ac.kr)는 계정당 동시 접속 1개만 허용합니다. '
    + '앱에서 조회하는 순간 다른 기기의 뉴칼라 세션이 끊길 수 있으니, PC에서 뉴칼라를 쓰는 중에는 새로고침을 미뤄 주세요.<br>'
    + '신청은 확인 시트(휴대폰 번호)를 거쳐 전송되며, 첨부파일이 필요한 프로그램은 뉴칼라에서 내야 합니다.</div>';
  return html;
}

function v7ProgramSheet(p){
  const done = nessApplied(p);
  const body = '<div style="font-size:15px;font-weight:800;line-height:1.4">' + esc(p.title) + '</div>'
    + '<dl class="dl" style="margin:10px 0 4px">'
    + '<dt>신청기간</dt><dd>' + fmtDate(p.applyFrom) + ' ~ ' + fmtDate(p.applyTo) + '</dd>'
    + '<dt>교육기간</dt><dd>' + (p.eduFrom ? fmtDate(p.eduFrom) + ' ~ ' + fmtDate(p.eduTo) : '공고 참고') + '</dd>'
    + '<dt>마일리지</dt><dd>' + (p.mileage ? esc(p.mileage) + '점' : '없음') + '</dd>'
    + '<dt>핵심역량</dt><dd>' + esc((p.coreCompetency || []).join(' ') || '-') + '</dd>'
    + '<dt>상태</dt><dd>' + (done ? '신청완료' : esc(p.status || '-')) + (done ? (done.cancelable ? ' · 취소 가능' : (done.certified ? ' · 이수 완료' : '')) : (p.canApply ? ' · 신청 가능' : '')) + '</dd>'
    + '</dl>'
    + '<div class="btnrow">'
    + (done ? '<span class="pill done-pill">신청완료</span>'
            : (p.canApply ? '<button class="pill dark" type="button" id="pApply">바로 신청</button>' : ''))
    + '<a class="pill" href="' + esc(p.detailUrl || 'https://ness.yc.ac.kr/') + '" target="_blank" rel="noopener">뉴칼라에서 보기</a>'
    + '</div>';
  openSheet('비교과 상세', body);
  const b = $('#pApply'); if (b) b.addEventListener('click', function(){ closeSheet(); openNessApply(p); });
}

function v7LmsPanel(){
  const d = ACAD.lms;
  let html = '<div class="v7">';
  if (!ACAD.creds){
    html += '<div class="v7-card" style="padding:14px 15px"><div style="font-size:13.5px;font-weight:700">LMS 수강 과목 · 미제출 과제</div>'
      + '<div class="v7-note" style="padding-top:4px">학사 연동을 하면 수강 과목, 미제출 과제, 마감일, 제출 여부를 이 앱에서 바로 봅니다. 사이트에 따로 들어갈 필요가 없습니다. ' + ACAD_PRIVACY + '</div>'
      + '<div style="margin-top:12px"><button class="pill dark" type="button" data-go="academic">학사 연동하기</button></div></div></div>';
    return html;
  }
  html += '<div class="v7-h" style="padding:4px 2px 6px"><h2>LMS <span>' + (ACAD.lmsAt ? esc(ACAD.lmsAt) + ' 기준' : '수동 조회') + '</span></h2>'
    + '<button class="more" type="button" id="llmsRefresh">' + (ACAD.busy === 'lms' ? '불러오는 중…' : '새로고침') + '</button></div>';
  if (ACAD.msg && ACAD.msgKind === 'lms') html += '<div class="v7-note" style="color:' + (ACAD.msgOk ? 'var(--green-text)' : 'var(--red-text)') + '">' + esc(ACAD.msg) + '</div>';

  if (!d){
    html += '<div class="v7-card" style="margin-top:8px"><div class="v7-empty">LMS를 아직 불러오지 않았습니다.'
      + '<div style="margin-top:10px"><button class="pill dark" type="button" id="llmsLoad">LMS에서 불러오기</button></div></div></div>'
      + '<div class="v7-note">비밀번호 없이 LMS 캘린더(iCal) 주소만으로 마감을 받는 방법은 학사 연동 화면에 있습니다.</div></div>';
    return html;
  }

  const pend = (d.pending || []).slice().sort((a, b) => String(a.due || '').localeCompare(String(b.due || '')));
  html += '<div class="v7-h" style="padding:14px 2px 6px"><h2>미제출 과제 <span>' + pend.length + '개</span></h2></div>';
  html += '<div class="lms-c">';
  if (!pend.length){
    html += '<div class="v7-empty">미제출 과제가 없습니다.</div>';
  }
  pend.forEach(function(a){
    const n = a.due ? daysUntil(dateOnly(a.due)) : null;
    html += '<div class="lms-row"><div class="ct"><div class="t">' + esc(a.title || '과제') + '</div>'
      + '<div class="s">' + esc(a.course || '') + (a.dueText ? ' · ' + esc(a.dueText) + ' 마감' : '') + '</div></div>'
      + (n != null ? '<span class="dday' + (n <= 1 ? ' hot' : '') + '">' + (n < 0 ? '마감' : n === 0 ? 'D-day' : 'D-' + n) + '</span>' : '')
      + (a.url ? '<a class="pill" style="height:30px;padding:0 10px;font-size:11.5px" href="' + esc(a.url) + '" target="_blank" rel="noopener">열기</a>' : '')
      + '</div>';
  });
  html += '</div>';

  const courses = d.courses || [];
  html += '<div class="v7-h" style="padding:12px 2px 6px"><h2>수강 과목 <span>' + courses.length + '개</span></h2></div><div class="lms-c">';
  if (!courses.length) html += '<div class="v7-empty">수강 과목이 없습니다.</div>';
  courses.forEach(function(c){
    /* v35 — 누르면 그 강좌의 과제·공지사항·자료실(바텀시트) */
    const slots = (c.slots || []).map(s => s.day + ' ' + s.start + '~' + s.end).join(' · ');
    html += '<div class="lms-row lmsc-open" data-lms-course="' + esc(String(c.id)) + '" role="button" tabindex="0" aria-label="' + esc((c.shortName || c.name) + ' 과제·공지사항·자료실 보기') + '">'
      + '<div class="ct"><div class="t">' + esc(c.shortName || ttSpaced(c.name)) + '</div>'
      + '<div class="s">' + esc(c.professor || '') + (slots ? ' · ' + esc(slots) : '') + (c.kind ? ' · ' + esc(c.kind) : '') + '</div></div>'
      + '<div class="arr" style="flex:none;color:var(--v7sub);font-size:16px">›</div></div>';
  });
  html += '</div>';
  html += '<div class="v7-note">과제 마감·제출 여부는 LMS 강좌별 과제 화면에서 가져옵니다. 제출은 LMS에서 해야 합니다.</div></div>';
  return html;
}
