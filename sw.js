/* Ai 허니봇 서비스워커 v48 (2026-12-01 — 홈 시험 D-day 카드를 날짜별 묶음으로: '기말고사 12.16~12.22' 배지 + 날짜 머리마다 D-day 한 번 + '1교시 09:00 · 과목' 컴팩트 1줄로 내 반 시험 9칸을 카드 안에서 한눈에, 캐시 키 v48)
   - v46: 성적 화면의 '누계 학과 석차'(위)·'학기 석차'(아래) 라벨 분리와 모수 안내
   - v45: '이 기기에 저장' 시 비밀번호 대신 서버 열쇠로 잠근 토큰만 저장, 90일 만료
   - v44: 설정 백업 복원으로 들어온 관심 공지 키워드·출석 앱 링크가 스크립트로 실행되던 문제 수정
   - v43: 라이트 모드 전화 걸기 단추 수정 — `.sb a[href^="tel:"]` 규칙에서 .btn·.pill 제외
   - v42: 배포본에서 개인정보 파일을 빼고(README·data·refs·tools 미배포) 중계 주소를 같은 출처 /w 프록시로 옮겼다.
   - v41 요약(1~15번, 2026-11-29): ① 인기 질문은 학교 문서 근거·서로 다른 3명 이상만 ② 이용 안내의 학번·비밀번호 문구 정리
          ③ 아이폰 출석 앱 기본 App Store ④ 기숙사 조회 기간·실패 안내 분리(+점호·외박 열) ⑤ 트랙반 마감 표기
          ⑥ 공지 전체 검색·더보기 ⑦ 설치 안내를 홈 위 한 줄 배너로(닫으면 14일) ⑧ 학생증 다크모드 바코드·[밝게 보기]
          ⑨ 성적·장학금 바로 보기 ⑩ 시외버스 부산 사상·노포·동래 구분 ⑪ 빈 강의실 시험 기간 안내
          ⑫ 공지 시험 시간표 D-day 자동 등록 ⑬ 봉사시간·특별학점 보완 ⑭ 기숙사 공지 실시간·마지막 확인
          ⑮ 더보기 › 설정 백업·복원(학과·반·시간표 수정·개인 일정·시험 D-day·교재 메모·화면 모드 / 학번·비밀번호 제외).
          캐시는 v41 하나로 갈아탄다(키를 올리면 옛 v40 캐시는 activate에서 지운다).
   - v41-7: **홈 화면에 추가 안내를 시트 대신 홈 맨 위 한 줄 배너로** — 첫 진입에 화면을 덮던 설치 안내 시트를 없애고,
          아이폰 Safari=공유→홈 화면에 추가 · 안드로이드 Chrome=설치 버튼 · 카톡·에타=브라우저로 열기 안내를 배너에서만 보여 준다.
          닫으면 14일 동안 다시 안 띄우고, 홈 화면 앱(standalone)에서는 절대 띄우지 않는다. 설치 도우미는 네트워크 우선으로 받는다.
   - v37: **사용자 요청 2건**(#29970 · #29990) — ① LMS 수강 과목 → 자료실 파일의 [열기]·[↓]가 LMS 로그인 화면을
          새 창으로 열지 않고 Worker(POST /api/yc/lms/file, 1.21.0)에서 파일 바이트를 받아 옵니다. PDF·이미지·글은
          새 창에서 바로 열고 PPTX·HWP·DOCX·ZIP 은 파일명을 붙여 내려받으며, 버튼에 '받는 중…' 을 표시합니다.
          ② 라이트 모드에서 흐리던 칸 구분 — 퀵메뉴 아이콘 타일·내 캠퍼스 요약 2칸·주간 미니 시간표 5일·날씨 칩·
          카드·입력 박스에 1px 경계(#e2e8f0)와 흰 면을 주어 다크처럼 또렷하게(다크 색감은 그대로).
   - v36: **사용자 요청 4건**(#29761 · #29804 · #29779 · #29815) — ① 과목별 교재를 앱 기본 데이터로 내장
          (2026-11-28 LMS 강의계획서 9과목 교재)해 로그인·불러오기 전에도 과목을 누르면 바로 보이게,
          ② LMS를 불러오면 교재·강좌 상세(과제·공지·자료실)를 뒤에서 자동으로 받아 기기에 저장하고,
          과목을 누르면 캐시로 바로 열며 10분이 지났을 때·[새로고침]에만 갱신, ③ 기숙사 생활안내 등
          긴 나열을 글머리 목록으로 정리하고 안내 글의 단어 중간 끊김(keep-all) 제거,
          ④ 수강 과목 목록 카드가 통째로 눌리던 모션을 누른 한 줄에만 적용.
   - v35: **사용자 요청 4건**(#29470 · #29540) — ① 교수님 이름이 'ㄱㅣㅁㅌㅐㄱㅅㅜ'로 찍히던 한글 자모 분리 수정
          (연락처·공지·호실 검색창을 다시 그리지 않고 결과 목록만 갱신), ② LMS 수강 과목을 누르면 그 강좌의
          과제·공지사항·자료실을 앱 안에서 보기(Worker 1.20.0 /api/yc/lms/course), ③ 연암 출석 앱이 자동으로
          열리지 않을 때 App Store·단축어 안내와 실행 방법(단축어 이름·앱 스킴) 바꾸기, ④ 과목별 교재 —
          강의계획서 주교재·참고교재를 불러오고 직접 추가·수정·삭제(이 기기 저장).
   - v34: **시험 일정 파일에 PDF 지원** — 사용자 #29391 "시험 일정 파일 등록할때 pdf도 가능하게 해줘 / 엑셀이랑 pdf".
          파일 선택이 .pdf 도 받고, pdf.js(로컬 vendor/pdfjs · 설치 때 캐시)로 글자 조각과 좌표를 읽어
          ① 학과·반별 격자 형식(날짜 열 + 교시 칸 + 반 행) → 칸의 날짜·시작 교시·강의실,
          ② 목록·줄글 형식('과목 날짜 3교시 A201') → 줄에서 날짜·교시·강의실을 뽑아 내 시간표 과목과 맞춘다.
          스캔 PDF(글자 없음)·암호 PDF는 안내 문구로 알린다. 엑셀은 .xlsx 에 더해 .csv,
          표를 HTML로 저장한 .xls 까지 읽는다(구형 바이너리 .xls 는 .xlsx로 저장 안내).
          파일은 이 기기 안에서만 읽고 서버로 보내지 않는다. 시험 날짜는 파일의 날짜(6/17)를
          오늘과 가장 가까운 해로 붙여 넣는다.
   - v33: **개인 일정 블록을 전공 과목 블록과 같은 파스텔로 통일** — 사용자: "국가근로칸에 아직 줄이 그어져 있는데
          다른 과목과 다르게 표현됨, 다른 전공수업이랑 비슷하게". ① 시간표 .tt.tt2 .cell.pers .blk 의 왼쪽 세로 포인트 선
          (::before)과 왼쪽 들여쓰기(padding-left)를 없애고 일반 과목 블록과 같은 radius·padding 으로 맞춤
          ② 회색 배경 대신 종류별 파스텔 배경 + 대비 좋은 글자색(국가근로 민트 · 동아리 인디고 · 알바 앰버 · 개인 로즈,
          라이트·다크 각각 토큰 --pers* bg/ink) ③ 홈 미니 시간표 .b.p 도 같은 파스텔 알약(선 없음·가운데 정렬)
          ④ 범례 견본도 선 없는 네 칸 파스텔 박스.
          **트랙반 겹쳐 보기**도 같은 문제 — 옛 `.tt .cell.trk`(베이지 배경 + inset 2px 왼쪽 선)이 새 격자에 걸려
          바깥 칸에 면과 세로줄이 한 줄 더 그려졌다. 바깥 칸은 비우고 블록 안쪽 1px 호박 테두리 한 겹으로만 표시.
          **과목명 띄어쓰기·줄바꿈**(사용자 #29354) — 학교 데이터의 붙여 쓴 과목명('냉장고구동원리')을 화면에서만
          띄어 쓰고(표시 전용 맵, 원본 문자열·과목 ID·색 매칭은 그대로), keep-all + 긴 단어 글자 축소로
          '교류회로이 / 론' 처럼 음절 중간에서 끊기지 않게. 홈 미니 알약도 단어 단위로 표시. 기능·데이터·Worker 변경 없음.
   - v32: **시간표·홈 미니 시간표의 개인 일정 블록 깨짐 긴급 수정** — 국가근로(수 1~3교시·금 5~9교시)처럼
          개인 일정을 넣으면 둥근 카드에 이중 배경 + 이중 세로선이 겹치고, 모서리가 초승달 뿔처럼 말려
          삐져나오던 문제. ① 바깥 .cell(.tt.tt2 .cell.pers/.club/.part)의 background·box-shadow 를 없애
          위쪽 .tt .cell.pers 규칙이 이중으로 그리지 않게 하고 ② 포인트 선은 둥근 카드 안쪽 ::before
          (width 3px, overflow:hidden 로 모서리에 맞춰 잘림) 하나로만 그린다. 홈 미니 시간표 .b.p 도 같은 방식.
   - v31: **전체 탭을 홈(v30)과 같은 에브리타임 톤으로 통일** — 시간표·비교과·LMS·공지·더보기와 서브화면
          (학식·버스·기숙사·자격증·내정보·학생증·연락처). 중첩 테두리 카드를 걷어 내고 8px 섹션 구분선 + 부드러운 위젯 박스 +
          1단 목록으로 정리. 시간표는 회색 격자 대신 **과목마다 다른 파스텔 블록**(홈 미니 시간표와 같은 색, 8색)이고
          개인 일정은 회색+포인트 선, 트랙반은 같은 톤에 테두리. 공지는 홈 '주요 공지'와 같은 코랄 D-day 배지 한 줄 목록.
          라이트·다크 양쪽 유지, 기존 기능·기기 캐시 그대로.
   - v30: 홈 화면을 **에브리타임 스타일(2안)** 로 — 6개 둥근 아이콘 퀵메뉴 · '내 캠퍼스 요약' 2단 위젯
   - v30: 홈 화면을 **에브리타임 스타일(2안)** 로 — 6개 둥근 아이콘 퀵메뉴 · '내 캠퍼스 요약' 2단 위젯
          (다음·지금 수업 / 과제 D-day·마일리지) · 주간 파스텔 미니 시간표 · 주요 공지·오늘 학식 1단 목록 + 8px 구분선.
          **라이트에서 안 보이던 부분 수정** — #mileageTerm(학기 select)이 흰 빈 칸으로 보이던 문제: 빈 학기 값 제거(filter)
          + 모든 select·input의 글자색을 색 토큰으로 고정(라이트·다크 양쪽).
          **불러오기 속도** — 학사 조회 결과(마일리지·특별학점·성적·장학금·LMS·비교과·기숙사 상벌점)를 기기에 저장(yc.acad.cache.v1)해
          앱을 다시 열거나 탭을 옴길 때 0초에 보여 주고, 새로고침을 눌렀을 때만 새로 받는다.
          마일리지·특별학점은 한 번의 로그인(/api/yc/ness/overview)으로 함께 새로고침. Worker 1.19.0.
   - v29: 첫 실행 '서비스 이용 안내'(비공식 서비스·참고용·개인정보 주의, 확인 전까지 매번 · 더보기에서 다시 보기) ·
          버튼·카드 눌림 피드백(scale·배경·키보드 전용 초점 링) ·
          기숙사 상벌점에 점수(sco)·일자(eventDt)·누적 요약(상점/벌점/이번 학기, -10점 입사 제한) 표시 ·
          뉴칼라 비교과 탭 '특별학점 현황' 카드(사회봉사 24시간·진로탐색특강 7회 이상 각 1학점, 진행률·내역) ·
          아이폰·갤럭시 다크모드 대응(색 토큰 + prefers-color-scheme + 더보기 → 화면 모드 직접 전환). Worker 1.18.0.
   - v28: 첫 방문 홈이 '예시 시간표'임을 밝히고(내 학과·반 선택 버튼) · 학과·반 선택창 위에 알림 안내가 겹치지 않게
          미루고 초점을 돌려줌 · 공지 날짜를 신청 마감/운영 종료/원문 확인으로 구분 · 학식 카드 상태(확인 중·휴무·메뉴 미등록·실패)
          · 과제 카드 학사 연동 시작 버튼과 조회 상태 구분. Worker 1.17.0(deadlineKind).
   - v27: 마일리지 카드 정리 — 영역별 막대(창의·도전·배려·전문·인성·AI·글로벌·취업/진로/상담·교과)를 빼고
          누적 마일리지·이번 학기·학과최대·학년최대 4개 점수만 보여 줍니다. 뉴칼라 마일리지 조회는 조각 POST 에
          form1(__VIEWSTATE) 본문을 실어 보내 카드 점수가 비지 않게 고쳤습니다(Worker 1.15.0).
   - v26: 교통·버스 '진주 출발 시간표' 날짜 선택 확장 — 오늘·내일·모레 + 6일 뒤까지 칩, 직접 고르는 날짜(최대 60일).
          고른 날짜로 조회하고 표 위에 기준 날짜를 표시. 지난 시각 흐림은 오늘일 때만, 내일 이후는 첫차부터 전부.
   - v25: 시외버스 **전체 출발 시간표를 표로** 정리(출발·도착·등급·요금·소요, 35개 방면 · 진주시외버스터미널 출발 기준)
          · 뉴칼라 마일리지 실패 이유를 구분(session_lost·csrf_blocked·page_unknown·parse_failed)하고 새 로그인으로 한 번 재시도 (Worker 1.13.0)
   - v24: 자격증·큐넷 2027 시험일정을 회차·구분·접수·시험·발표 표로 정리 · 학식 화면에 오늘의 식단 큰 카드와 한 달(월간) 달력 ·
          기숙사 코너 정리(상남숙사 구성 박스 삭제, 기숙사 공지는 공지 탭에서 빼고 기숙사 코너 전용 섹션으로)
   - v23: 호실 시간표(요일·교시·담당 교수) · 교수별 이번 학기 강의 시간표 · 기숙사(상남숙사 공지·학사행정 기숙사) ·
          큐넷 응시자격·2027 시험일정 · 학생회 참고 · 홈 날씨(진주 가좌동)·인사말 다양화 · 허니봇 인기 검색어 Top 5 ·
          교통 도착지 초성 필터·확장 · 홈 상단 마스코트 아이콘 (Worker 1.12.0)
   - v22: 내 시간표 과목 질문은 앱이 먼저 답 · Worker v1.10.0 근거 검사(고유어·답변 사실 확인) ·
          학사일정 채우기(기말고사 12.16~12.22·2027-1 복학/수강신청/개강) · 학생증은 로그인 확인 뒤에만 ·
          안내 카드 하루 1개 · 열차 '오늘' 지난 편 접기
   - v19: 더보기 → 교통·버스 개편 — 학교 앞 실시간 버스 도착(47015/47016) · 진주역 출발 기차 시간표 ·
          진주터미널 시외버스 배차(참고 요약) + 코레일·시외버스·고속버스 예매 바로가기 (Worker 1.8.0)
   - v40: **사용자 요청 2건**(#30639 · #30640) — ① 홈 중복 정리: 내 캠퍼스 요약 오른쪽 과제 카드가 첫 미제출 과제의
          과목·과제명을 보여 주고(안 불러왔거나 실패하면 그 카드를 눌러 바로 불러옴), 아래에 따로 있던 '과제' 섹션은 없앤다.
          홈 '주요 공지'는 조교·교직원 채용 공고를 뒤로 미루고 학사·장학·비교과·특강·모집 위주 4건(공지 탭 전체 목록은 그대로).
          ② 시간표 탭 중복 정리: '수업 목록'(간을 탭하면 열리는 과목 상세와 중복)과 'LMS 개인 수강 시간표' 섹션 삭제.
          Worker 1.23.0 — 도서관 대출 이력 머리글 줄 수정(thead 2행에서 제목 줄을 머리글로 읽어 서명에 '일반'이 나오던 문제),
          이력 조회는 GET(StartDt·EndDt·Page)·POST 둘 다 보내 행이 많은 쪽을 쓰고 반납일은 시각까지 남긴다.
   - v39: 홈 퀵메뉴 6번째를 자격증 → 도서관(도서관 시트 바로 열기) · 내 캠퍼스 요약 아래 '학교 주요 일정'(다가오는 3건 D-day)
          · 도서관 시트 대출 이력 기간 칩(30·120·365일)과 기간별 총 대출 권수 · 더보기 자격증·큐넷은 학사일정 바로 아래로
   - v38: 도서관 — 공지 탭 '도서관' 갈래 · 더보기 [도서관 · 대출 현황] 시트(대출·예약·분실·이력 / 도서관 공지 / 이용시간). Worker 1.22.0(/api/yc/library/info·loans)
   - v18: 학사 연동 맨 위 '비밀번호 없이 시작하기(iCal)' · 비교과 탭 '내 마일리지 현황'(뉴칼라 경력 마일리지, Worker 1.7.0)
   - v17: 빈 강의실 찾기 · 교통·버스 안내 · 내 시험 D-day(기기 저장) · AI 질문에 앱 안 정보 먼저(모두 index.html 안, 새 파일 없음)
   - 화면(HTML)은 네트워크 우선: 새 버전이 올라오면 바로 반영된다.
   - 정적 자원(아이콘, 매니페스트, 설치 도우미)은 캐시 우선으로 빠르게.
   - v16: C-1 LMS 과제 마감 D-day 알림 동의 스위치(hw 데이터는 Worker KV, 푸시 문구 kind:hw)
          · C-3 '허니봇에게 물어보기(AI)' 시트 — 학교 공식 공지·안내 근거 + 출처 링크.
   - v15: 학사 연동 안내 문구 통일(중계 서버 경유·서버 미저장) · 트랙반 기준일·1학년 트랙반 카드
          · 학식 갱신 시각·캐시 여부 표시 · 더보기 앱 정보에 '내 환경 보기'(복사) 추가.
   - v14: 설치·알림 도우미(honeybot-install-helper.js) 캐시 목록 추가 · 설치 안내 단계 이벤트(/api/event).
   - v12: 홈 '다음 수업' 요일 계산 수정 — 금요일 밤·토요일에 월요일 수업을 '내일'로 표시하던 버그(dayGap 음수).
   - v11: 비교과 탭(모집중 · 전체 · 내 신청)을 뉴칼라 재조회 없이 메모리 목록으로 즉시 전환. [새로고침]에서만 서버 조회.
   - v10: [출석 체크] 시트에 입실·출석 카운트다운 타이머(입실 수업 30분 전~시작 후 45분, 출석 버튼 10분 전) · 3단계 안내 · 공식 앱 바로 열기(Android intent / iOS 단축어 ‘연암출석’).
   - v9: 시간표 표 바로 위에 [+ 과목 추가]·[+ 개인 일정] 추가 란, 비교과 신청 시트 사전 확인(Worker v1.4.1 applyState) · title 동봉 · 오류 문구 매핑.
   - yc-honeybot-api 웹 푸시(push/notificationclick) 처리.
*/
const VERSION = 'yc-campus-helper-v48';   // 2026-12-01 v48 — 홈 시험 D-day 카드 날짜별 묶음(기말고사 12.16~12.22 배지 + D-day 한 번 + 1교시 09:00 · 과목)
const STATIC = ['./', './index.html', 
  /* 앱 코드(css·js)는 기능별 파일로 나뉘어 있다 — 새 파일을 만들면 여기에도 추가한다 */
  './css/01-base.css',
  './css/02-common-ui.css',
  './css/03-timetable.css',
  './css/04-tabs-chips-push.css',
  './css/05-meal-day.css',
  './css/06-track.css',
  './css/07-sheet-notice-detail.css',
  './css/08-forms-tabbar-legend.css',
  './css/09-contacts-account.css',
  './css/10-theme-v7-dark.css',
  './css/11-v7-layout.css',
  './css/12-transport-table.css',
  './css/13-home-v7.css',
  './css/14-more-segments.css',
  './css/15-programs-lms-account.css',
  './css/16-attendance.css',
  './css/17-ask.css',
  './css/18-certificates.css',
  './css/19-meal-month.css',
  './css/20-press-feedback.css',
  './css/21-theme-v30.css',
  './css/22-home-v30.css',
  './css/23-dorm.css',
  './css/24-backup.css',
  './css/25-flat-ui-tokens.css',
  './css/26-flat-widgets-search.css',
  './css/27-timetable-pastel.css',
  './css/28-programs-lms-v31.css',
  './css/29-notices-v31.css',
  './css/30-more-subscreens-v31.css',
  './css/31-text-polish-v36.css',
  './css/32-lms-files-v37.css',
  './css/33-library.css',
  './css/34-student-card.css',
  './css/35-grades.css',
  './css/36-academic-calendar.css',
  './css/37-grades-rank.css',
  './css/38-free-rooms.css',
  './css/39-exam-notice-import.css',
  './css/40-exam-card.css',
  './css/41-home-exam-dday.css',
  './js/data/campus.js',
  './js/data/timetable.js',
  './js/data/campus-content.js',
  './js/core/state.js',
  './js/core/utils.js',
  './js/core/today.js',
  './js/core/shell.js',
  './js/features/academic-calendar.js',
  './js/features/timetable/model.js',
  './js/features/timetable/screen.js',
  './js/features/timetable/track.js',
  './js/features/rooms.js',
  './js/features/push-keywords.js',
  './js/features/notices/list.js',
  './js/features/notices/detail.js',
  './js/features/programs/render.js',
  './js/features/programs/mileage.js',
  './js/features/programs/special-credit.js',
  './js/features/programs/panels.js',
  './js/features/programs/ness-apply.js',
  './js/features/attendance.js',
  './js/features/academic/session.js',
  './js/features/library.js',
  './js/features/academic/link.js',
  './js/features/academic/panels.js',
  './js/features/academic/screen.js',
  './js/features/academic/grades.js',
  './js/features/contacts.js',
  './js/features/assignments.js',
  './js/features/ask.js',
  './js/features/meal/home.js',
  './js/features/meal/screen.js',
  './js/features/home/widgets.js',
  './js/features/home/greeting.js',
  './js/features/home/render.js',
  './js/features/weather.js',
  './js/features/onboarding.js',
  './js/features/settings/theme.js',
  './js/features/settings/more.js',
  './js/features/settings/backup.js',
  './js/features/settings/diagnostics.js',
  './js/features/dorm.js',
  './js/features/certificates.js',
  './js/features/council.js',
  './js/features/transport.js',
  './js/features/student-card.js',
  './js/features/exams/import-xlsx.js',
  './js/features/exams/import-pdf.js',
  './js/features/exams/import-file.js',
  './js/features/exams/schedule-2026-2.js',
  './js/features/exams/dday.js',
  './js/features/exams/notice-import.js',
  './js/features/lms-courses.js',
  './js/features/books.js',
  './js/core/start.js',
  './js/install-init.js',
  './honeybot-install-helper.js', './manifest.webmanifest', './icon-192.png', './icon-512.png', './apple-touch-icon.png',
  /* v34 — 시험 시간표 PDF 읽기 도구(pdf.js 2.16.105, Apache-2.0). 설치할 때 함께 받아 두어 오프라인에서도 PDF를 읽는다. */
  './vendor/pdfjs/pdf.min.js', './vendor/pdfjs/pdf.worker.min.js'];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(VERSION).then((c) => Promise.all(STATIC.map((u) => c.add(u).catch(() => {})))).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys().then((keys) => Promise.all(keys.filter((k) => k !== VERSION).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;
  /* 2026-11-30 — 중계 API(/w/…)와 Pages Functions(/api/…)는 서비스워커가 가로채지 않는다.
     같은 출처가 되면서 캐시 우선 규칙에 걸리면 학사·학식·공지 응답이 굳고, 기기 캐시에 개인 조회 결과가 남는다. */
  if (url.pathname === '/w' || url.pathname.indexOf('/w/') === 0) return;
  if (url.pathname === '/api' || url.pathname.indexOf('/api/') === 0) return;

  if (req.mode === 'navigate') {
    e.respondWith(
      fetch(req).then((res) => {
        const copy = res.clone();
        caches.open(VERSION).then((c) => c.put('./index.html', copy)).catch(() => {});
        return res;
      }).catch(() => caches.match('./index.html').then((r) => r || caches.match('./')))
    );
    return;
  }

  /* 분리한 앱 코드(css/js)는 네트워크 우선: 배포하면 바로 반영, 오프라인이면 캐시 */
  if (url.pathname.indexOf('/js/') >= 0 || url.pathname.indexOf('/css/') >= 0) {
    e.respondWith(
      fetch(req).then((res) => {
        if (res && res.ok) {
          const copy = res.clone();
          caches.open(VERSION).then((c) => c.put(req, copy)).catch(() => {});
        }
        return res;
      }).catch(() => caches.match(req))
    );
    return;
  }

  /* v41-7 — 설치 도우미는 네트워크 우선: 고친 내용이 정적 캐시 버전을 올리기 전에도 바로 반영된다.
     (오프라인이거나 실패하면 캐시에 있는 것으로) */
  if (url.pathname.indexOf('/honeybot-install-helper.js') >= 0) {
    e.respondWith(
      fetch(req).then((res) => {
        if (res && res.ok) {
          const copy = res.clone();
          caches.open(VERSION).then((c) => c.put(req, copy)).catch(() => {});
        }
        return res;
      }).catch(() => caches.match(req).then((hit) => hit || caches.match('./honeybot-install-helper.js')))
    );
    return;
  }

  e.respondWith(
    caches.match(req).then((hit) => hit || fetch(req).then((res) => {
      if (res.ok) {
        const copy = res.clone();
        caches.open(VERSION).then((c) => c.put(req, copy)).catch(() => {});
      }
      return res;
    }).catch(() => hit))
  );
});

/* ---- 웹 푸시 (yc-honeybot-api) ---- */
self.addEventListener('push', (event) => {
  let data = {};
  try { data = event.data ? event.data.json() : {}; } catch (e) { data = { body: event.data && event.data.text() }; }
  const title = data.title || '연암공대 새 공지';
  event.waitUntil(self.registration.showNotification(title, {
    body: data.body || '',
    icon: data.icon || './icon-192.png',
    badge: './icon-192.png',
    tag: data.tag || ('yc-' + (data.articleNo || Date.now())),
    data: { url: data.url || './' }
  }));
});

self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  const target = (event.notification.data && event.notification.data.url) || './';
  event.waitUntil(clients.matchAll({ type: 'window', includeUncontrolled: true }).then((list) => {
    for (const c of list) { if ('focus' in c) return c.focus(); }
    return clients.openWindow(target);
  }));
});
