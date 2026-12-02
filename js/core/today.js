/* js/core/today.js — 오늘 수업 계산·현재/다음 수업·작은 시간 도구 */

/* ============================================================
   v7 — 실사용자 중심 홈 · 비교과/LMS · 더보기 · 계정 · 학식
   (v6 함수 뒤에 붙여 같은 이름의 함수를 덮어쓴다)
   ============================================================ */

const V7S = {
  seg: 'ness',          /* 비교과 탭: ness | lms */
  nessView: 'open',     /* 모집중 | all | my */
  nessTried: false,
  mealWeek: null,
  mealAt: '',
  mealUpdated: '',       /* v15 — Worker 응답 updatedAt(서버 갱신 시각, ISO) */
  mealCached: false,     /* v15 — Worker 캐시 응답 여부 */
  mealBusy: false,
  mealErr: '',
  mealDay: null          /* 학식 화면에서 펼친 날짜(YYYYMMDD) */
};

/* v11 — 지금 비교과 화면에 그려진 카드 배열. [바로 신청]·[상세] 버튼 인덱스가 이 배열을 가리킨다
   (모집중 · 전체 · 내 신청 탭을 오가도 목록과 인덱스가 어김없이 맞는다). */
let V7_NESS = null;

/* ---------- 작은 도구 ---------- */
function v7Pad(n){ return String(n).padStart(2, '0'); }

function v7Ymd(d){ return d.getFullYear() + v7Pad(d.getMonth() + 1) + v7Pad(d.getDate()); }

function v7Hm(m){ return v7Pad(Math.floor(m / 60)) + ':' + v7Pad(m % 60); }

function v7NowMin(){ const n = new Date(); return n.getHours() * 60 + n.getMinutes(); }

function v7HmOf(t){ const s = String(t || ''); return s.length >= 12 ? s.slice(8, 10) + ':' + s.slice(10, 12) : ''; }

function v7HmToMin(t){ const s = v7HmOf(t); if (!s) return null; return (+s.slice(0, 2)) * 60 + (+s.slice(3, 5)); }

function v7DayIdx(dow){ return dow === 0 ? 6 : dow - 1; }   /* 월=0 … 일=6 */

function v7DaysFromMon(monday){ const out = []; for (let i = 0; i < 7; i++){ const d = new Date(monday.getTime() + i * 86400000); out.push(d); } return out; }

function v7Monday(d){ const x = new Date(d.getFullYear(), d.getMonth(), d.getDate()); const k = (x.getDay() + 6) % 7; return new Date(x.getTime() - k * 86400000); }

/* ---------- 수업 계산 ---------- */
function v7TodayBlocks(){
  const dow = new Date().getDay();
  if (dow < 1 || dow > 5) return [];
  return myBlocks().filter(b => b.day === dow).sort((a, b) => a.start - b.start || a.end - b.end);
}

/* 홈 오늘 일정 타임라인용 — 수업 + 개인 일정(국가근로·동아리·알바·개인) */
function v7TodayAll(){
  const dow = new Date().getDay();
  if (dow < 1 || dow > 5) return [];
  return myBlocks().filter(b => b.day === dow)
    .concat(persBlocks().filter(b => b.day === dow))
    .sort((a, b) => a.start - b.start || a.end - b.end);
}

function v7ClassState(b){
  const min = v7NowMin();
  const st = toMin(PERIODS[b.start - 1][1]), en = toMin(PERIODS[b.end - 1][2]);
  if (min < st) return 'before';
  if (min >= en) return 'past';
  return 'now';
}

function v7NowNext(){
  const now = new Date();
  const dow = now.getDay();
  const min = v7NowMin();
  const today = v7TodayBlocks();
  const cur = today.find(b => { const s = toMin(PERIODS[b.start - 1][1]), e = toMin(PERIODS[b.end - 1][2]); return s <= min && min < e; });
  if (cur) return { mode: 'now', b: cur, today };
  const nxt = today.find(b => toMin(PERIODS[b.start - 1][1]) > min);
  if (nxt) return { mode: 'next', b: nxt, today, dow, min };
  /* 오늘 남은 수업 없음 → 내일부터 7일 안의 첫 수업일.
     v12 — 예전에는 요일 번호 차이(d - dow)를 그대로 써서 금요일 밤·토요일에
     dayGap 이 -4 / -5 가 되고, 홈 카드가 월요일 수업을 '내일'로 표시했다.
     이제 k = 실제로 며칠 뒤인지(1..7)를 세어 돌려준다. (금요일 밤 → 월요일 k=3)
     요일 계산은 attNextDayBlock 과 같은 식: ((dow + k - 1) % 7) + 1 → 6(토)·7(일)은 건너뛴다. */
  const all = myBlocks();
  for (let k = 1; k <= 7; k++){
    const d = ((dow + k - 1) % 7) + 1;
    if (d > 5) continue;
    const list = all.filter(b => b.day === d).sort((a, b) => a.start - b.start || a.end - b.end);
    if (list.length) return { mode: 'tomorrow', b: list[0], today, dayGap: k };
  }
  return { mode: 'none', today };
}

function v7RoomText(code){
  const r = roomOf(code);
  if (!r) return code || '강의실 미표기';
  return (code ? code + ' · ' : '') + r.b + ' ' + shortRoom(r.n);
}

function v7LessonMeta(b){
  return timeRange(b) + ' · ' + v7RoomText(b.room) + (b.prof ? ' · ' + b.prof : '');
}
