/* js/features/home/widgets.js — 홈 위젯: 파스텔 색, 주간 미니 시간표, 지금·다음 수업, 과제·마일리지 요약 */

/* 파스텔 블록 색 — 과목 이름은 그대로 두고 색만 이름에서 정해 늘 같은 과목이 같은 색이 되게 한다 */
/* v31 — 과목마다 다른 파스텔. 홈 미니 시간표와 시간표 탭이 같은 색을 쓰도록 한 곳에서 정한다:
   내 시간표(현재 학과·반)의 과목 이름을 정렬해 8색을 돌려 가며 배정한다(같은 반 안에서 색이 겹치지 않는다).
   트랙반 수업이나 목록에 없는 이름은 호박색(t4)으로 — 합쳐 보기를 켜고 꺼도 내 과목 색은 바뀌지 않는다. */
let V31_TONE_KEY = '';

let V31_TONE_MAP = {};

function v31ToneMap(){
  const names = Array.from(new Set(myBlocks().map(function(b){ return b.name; }))).sort();
  const key = names.join('|');
  if (key === V31_TONE_KEY) return V31_TONE_MAP;
  const map = {};
  names.forEach(function(n, i){ map[n] = (i % 10) + 1; });
  V31_TONE_KEY = key; V31_TONE_MAP = map;
  return map;
}

function v30Tone(name){
  const s = String(name || '');
  const map = v31ToneMap();
  if (map[s]) return 't' + map[s];
  return 't4';
}

const V30_SHORT = {
  'C프로그래밍 응용':'C프로', 'C프로그래밍':'C프로', '논리회로 설계응용':'논리회로', '교류회로 이론':'교류회로',
  '시스템반도체 기초':'시스템반도체', '기초 전자기학':'전자기학', 'CAD 응용 제도 및 설계':'CAD제도',
  '유공압 제어 및 실습':'유공압', '3D CAD NX':'3DCAD', '창업과 기업가정신':'창업', 'AI 실습과 응용':'AI실습',
  '디지털 문해':'디지털', '항공드론 AI':'드론AI', '기계와 물리':'기계물리', '공업수학':'공업수학'
};

function v30ShortName(name){
  const s = ttSpaced(String(name || ''));
  if (V30_SHORT[s]) return V30_SHORT[s];
  if (s.length <= 6) return s;
  /* v33 — 미니 알약은 한 줄이라 '교류회로이' 처럼 음절 중간에서 자르지 않고 띄어 쓴 단어 경계까지만 쓴다 */
  let out = '';
  for (const t of s.split(' ')){
    const next = out ? out + ' ' + t : t;
    if (next.length > 6) break;
    out = next;
  }
  return out || s.slice(0, 6);
}

/* 그 요일의 수업·개인일정 — 같은 과목(같은 일정)은 한 줄로 합친다(미니 시간표용) */
function v30DayItems(blocks, day){
  const list = blocks.filter(b => b.day === day).sort((a, b) => a.start - b.start || a.end - b.end);
  const out = [];
  list.forEach(function(b){
    const key = (b.pers ? 'P:' : 'C:') + b.name;
    const hit = out.find(x => x.key === key);
    if (hit){ hit.start = Math.min(hit.start, b.start); hit.end = Math.max(hit.end, b.end); return; }
    out.push({
      key: key, name: b.name, start: b.start, end: b.end,
      /* v33 — 미니 알약은 한 줄이라 '국가근로·진' 처럼 잘리지 않고, 시간표 카드처럼 종류로 읽히게
         (개인 일정은 종류가 곧 이름인 '개인'이므로 이름을 쓴다) */
      short: b.pers ? (b.kind && b.kind !== '개인' ? v30ShortName(b.kind) : v30ShortName(b.name)) : v30ShortName(b.name),
      tone: b.pers ? ('p' + ({ work:' pwork', club:' pclub', part:' ppart', own:'' }[b.tone] || '')) : v30Tone(b.name)
    });
  });
  return out;
}

/* 주간 미니 시간표 — 월~금 5열, 현재 학과·반 + 개인 일정 */
function v30MiniTT(){
  const blocks = myBlocks().concat(persBlocks());
  const today = new Date().getDay();
  const names = ['월', '화', '수', '목', '금'];
  let h = '<div class="v30-mini" role="group" aria-label="주간 미니 시간표" data-go="timetable" style="cursor:pointer">';
  for (let d = 1; d <= 5; d++){
    const list = v30DayItems(blocks, d);
    h += '<div class="d' + (today === d ? ' today' : '') + '"><div class="w">' + names[d - 1] + '</div>';
    list.slice(0, 3).forEach(function(it){
      h += '<div class="b ' + it.tone + '" title="' + esc(it.name + ' ' + (it.start === it.end ? it.start + '교시' : it.start + '~' + it.end + '교시')) + '">' + esc(it.short) + '</div>';
    });
    if (list.length > 3) h += '<div class="b more">+' + (list.length - 3) + '</div>';
    if (!list.length) h += '<div class="b more" style="opacity:.5">–</div>';
    h += '</div>';
  }
  return h + '</div>';
}

/* 강의실 짧은 표기 — 'L205 스마트팩토리실'(반 폭 카드에 들어가게 건물명은 뺀다) */
function v30RoomShort(code){
  const r = roomOf(code);
  if (!r) return code || '강의실 미표기';
  return (code ? code + ' ' : '') + shortRoom(r.n);
}

/* 내 캠퍼스 요약 왼쪽 — 지금/다음 수업 */
function v30ClassWidget(nn){
  const chosen = v28ClassChosen();
  if (nn.mode === 'now' || nn.mode === 'next'){
    const b = nn.b;
    const live = nn.mode === 'now';
    const startHm = PERIODS[b.start - 1][1].slice(0, 5);
    const endHm = PERIODS[b.end - 1][2].slice(0, 5);
    const k = live ? '지금 수업 · ' + endHm + '까지' : '다음 수업 · ' + dayName(b.day) + ' ' + startHm;
    return '<button type="button" class="v30-w" data-go="timetable">'
      + '<div class="k' + (live ? ' live' : '') + '">' + esc(k) + '</div>'
      + '<div class="t">' + esc(ttSpaced(b.name)) + '</div>'
      + '<div class="m">' + esc(v30RoomShort(b.room)) + '</div>'
      + '<div class="m">' + esc(b.prof ? b.prof + ' 교수님 · ' + periodLabel(b) : periodLabel(b)) + '</div></button>';
  }
  if (nn.mode === 'tomorrow'){
    const b = nn.b;
    return '<button type="button" class="v30-w" data-go="timetable">'
      + '<div class="k">다음 수업 · ' + (nn.dayGap === 1 ? '내일' : dayName(b.day) + '요일') + ' ' + esc(PERIODS[b.start - 1][1].slice(0, 5)) + '</div>'
      + '<div class="t">' + esc(ttSpaced(b.name)) + '</div>'
      + '<div class="m">' + esc(v30RoomShort(b.room)) + '</div>'
      + '<div class="m">' + esc(b.prof ? b.prof + ' 교수님' : (chosen ? '' : '예시 시간표')) + '</div></button>';
  }
  return '<button type="button" class="v30-w" data-go="timetable">'
    + '<div class="k">오늘</div><div class="t">수업 없음</div>'
    + '<div class="m">' + esc(chosen ? '시간표 탭에서 학과·반 확인' : '학과·반을 고르면 내 시간표') + '</div>'
    + '<div class="m">' + esc(chosen ? clsLabel() + ' 시간표' : (v28ClassSkipped() ? '예시 시간표 · 학과·반은 위 칩에서' : '예시 시간표')) + '</div></button>';
}

/* 내 캠퍼스 요약 오른쪽 — 과제(첫 미제출 과제의 과목·과제명) · 마일리지
   v40 — 사용자 #30640 "홈화면 내용이 중복되는거 체크하고 중요한내용 위주로 구성".
   홈 아래에 따로 있던 '과제' 섹션을 없애고, 이 카드 하나가 과제 상태를 다 보여 준다.
   탭하면 비교과/LMS로 가고, 아직 안 불러왔거나 실패했으면 이 카드를 눌러 바로 불러온다. */
function v30TodoWidget(pend){
  const first = pend.length ? pend[0] : null;
  const due = first && first.due ? dateOnly(first.due) : '';
  const n = due ? daysUntil(due) : null;
  let k = '과제';
  if (n != null) k = '과제 ' + (n < 0 ? '마감' : n === 0 ? 'D-day' : 'D-' + n) + (due ? ' · ' + fmtDate(due) : '');
  let t, body, act = 'go';
  if (!ACAD.creds){
    t = '연동 전';
    body = '학번을 연결하면 자동으로';
  } else if (ACAD.busy === 'lms'){
    t = '조회 중';
    body = 'LMS에서 확인하고 있어요';
    act = 'wait';
  } else if (!ACAD.lms){
    t = ACAD.lmsErr ? '조회 실패' : '연동됨';
    body = ACAD.lmsErr ? '눌러서 다시 시도' : '눌러서 과제 불러오기';
    act = 'load';
  } else if (ACAD.lmsErr){
    t = '조회 실패 · 이전 결과';
    body = '눌러서 다시 시도';
    act = 'load';
  } else if (!pend.length){
    t = '미제출 없음';
    body = '이번 학기 과제를 다 냈어요';
  } else {
    t = '미제출 ' + pend.length + '건';
    body = (first.course ? '<b>' + esc(first.course) + '</b> · ' : '') + esc(first.title || '과제');
  }
  let mil = '';
  if (ACAD.mileage && ACAD.mileage.total != null) mil = '마일리지 ' + Number(ACAD.mileage.total).toLocaleString('ko-KR') + '점';
  else if (ACAD.creds) mil = '마일리지 — 불러오기';
  else mil = '마일리지 · 비교과';
  return '<button type="button" class="v30-w" data-home-todo="' + act + '">'
    + '<div class="k' + (n != null && n <= 3 ? ' hot' : '') + '">' + esc(k) + '</div>'
    + '<div class="t">' + esc(t) + '</div>'
    + '<div class="m">' + body + '</div>'
    + '<div class="m">' + esc(mil) + (ACAD.mileageCached ? ' <span class="v30-cache">저장됨</span>' : '') + '</div></button>';
}

/* v39 — 내 캠퍼스 요약 아래 '학교 주요 일정' (사용자 #30417: 수업은 그대로 두고 학교 주요 일정도 정리해서)
   ACADEMIC(2026-2학기 공식 학사일정)에서 오늘 이후 아직 끝나지 않은 일정 중 굵직한 것부터 3건.
   출처를 새로 만들지 않는다 — 앱에 이미 들어온 학사일정만 쓴다. */
const V39_CAL_MAIN = /기말고사|종강|수업 종료|성적열람|개강|수강신청|복학신청|방학|학위수여식|입학식/;

function v39CalItems(max){
  const t = todayStr();
  const up = acadUpcoming().filter(function(a){ return acadEnd(a) >= t; });
  const main = up.filter(function(a){ return V39_CAL_MAIN.test(a.t); });
  const rest = up.filter(function(a){ return main.indexOf(a) < 0; });
  return main.concat(rest).slice(0, max || 3);
}

function v39CalHTML(){
  const items = v39CalItems(3);
  if (!items.length) return '';
  let h = '<div class="v30-calw"><button type="button" class="v30-cal" id="homeCal" aria-label="학교 주요 일정 — 학사일정 전체 보기">'
    + '<div class="hc-h"><span class="l">학교 주요 일정</span><span class="r">학사일정 ›</span></div>';
  items.forEach(function(a){
    const now = acadState(a) === 'now';
    const n = daysUntil(acadStart(a));
    const chip = now ? '진행중' : (n === 0 ? 'D-day' : 'D-' + n);
    const cls = now ? ' now' : (n <= 3 ? ' hot' : '');
    h += '<div class="hc-r"><span class="dd' + cls + '">' + esc(chip) + '</span>'
      + '<span class="bx"><b>' + esc(a.t) + '</b><i>' + esc(acadRangeText(a.d)) + '</i></span></div>';
  });
  return h + '</button></div>';
}
