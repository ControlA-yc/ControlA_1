const PERIODS = [["1교시","09:00","09:50"],["2교시","10:00","10:50"],["3교시","11:00","11:50"],["4교시","12:00","12:50"],["5교시","13:00","13:50"],["6교시","14:00","14:50"],["7교시","15:00","15:50"],["8교시","16:00","16:50"],["9교시","17:00","17:50"],["10교시","18:00","18:45"],["11교시","18:50","19:35"]];
const DAYS = ["월","화","수","목","금"];

// 공지는 서버(/w/api/notices)에서만 받아요. 못 받으면 '불러오지 못했어요' 안내를 보여 줘요.
const NOTICES_FALLBACK = [];

const MEAL_INFO = {
  "place": "상남숙사 3관 1층 학생식당",
  "operator": "(주)아워홈 위탁 운영",
  "tel": "055-751-2139",
  "breakfast": {
    "general": "08:00~09:00",
    "simple": "08:20~09:50",
    "note": "조기 소진 시 마감"
  },
  "lunch": {
    "courses": "B코스 · C코스",
    "time": "11:30~13:30",
    "note": "A코스는 운영하지 않습니다"
  },
  "dinner": {
    "courses": "단일 코스",
    "time": "17:30~18:30",
    "note": "금요일 석식 · 주말 · 공휴일 미운영"
  },
  "cheap": {
    "name": "천원의 아침밥",
    "price": "1,000원",
    "note": "2026-2학기 시행 중 · 식사 전 QR 인증 필수(미인증 시 환불 불가)"
  },
  "apps": {
    "name": "아워홈 밀케어(Meal Care)",
    "ios": "https://apps.apple.com/kr/app/meal-care/id1182175084",
    "android": "https://play.google.com/store/apps/details?id=com.ourhome.fsmobileticket"
  }
};

const SCHOOL_LINKS = [
  { title:'통합정보시스템 (포털)', desc:'성적 · 수강 · 학적 조회', url:'https://portal.yc.ac.kr/ezPortal/MainPage/Index' },
  { title:'LMS', desc:'온라인 강의 · 과제 제출', url:'https://lms.yc.ac.kr/' },
  { title:'학사행정', desc:'학사행정 시스템', url:'https://mtais.yc.ac.kr:447/' },
  { title:'학교 홈페이지', desc:'연암공과대학교', url:'https://www.yc.ac.kr/www/index.do' }
];
