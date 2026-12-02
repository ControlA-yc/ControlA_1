# Ai 허니봇 — 파일 구조

정적 호스팅(Cloudflare Pages 등)에 이 폴더째 올리면 됩니다. 빌드 과정은 없습니다.

## 꼭 지킬 두 가지

1. **CSS는 번호 순서대로 적용됩니다.** 뒤 파일이 앞 파일을 덮어쓰는 구조라 번호·순서를 바꾸면 화면이 달라집니다. 새 스타일은 해당 기능 파일 끝에 넣거나, 맨 뒤에 새 번호 파일을 추가하세요.
2. **JS는 `index.html`의 `<script>` 순서대로 실행됩니다.** 데이터 → 핵심 → 기능 → `core/start.js`(맨 마지막) 순서입니다. 새 JS 파일을 만들면 `index.html`과 `sw.js`의 `STATIC` 목록, 두 곳에 추가하세요.

## 화면(HTML)은 어디에 있나

`index.html`은 앱 틀(상단 바·탭 바·빈 화면 칸)만 가진 90줄짜리 껍데기입니다. 각 화면의 내용은 JS의 `renderXxx()` 함수가 만들어 넣기 때문에, **화면별 HTML은 아래 기능 JS 파일 안**에 있습니다.

## JS (`js/`)

| 파일 | 하는 일 |
|---|---|
| `js/data/campus.js` | 학과·반 목록, 교시·요일, 강의실 코드, 건물 안내 |
| `js/data/timetable.js` | 학과·반별 개설강좌 시간표(TT_RAW)와 트랙반 시간표(TRACK_TT) |
| `js/data/campus-content.js` | 앱에 담아 둔 공지·기숙사·큐넷·학생회·비교과·학식 운영 정보·연락처 원본 데이터 |
| `js/core/state.js` | 저장소(store)·앱 버전·화면 상태(state)·내 시간표 수정 저장 |
| `js/core/utils.js` | 공통 도구($, esc, 날짜 계산, 공지 날짜 표기 등) |
| `js/core/today.js` | 오늘 수업 계산·현재/다음 수업·작은 시간 도구 |
| `js/core/shell.js` | 시트(바텀시트) 열고 닫기, 탭 이동(go), 전체 다시 그리기(renderAll) |
| `js/features/academic-calendar.js` | 학사일정 데이터·D-day 계산·시험 기간 안내·달력 화면 |
| `js/features/timetable/model.js` | 시간표 블록 계산, 개인 일정(국가근로·동아리·알바), 과목명 줄바꿈 보정 |
| `js/features/timetable/screen.js` | 시간표 화면(학과·반 선택, 주간 그리드, 개인 일정 추가·수정) |
| `js/features/timetable/track.js` | 트랙반 안내·모집 일정·시간표 병합 |
| `js/features/rooms.js` | 호실 안내(강의실·교수별 시간표)와 빈 강의실 찾기 |
| `js/features/push-keywords.js` | 관심 공지 키워드와 웹 푸시 구독 |
| `js/features/notices/list.js` | 공지 목록·실시간 API·공지 검색·공지 탭 화면 |
| `js/features/notices/detail.js` | 공지 상세 시트(본문·이미지·첨부파일) |
| `js/features/programs/render.js` | 비교과 화면(목록·상태·상세 시트 열기) |
| `js/features/programs/mileage.js` | 내 경력 마일리지 카드·학과/학년 순위 |
| `js/features/programs/special-credit.js` | 특별학점(사회봉사·진로특강) 카드와 바로 신청 |
| `js/features/programs/panels.js` | 뉴칼라·LMS 패널과 비교과 신청 시트 |
| `js/features/programs/ness-apply.js` | 뉴칼라 비교과 목록 조회와 신청 확인 |
| `js/features/attendance.js` | 출석 앱 열기(안내 시트·설정·앱 링크) |
| `js/features/academic/session.js` | 학사 연동 세션: 저장 로그인(잠긴 토큰)·기기 캐시 |
| `js/features/library.js` | 도서관(공지·이용시간·내 대출 이력) |
| `js/features/academic/link.js` | 학사 연동 호출: 로그인 확인·LMS·iCal·뉴칼라 마일리지 |
| `js/features/academic/panels.js` | 학사 연동 패널(LMS·iCal·뉴칼라 카드)와 복사 도구 |
| `js/features/academic/screen.js` | 내 정보·학사 연동 화면과 헤더 계정 칩 |
| `js/features/academic/grades.js` | 성적·장학금·등록금 조회와 성적 바로 보기 화면 |
| `js/features/contacts.js` | 연락처(교수·학과사무실·부서)와 교수별 개설강좌 |
| `js/features/assignments.js` | LMS 과제 마감 D-day 알림 동기화 |
| `js/features/ask.js` | 허니봇에게 물어보기(AI 질문 시트·인기 검색어·앱 안 정보 먼저) |
| `js/features/meal/home.js` | 홈·시트용 오늘 학식(밀케어) 계산과 카드 |
| `js/features/meal/screen.js` | 학식 화면(한 달 달력·하루 식단) |
| `js/features/home/widgets.js` | 홈 위젯: 파스텔 색, 주간 미니 시간표, 지금·다음 수업, 과제·마일리지 요약 |
| `js/features/home/greeting.js` | 홈 인사말과 기말고사 D-day |
| `js/features/home/render.js` | 홈 화면(브리핑·퀵메뉴·주요 공지) |
| `js/features/weather.js` | 날씨(진주 가좌동) |
| `js/features/onboarding.js` | 서비스 이용 안내와 첫 방문 온보딩 |
| `js/features/settings/theme.js` | 화면 모드(시스템·라이트·다크) |
| `js/features/settings/more.js` | 더보기 화면과 앱 정보 |
| `js/features/settings/backup.js` | 설정 백업·복원(기기 바꿀 때) |
| `js/features/settings/diagnostics.js` | 내 환경 보기(진단 복사) |
| `js/features/dorm.js` | 기숙사·생활관 안내와 상남숙사 공지 |
| `js/features/certificates.js` | 큐넷 자격증 일정 |
| `js/features/council.js` | 학생회 안내 |
| `js/features/transport.js` | 교통·버스·기차·시외버스 안내 |
| `js/features/student-card.js` | 모바일 학생증(바코드) |
| `js/features/exams/import-xlsx.js` | 시험 시간표 엑셀(.xlsx) 읽기 |
| `js/features/exams/import-pdf.js` | 시험 시간표 PDF 읽기(pdf.js) |
| `js/features/exams/import-file.js` | 시험 시간표 파일 종류별 해석과 폼 채우기 |
| `js/features/exams/schedule-2026-2.js` | 2026-2학기 기말고사 시간표 데이터와 내 반 카드 |
| `js/features/exams/dday.js` | 내 시험 D-day(직접 입력·홈 카드) |
| `js/features/exams/notice-import.js` | 공지 시험 시간표 → 내 시험 D-day 가져오기 |
| `js/features/lms-courses.js` | LMS 수강 과목 상세·자료실 파일 |
| `js/features/books.js` | 과목별 교재 |
| `js/core/start.js` | 앱 시작: 키보드 초점 링, 시작 시 연결, 서비스워커 등록 |
| `js/install-init.js` | 설치 도우미 시작 코드 |

## CSS (`css/`, 적용 순서)

| 파일 | 내용 |
|---|---|
| `css/01-base.css` | 토큰·초기화·앱 틀·버튼·입력 기본 |
| `css/02-common-ui.css` | 항목·태그·D-day 배지·상태점·바로가기 공통 |
| `css/03-timetable.css` | 시간표 표·개인 일정 칸 |
| `css/04-tabs-chips-push.css` | 탭·키워드 칩·비교과 카드·푸시 카드·스위치 |
| `css/05-meal-day.css` | 학식 하루 카드 |
| `css/06-track.css` | 트랙반 |
| `css/07-sheet-notice-detail.css` | 바텀시트·공지 상세·이미지 보기 |
| `css/08-forms-tabbar-legend.css` | 폼·하단 탭·시간표 범례 |
| `css/09-contacts-account.css` | 연락처·학사 연동 계정 기본 |
| `css/10-theme-v7-dark.css` | v7 레이아웃 기준과 다크모드 색 토큰 |
| `css/11-v7-layout.css` | v7 상단 바·서브바·공통 카드 |
| `css/12-transport-table.css` | 교통 시간표 표·날짜 선택 |
| `css/13-home-v7.css` | 홈(지금·다음 수업·타임라인·과제·학식·공지·바로가기) |
| `css/14-more-segments.css` | 더보기 행·세그먼트·교통 날짜 칩 |
| `css/15-programs-lms-account.css` | 비교과·LMS·계정 연동·하단 탭 보정 |
| `css/16-attendance.css` | 출석 체크 시트 |
| `css/17-ask.css` | 허니봇에게 물어보기 |
| `css/18-certificates.css` | 큐넷 자격증 표 |
| `css/19-meal-month.css` | 학식: 오늘 식단 크게 + 한 달 달력 |
| `css/20-press-feedback.css` | 누르는 느낌·키보드 초점 링 |
| `css/21-theme-v30.css` | v30 색 토큰과 폼 요소 가시성 |
| `css/22-home-v30.css` | v30 홈(퀵메뉴·위젯·미니 시간표·1단 목록) |
| `css/23-dorm.css` | 기숙사 공지 최신성 안내 |
| `css/24-backup.css` | 설정 백업·복원 |
| `css/25-flat-ui-tokens.css` | v31 전체 탭 통일: 토큰·페이지 리듬 |
| `css/26-flat-widgets-search.css` | v31 평평한 위젯·둥근 필·공지 검색 |
| `css/27-timetable-pastel.css` | v31 시간표 파스텔 블록 |
| `css/28-programs-lms-v31.css` | v31 비교과·LMS |
| `css/29-notices-v31.css` | v31 공지 목록 |
| `css/30-more-subscreens-v31.css` | v31 더보기·서브화면 |
| `css/31-text-polish-v36.css` | v36 안내 글 줄바꿈·간격 정리 |
| `css/32-lms-files-v37.css` | v37 LMS 자료실 파일 버튼 |
| `css/33-library.css` | v38~39 도서관 시트·대출 이력 칩 |
| `css/34-student-card.css` | v41-8 모바일 학생증 |
| `css/35-grades.css` | v41-9 성적·장학금 바로 보기 |
| `css/36-academic-calendar.css` | v41-17 학사일정 월 달력 |
| `css/37-grades-rank.css` | v41-16 학과 석차 칸 |
| `css/38-free-rooms.css` | v41-11 빈 강의실: 시험 기간 안내 |
| `css/39-exam-notice-import.css` | v41-12 공지 시험 시간표 가져오기 |
| `css/40-exam-card.css` | v47 내 반 기말고사 한 줄 |
| `css/41-home-exam-dday.css` | v48 홈 시험 D-day 날짜별 묶음 |

## 그 밖의 파일

- `honeybot-install-helper.js` — 앱 안 브라우저 감지·홈 화면 추가·푸시 안내
- `sw.js` — 서비스워커(오프라인 캐시·푸시). 앱 코드(css·js)는 네트워크 우선입니다.
- `manifest.webmanifest`, `icon-192.png`, `icon-512.png`, `apple-touch-icon.png`
- `vendor/pdfjs/` — 시험 시간표 PDF 읽기용 pdf.js 2.16.105를 넣는 자리(README 참고)
- `_archive/overridden-functions.js` — 로드되지 않는 보관용. 원래 같은 이름 함수가 두 번 선언돼 있어 항상 나중 것만 쓰이던 `renderHome`·`renderProgram`·`renderMeal`·`renderAcademic`의 앞 선언입니다.
