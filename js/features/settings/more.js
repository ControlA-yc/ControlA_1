/* js/features/settings/more.js — 더보기 화면과 앱 정보 */

function renderMore(){
  const acctOn = !!ACAD.creds;
  const mealDay = v7MealToday();
  const nowMeal = v7MealNow(mealDay);
  let html = '<div class="v7" style="padding-top:18px"><div class="v7-hello">더보기</div>'
    + '<div class="v7-note" style="padding-top:4px">' + esc(clsLabel()) + ' · 2026학년도 2학기</div></div>';

  /* v21 — 더보기: 종류별 3섹션(내 학사·도서관 / 캠퍼스 생활 / 학사 정보·안내) 14개 항목 */
  html += '<div class="v7-sec">'
    + '<div class="m-sec-h">내 학사 · 도서관</div>'
    + '<div class="m-group">'
    + v7MoreRow('__idcard', '<rect x="3" y="5" width="18" height="14" rx="2"/><path d="M7 9h4M7 13h3"/><path d="M15 9v6M17 9v6M19 9v6"/>', '모바일 학생증', '도서관 게이트용 바코드 · 학번')
    + v7MoreRow('__library', '<path d="M4 5.5h6.2A2.8 2.8 0 0 1 13 8.3V19a2.2 2.2 0 0 0-2.2-2.2H4z"/><path d="M20 5.5h-6.2A2.8 2.8 0 0 0 11 8.3V19a2.2 2.2 0 0 1 2.2-2.2H20z"/>', '도서관 · 대출 현황', libMoreSub(),
        (LIB.loans && LIB.loans.summary && LIB.loans.summary.dueSoon) ? '임박' : '')
    + v7MoreRow('academic', '<path d="M12 3.5l7 3v5c0 4-3 6.4-7 7.5-4-1.1-7-3.5-7-7.5v-5z"/><path d="M9.5 11.5l2 2 3.5-4"/>', '학사 연동',
        acctOn ? '학번 ' + esc(ACAD.creds.username) + (ACAD.saveCreds ? ' · 이 기기에 저장됨' : ' · 이번 실행만') : '성적·등록금 · LMS 과제 · 뉴칼라 신청',
        acctOn ? '' : '연결 필요')
    /* v41-9 — 성적·장학금 바로 보기: 연동 화면에 들어가지 않고 이 화면을 바로 연다 */
    + v7MoreRow('__grades', '<path d="M5.5 3.5h13v17h-13z"/><path d="M9 8.5h6M9 12h6M9 15.5h3.5"/>', '성적 · 장학금 · 등록금',
        (ACAD.grades && ACAD.grades.total)
          ? '평점 ' + v419GpaTxt(ACAD.grades.total.gpa) + ' / 4.5 · 취득 ' + v20Num(ACAD.grades.total.earned || 0) + '학점 · ' + esc(ACAD.grades.total.grade || '-')
          : (acctOn ? '학기별 성적표 · 장학금 수혜내역 · 등록금 납부' : '학번을 연결하면 바로 보기'))
    + v7MoreRow('__exam', '<circle cx="12" cy="13" r="7"/><path d="M12 9.5V13l2.5 1.5M9.5 3.5h5"/>', '내 시험 D-day', v17ExamUpcoming().length ? '다가오는 시험 ' + v17ExamUpcoming().length + '과목' : '시험 날짜를 넣으면 홈에 D-day')
    + v7MoreRow('__attend', '<path d="M4 5h16v14H4z"/><path d="M8 12l3 3 5-6"/>', '출석 체크', '입실 마감 타이머 · 앱 열기')
    + '</div></div>'
    + '<div class="v30-sep"></div>'
    + '<div class="v7-sec"><div class="m-sec-h">캠퍼스 생활</div>'
    + '<div class="m-group">'
    + v7MoreRow('meal', '<path d="M4 10h16v2a6 6 0 0 1-6 6h-4a6 6 0 0 1-6-6z"/><path d="M9 7V4M13 7V4M17 7V4"/>', '학식',
        nowMeal ? '지금 ' + esc(nowMeal.name) + ' · ' + esc((nowMeal.corners[0] || {}).menu || '') : '운영 시간 · 주간 식단 · 밀케어')
    + v7MoreRow('__bus', '<rect x="5" y="4" width="14" height="13" rx="3"/><path d="M5 11h14M8.5 20v-3M15.5 20v-3"/><path d="M8.5 14.5h.01M15.5 14.5h.01"/>', '교통 · 버스', '실시간 도착 · 기차·시외버스 전체 시간표')
    + v7MoreRow('__free', '<path d="M4 20V9l8-5 8 5v11"/><path d="M9 20v-6h6v6"/><path d="M15.5 10.5l1.5 1.5 3-3"/>', '빈 강의실 찾기', '지금 수업 없는 강의실 · 전 학과 시간표 기준')
    + v7MoreRow('campus', '<path d="M4 20V8l8-4 8 4v12"/><path d="M9 20v-5h6v5M8 11h2M14 11h2"/>', '호실 안내', '건물 · 층 · 호실 검색 (L303, A405 …)')
    + v7MoreRow('__dorm', '<path d="M4 20V9l8-5 8 5v11"/><path d="M9 20v-6h6v6"/><path d="M15.5 10.5l1.5 1.5 3-3"/>', '기숙사 · 생활관', '기숙사 공지 · 학사행정 조회 · 생활수칙')
    + v7MoreRow('contacts', '<circle cx="12" cy="8" r="3.4"/><path d="M5.5 20c.6-3.6 3.3-5.6 6.5-5.6s5.9 2 6.5 5.6"/>', '연락처', '교수 45명 · 학과사무실 6곳 · 사업단 19곳')
    + '</div></div>'
    + '<div class="v30-sep"></div>'
    + '<div class="v7-sec"><div class="m-sec-h">학사 정보 · 안내</div>'
    + '<div class="m-group">'
    + v7MoreRow('__cal', '<rect x="3.5" y="5" width="17" height="15"/><path d="M3.5 10h17M8.5 5V3M15.5 5V3"/>', '학사일정', acadNextText())
    /* v39 — 홈 퀵메뉴에서 빠진 자격증·큐넷은 학사일정 바로 아래로 (찾기 쉽게) */
    + v7MoreRow('__cert', '<path d="M7 3h10v14H7z"/><path d="M9.5 7h5M9.5 10h5M9.5 13h3"/><circle cx="12" cy="19" r="2.4"/>', '자격증 · 큐넷', '기능사·산업기사 응시자격 · 2027 시험일정')
    + v7MoreRow('track', '<path d="M5 19h14M7 19V9l5-4 5 4v10"/><path d="M11 19v-5h2v5"/>', '트랙반 안내', '기업맞춤형 트랙 10개 · 실제 시간표')
    + v7MoreRow('__council', '<circle cx="9" cy="9" r="3"/><circle cx="16.5" cy="10.5" r="2.4"/><path d="M4 19c0-2.8 2.2-4.6 5-4.6s5 1.8 5 4.6"/><path d="M15 19c0-2.2 1.4-3.6 3.4-3.6 1.6 0 2.6.8 3.1 2"/>', '학생회 · 학회', '총학생회·학회협의회 참고 정보')
    + v7MoreRow('__ask', '<circle cx="12" cy="12" r="8"/><path d="M9.6 9.4a2.5 2.5 0 1 1 3.2 2.4c-.5.2-.8.6-.8 1.1v.4"/><path d="M12 16.6h.01"/>', '허니봇에게 물어보기', 'AI · 학교 공식 문서 근거로만 답변')
    + v7MoreRow('__install', '<path d="M12 4v11M8 11l4 4 4-4"/><path d="M5 19h14"/>', '앱 설치 방법', '카톡·에타에서 열었을 때 · 홈 화면 추가 3단계')
    + v7MoreRow('__notice', '<path d="M12 3.2l8.5 4.2-8.5 4.2-8.5-4.2z"/><path d="M4 12.2l8 4 8-4M4 16.4l8 4 8-4"/>', '서비스 이용 안내', '비공식 서비스 · 정보는 참고용 · 학번은 학사 연동에서')
    + v7MoreRow('__backup', '<path d="M12 4v9M8.5 9.5L12 13l3.5-3.5"/><path d="M5 16v3.5h14V16"/>', '설정 백업 · 복원', '기기 바꿀 때 학과·반 · 일정 · 시험 D-day 옮기기')
    + v7MoreRow('__about', '<circle cx="12" cy="12" r="8.5"/><path d="M12 11v5.5M12 8h.01"/>', '앱 정보 · 데이터 출처', APP_VER + ' · 공지 검색 · 설정 백업')
    + '</div></div>';

  html += v7ThemeRow();

  html += '<div class="v7-note" style="padding:6px 18px 14px">Ai 허니봇 ' + APP_VER + ' · 연암공과대학교 생활 도우미<br>'
    + ACAD_PRIVACY + '</div>';

  const el = $('#view-more');
  el.innerHTML = html;
  el.querySelectorAll('[data-thememode]').forEach(function(b){
    b.addEventListener('click', function(){
      themeApply(b.dataset.thememode);
      renderMore();
    });
  });
  el.querySelectorAll('[data-m]').forEach(function(b){
    b.addEventListener('click', function(){
      const k = b.dataset.m;
      if (k === '__cal') v7Calendar();
      else if (k === '__attend') openAttendSheet();
      else if (k === '__install') openInstallGuide();
      else if (k === '__ask') openAskSheet();
      else if (k === '__free') openFreeRooms();
      else if (k === '__bus') openBusInfo();
      else if (k === '__idcard') openStudentCard();
      else if (k === '__exam') openExamSheet();
      else if (k === '__notice') openServiceNotice(true);
      else if (k === '__about') v7About();
      else if (k === '__backup') openBackupSheet();
      else if (k === '__library') openLibrarySheet();
      else if (k === '__dorm') openDormSheet();
      else if (k === '__cert') openCertSheet();
      else if (k === '__council') openCouncilSheet();
      else if (k === '__grades') go('grades');
      else go(k);
    });
  });
}

function v7MoreRow(key, svg, title, sub, badge){
  return '<button class="m-row" type="button" data-m="' + key + '">'
    + '<span class="ic"><svg viewBox="0 0 24 24">' + svg + '</svg></span>'
    + '<span class="ct"><span class="t">' + title + '</span><span class="s">' + sub + '</span></span>'
    + (badge ? '<span class="badge">' + esc(badge) + '</span>' : '')
    + '<span class="ar">›</span></button>';
}

/* v38 — 도서관 줄의 설명: 불러온 대출이 있으면 요약, 없으면 안내 */
function libMoreSub(){
  const L = LIB.loans;
  if (L && typeof L.loansCount === 'number'){
    const parts = ['대출 중 ' + L.loansCount + '권'];
    if (L.reservationsCount) parts.push('예약 ' + L.reservationsCount + '건');
    if (L.summary && L.summary.dueSoon) parts.push('반납 임박 ' + L.summary.dueSoon + '권');
    if (L.summary && L.summary.overdue) parts.push('연체 ' + L.summary.overdue + '권');
    return parts.join(' · ');
  }
  return '도서관 공지 · 이용시간 · 내 대출';
}

function v7About(){
  let html = '<div class="v7-note" style="padding:0 0 10px">Ai 허니봇 ' + APP_VER + ' · ' + APP_DATE + ' 배포</div>'
    + '<div class="v7-card" style="padding:13px 15px;margin-bottom:10px">'
    + '<div style="font-size:12.5px;font-weight:800;color:var(--v7ink)">허니봇이 해 주는 일</div>'
    + '<div class="v7-note" style="padding-top:3px">오늘 수업·학식·공지 알림·LMS 과제 마감·비교과 신청을 한 화면에서 보여 주고, 학번을 연결하면 미제출 과제와 내 시간표까지 앱에서 바로 확인하게 해 줍니다.</div></div>'
    + '<div class="v7-card" style="padding:13px 15px;margin-bottom:10px">'
    + '<div style="font-size:12.5px;font-weight:800;color:var(--v7ink)">v41에서 바뀐 것 (1~15번)</div>'
    + '<div class="v7-note" style="padding-top:6px;line-height:1.75">' + [
        '1. 인기 질문 — 학교 문서로 답할 수 있고 서로 다른 3명 이상이 물은 질문만',
        '2. 서비스 이용 안내의 학번·비밀번호 문구를 [학사 연동] 하나로 정리',
        '3. 아이폰 출석 앱 열기 — 기본은 App Store, 단축어는 설정에서 고를 때만',
        '4. 기숙사 조회 — 기간이 아니면 정상 안내, 실패 원인 분리 · 점호·외박 열 이름',
        '5. 트랙반 모집 일정에 지난 기수 마감 자동 표기',
        '6. 공지 게시판 제목·내용 전체 검색과 [더보기]',
        '7. 설치 안내를 첫 진입 시트에서 홈 맨 위 한 줄 배너로(닫으면 14일)',
        '8. 모바일 학생증 — 다크모드에서도 흰 바탕 바코드를 처음부터 크게',
        '9. 더보기·홈에서 성적·장학금 바로 보기',
        '10. 시외버스 부산 방면을 사상(서부)·노포(동부)·동래로 구분',
        '11. 빈 강의실 — 학사일정 시험 기간이면 진행 중·다가오면 예고',
        '12. 학교 공지에서 시험 시간표를 읽어 D-day 등록(첨부 PDF·엑셀)',
        '13. 봉사시간·특별학점 진행률 표기 보완',
        '14. 기숙사 공지를 실시간 반영 — 마지막 확인 시각·원문 강조',
        '15. 기기 바꿀 때 설정 백업·복원(학과·반·일정·시험 D-day·교재 메모·화면 모드 / 학번·비밀번호 제외)'
      ].map(function(t){ return esc(t); }).join('<br>') + '</div>'
    + '</div>'
    + '<dl class="dl"><dt>시간표</dt><dd>통합정보시스템 개설강좌목록(SSU1900E) 2026-2학기 · 270건 전수 대조 <br>개인 수업시간표(SSU2420R)와도 일치 확인</dd>'
    + '<dt>기말고사 시간표</dt><dd>학교 공지 33057 「2026-2학기 기말고사 시간표 안내(강의실 제외)」(교무처 · 2026-12-01)의 첨부 .xls·.pdf — 224칸을 앱에 담았고 두 파일을 서로 대조했습니다.<br>강의실은 그 공지에 없어 ‘추후 공지’로 두며, 강의실이 든 최종 시간표가 올라오면 그 공지에서 가져옵니다.</dd>'
    + '<dt>출석</dt><dd>스마트캠퍼스(전자출결) 매뉴얼 기준 — 입실은 수업 30분 전~시작 후 45분, 출석 버튼은 수업 10분 전 오픈<br>출석 처리는 공식 앱에서만 합니다(허니봇은 시간·앱 열기만 안내)</dd>'
    + '<dt>식단</dt><dd>아워홈 밀케어(진주연암점 FA201) · 조회 시점 기준<br>밀케어는 하루 단위로 식단을 주고(Worker /api/yc/meal 은 하루·주 조회), 앱은 이 달 달력에 필요한 주(5~6주)를 받아 이어 붙입니다. 미리 올라오지 않은 날짜는 ‘미등록’으로 비워 둡니다(없는 메뉴를 만들지 않습니다).</dd>'
    + '<dt>공지</dt><dd>학교 대표 게시판 실시간(yc-honeybot-api) · 실패 시 저장분</dd>'
    + '<dt>연락처</dt><dd>학교 홈페이지 2026-11-27 수집 (교수 45·학과사무실 6·사업단 19)</dd>'
    + '<dt>호실</dt><dd>캠퍼스 안내 + 개설강좌 강의실 표기 · 호실 시트에 요일·교시·담당 교수, 교수님 시트에 이번 학기 전체 강의 시간표(개설강좌 SSU1900E + 트랙반 편성)</dd>'
    + '<dt>기숙사</dt><dd>상남숙사 사이트(snj.yc.ac.kr → mtais.yc.ac.kr:447) 공지·생활수칙 · 학교 홈페이지 기숙사 안내 · 학사행정(ncs.yc.ac.kr) 기숙사 프로그램(신청·점호/외박·상벌점·1000원의 밥상) — 2026-11-29 확인<br>기숙사 공지는 일반 대학 공지와 섞이지 않게 <b>기숙사 · 생활관</b> 코너에서만 보여 줍니다. 상남숙사 게시판(nws/noticeList.do)을 Worker 가 직접 읽어 와(10분 캐시) 새 글을 반영하고, 읽지 못하면 확인해 둔 목록을 <b>마지막 확인</b> 날짜와 함께 보여 줍니다. 새 글·변경사항은 원문 사이트에서도 확인해 주세요.</dd>'
    + '<dt>도서관</dt><dd>도서관 홈페이지(ycc4.yc.ac.kr) 공지사항·이용시간 · 나의도서관(대출·연장·예약·분실) — 2026-11-28 확인<br>공지·이용시간은 로그인 없이 읽고(15분 캐시), 내 대출은 포털 SSO(포털 상단 [도서관]과 같은 길)로 나의도서관을 읽어 반납예정일·D-day로 보여 줍니다. <b>연장·예약취소는 앱이 실행하지 않고</b> 도서관 사이트에서 하도록 안내합니다.</dd>'
    + '<dt>자격증(큐넷)</dt><dd>2027년도 국가기술자격검정 시행공고(공고 제2026-195호, 2026-11-27) 원문 PDF · 큐넷 응시자격별 안내(기능사·산업기사) · 큐넷 연간 시험일정 — 2026-11-28 확인</dd>'
    + '<dt>학생회</dt><dd>학교 홈페이지 학생자치기구 · 총학생회 사이트(ych.yc.ac.kr) — 2026-11-28 확인. 확정 전 참고용입니다.</dd>'
    + '<dt>날씨</dt><dd>Open-Meteo (진주시 가좌동 35.158/128.111) · 30분 캐시 · 기상 특보는 기상청 날씨알리미 확인</dd>'
    + '<dt>인기 검색어</dt><dd>허니봇에 들어온 질문 문장만 익명으로 세어 Top 5를 보여 줍니다(학번·이름 없음). 집계가 적으면 기본 질문을 보여 드려요.</dd>'
    + '<dt>비교과</dt><dd>뉴칼라인재양성시스템(ness.yc.ac.kr) · 계정 연동 시 실시간</dd>'
    + '<dt>마일리지</dt><dd>뉴칼라 경력 마일리지 현황(역량개발 &gt; 역량수행 &gt; 마일리지 현황) · 학사 연동 시 조회<br>누적·이번 학기·학과/학년 최대 점수만 보여 주고 신청·변경은 뉴칼라에서 합니다(이름·학번은 받지 않음)</dd>'
    + '<dt>특별학점</dt><dd>뉴칼라 역량포트폴리오(역량개발 &gt; 역량포트폴리오)의 사회봉사 시간·진로탐색특강 수료 횟수 · 학사 연동 시 조회<br>봉사 24시간 이상 1학점, 진로탐색특강 7회 이상 1학점 기준으로 진행률만 보여 줍니다(신청·인정은 학교에서)</dd>'
    + '<dt>화면 모드</dt><dd>아이폰·갤럭시의 다크모드를 따라가고, 더보기 → 화면 모드에서 시스템·라이트·다크를 직접 고를 수 있습니다(기기에만 저장).</dd>'
    + '<dt>AI 질문</dt><dd>Cloudflare Workers AI(llama-3.1-8b) — 학교 공지·학사일정·교통·연락처·트랙반 안내에서 찾은 근거만 넣어 요약<br>질문의 고유한 말(PLC기초 같은 과목·영문·숫자)이 근거에 없으면 찾지 못했다고 답하고, 답에 나온 장소·호실·날짜·전화번호가 근거 문자열에 없으면 AI 답을 버리고 원문 문장으로 보여 줍니다. 내 시간표 과목은 앱이 먼저 답합니다(내 성적·등록금 같은 개인 정보는 AI로 보내지 않습니다)</dd>'
    + '<dt>학사일정</dt><dd>학교 홈페이지 학사일정(www.yc.ac.kr/www/scheduleList.do) · 통합정보시스템(portal.yc.ac.kr) 학사일정 · 교무처 공지 33020(“2027학년도 1학기 복학신청기간 및 방법안내”, 2026-11-24) — 2026-11-27 확인<br>2026-2학기 나머지(수업 종료일·기말고사 12.16~12.22·성적 열람·이의신청 등)와 2027-1학기 공지된 일정(복학신청·수강신청·개강)만 넣었습니다. 2027-1학기 기말고사·성적·종강은 아직 공지 전이라 넣지 않았습니다.</dd>'
    + '<dt>과제 알림</dt><dd>동의한 경우에만 과목명·과제명·마감·LMS 링크를 서버에 마감 다음 날까지 저장(KV TTL) · 학번·비밀번호는 전송하지 않음<br>마감 하루 전 저녁(KST 20:00)·당일 아침(08:00)에 앱 푸시</dd>'
    + '<dt>빈 강의실</dt><dd>개설강좌 시간표(전 학과 34개 반 + 전공심화 2개)에서 수업이 없는 교시를 계산한 추정 · 트랙반·보강·특강·시험 미반영<br>학사일정 원문에 들어온 중간·기말고사(보강) 기간에는 화면 맨 위에 <b>진행 중</b> 안내를, 14일 안으로 다가오면 예고를 띄웁니다. 기간·출처는 학사일정 그대로이고 목록 계산은 바꾸지 않습니다</dd>'
    + '<dt>교통</dt><dd>진주시 버스정보(getBstaArrival) 실시간 도착 45초 캐시 · 코레일 여객열차 운행계획 · 국토교통부 TAGO 시외버스정보 15분 캐시<br>학교 홈페이지 ‘찾아오시는 길’ 2026-11-27 확인 · 시외버스 진주 출발 배차는 TAGO 미제공이라 터미널 공개 자료 요약과 예매 링크를 함께 보여 줍니다</dd>'
    + '<dt>시험 D-day</dt><dd>학생이 직접 넣은 날짜만 이 기기(localStorage)에 저장 · 서버 전송·알림 없음<br>학교 기말고사 기간은 학사일정 원문(출처·확인일 표기)을 카드 위에 함께 보여 줍니다</dd>'
    + '<dt>시험 시간표 공지 가져오기</dt><dd>공지 제목에 시험(중간·기말·시험·고사)과 시간표가 함께 있는 글을 알아보고, 첨부파일(.pdf·.xlsx·.csv)을 읽어 <b>내 시간표 과목</b>과 맞는 날짜·교시·강의실만 보여 준 뒤 고른 과목만 등록합니다(저장 전 미리보기 · 직접 입력한 날짜는 기본으로 그대로 둠).<br>첨부파일은 학교(yc.ac.kr) 공지 내려받기 주소만 허니봇 서버(<code>/api/notices/file</code>)가 저장 없이 그대로 전달하고, 해석은 이 기기에서 합니다. 공지가 아직 없으면 일정을 지어내지 않고 <b>공지가 없다</b>고 안내합니다</dd>'
    + '<dt>시험 시간표 파일</dt><dd>엑셀(.xlsx·.csv)과 PDF(.pdf)를 <b>이 기기 안에서만</b> 읽어 과목·날짜·교시·강의실을 채웁니다. PDF 해석은 pdf.js 2.16.105(Apache-2.0, vendor/pdfjs)로 앱에 함께 들어 있어 오프라인에서도 동작하고, 직접 고른 파일은 어디에도 보내지 않습니다</dd></dl>'
    + '<div class="sect-h" style="padding:14px 0 6px"><h2>앱 설치</h2><span class="sub">홈 화면에 추가</span></div>'
    + '<div class="v7-card" style="padding:12px 14px"><div class="v7-note" style="padding:0">아이폰은 Safari에서 열고 <b>공유 → 홈 화면에 추가</b>, 안드로이드는 Chrome에서 <b>메뉴 → 앱 설치</b>를 누르면 주소창 없이 전체 화면으로 열립니다. 홈 화면에 추가해야 앱 푸시 알림도 받을 수 있어요.</div></div>'
    + '<div class="note">연동하지 않아도 시간표·학식·공지·연락처·호실은 그대로 쓸 수 있습니다.</div>'
    + v7EnvHTML();
  openSheet('앱 정보 · 데이터 출처', html);
  const btn = $('#envCopy');
  if (btn) btn.addEventListener('click', function(){
    const pre = $('#envPre');
    copyText(pre ? pre.textContent : '', btn);
  });
}
