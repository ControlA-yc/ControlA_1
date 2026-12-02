/* js/features/transport.js — 교통·버스·기차·시외버스 안내 */

/* ---------- ② 교통·버스 안내 (학교 '찾아오시는 길' 2026-11-27 확인) ---------- */
const V17_BUS = {
  checkedAt: '2026-11-27',
  source: 'https://www.yc.ac.kr/www/campus-info.do',
  routes: [
    { from: '진주역', bus: '131번', stop: '진주역 앞 승차 → 10개 정류장 → 가좌주공아파트(연암공과대학교) 하차 · 도보 약 10분', taxi: '택시 약 7분' },
    { from: '고속버스터미널', bus: '132·121·21·27번', stop: '서쪽으로 3분 걸어 제일병원 앞 승차 → 4개 정류장 → 연암공과대학교 하차 · 도보 약 10분', taxi: '택시 약 8분' },
    { from: '시외버스터미널', bus: '130·131·132·133·140·141·142·143·144·145·171·380·381·382·383·390번', stop: '서쪽으로 10분 걸어 농협중앙지점 정류장 승차 → 8개 정류장 → 연암공과대학교 하차 · 도보 약 10분', taxi: '택시 약 11분' },
    { from: '사천(진주)공항', bus: '시외버스', stop: '가좌동 개양검문소 하차(약 25분) · 도보 약 15분', taxi: '택시 약 15분' }
  ],
  links: [
    { t: '진주시 버스정보(실시간 도착)', u: 'https://bis.jinju.go.kr' },
    { t: '열차 시간표(코레일)', u: 'https://www.korail.com/intro' },
    { t: '고속버스 시간표', u: 'https://www.kobus.co.kr' },
    { t: '시외버스 시간표', u: 'https://txbus.t-money.co.kr' }
  ]
};

/* v19 — 실시간 시내버스 도착 · 진주 출발 기차/시외버스 시간표 */
const V19 = {
  stop: '47015',
  mode: 'train',
  dest: { train: '서울', bus: '부산서부' },
  day: 0,
  dateYmd: '',   /* v26 — 고른 날짜(YYYYMMDD). 비어 있으면 오늘 */
  live: null, liveErr: '', liveBusy: false, liveSeq: 0,
  plan: null, planErr: '', planBusy: false, planSeq: 0,
  ttFilter: '전체',   /* v41-10 — 부산처럼 도착 터미널이 나뉠 때 '전체/사상(서부)/노포(동부)' 빠른 거르기 */
  cho: { train:'전체', bus:'전체' }   /* v23 — 도착지 초성 필터 */
};

const V19_STOPS = [
  { id: '47015', name: '진주역 방면' },
  { id: '47016', name: '경상대 방면' }
];

/* v23 — 기차 도착지. 계획 API 는 시발·종착역만 주므로 경유역은 운행정보 정차 기록으로 시각을 낸다.
   값은 코레일 데이터에서 찾는 역 이름이고, 화면에는 뒤에 '역'을 붙인다. */
/* 2026-11-28 라이브 실측에서 진주역 출발 편이 잡힌 역만 남겼다(0편 역은 목록에서 뺐다:
   울산·신경주·경주·청량리·옥종·영주·안동). */
const V19_TRAIN_DESTS = ['서울', '수서', '동대구', '대전', '마산', '창원', '창원중앙', '순천', '부전',
  '구포', '밀양', '김천', '영등포', '오송', '천안아산', '광명', '수원', '평택',
  '진영', '한림정', '하동', '북천', '함안', '군북', '반성'];

/* v23 — 시외·고속버스 도착지(진주 시외버스터미널 공개 시간표 기준, 확인 2026-11-28). */
/* v41-10 — 부산은 부산서부(사상)와 부산(사상·노포)으로 나뉘어 있다. 기본값이 부산서부라
   차 칩에도 같은 이름을 넣어야 처음 열었을 때 고른 칩이 비어 보이지 않는다. */
const V19_BUS_DESTS = ['마산', '남마산', '창원', '김해', '장유', '양산', '부산서부', '부산', '동래', '울산',
  '고성', '사천', '삼천포', '남해', '하동', '화개', '고현', '옥포', '통영',
  '대구', '대전복합', '청주', '경주', '포항', '김천', '서울남부', '동서울',
  '전주', '남원', '순천', '여수', '광주', '거창', '함안', '합천', '산청', '의령'];

/* v41-10 — 칩 글자. 보내는 값(키)은 그대로 두고, 화면에는 어느 터미널인지 같이 보이게 한다. */
const V19_BUS_LABEL = { '부산서부': '부산서부(사상)', '부산': '부산(사상·노포)' };

const V19_TERM_LABEL = { '사상': '사상(서부)', '노포': '노포(동부)' };

function v19DestText(d, isTrain){ return isTrain ? d + '역' : (V19_BUS_LABEL[d] || d); }

/* 초성 — 한글 첫 글자의 초성으로 도착지를 좁힌다(쌍자음은 기본 자음으로 묶는다). */
function v19ChoOf(name){
  const c = String(name || '').charCodeAt(0);
  if (c < 0xAC00 || c > 0xD7A3) return '#';
  const list = ['ㄱ','ㄲ','ㄴ','ㄷ','ㄸ','ㄹ','ㅁ','ㅂ','ㅃ','ㅅ','ㅆ','ㅇ','ㅈ','ㅉ','ㅊ','ㅋ','ㅌ','ㅍ','ㅎ'];
  const ch = list[Math.floor((c - 0xAC00) / 588)] || '#';
  return 'ㄲㄸㅃㅆㅉ'.indexOf(ch) >= 0 ? 'ㄱㄷㅂㅅㅈ'['ㄲㄸㅃㅆㅉ'.indexOf(ch)] : ch;
}

const V19_CHO_ORDER = ['ㄱ','ㄴ','ㄷ','ㄹ','ㅁ','ㅂ','ㅅ','ㅇ','ㅈ','ㅊ','ㅋ','ㅌ','ㅍ','ㅎ'];

const V19_BOOKINGS = [
  { t: '코레일 예매', u: 'https://www.letskorail.com/' },
  { t: '시외버스(티머니)', u: 'https://txbus.t-money.co.kr/' },
  { t: '버스타고', u: 'https://www.bustago.or.kr/' },
  { t: '고속버스(코버스)', u: 'https://www.kobus.co.kr/' }
];

function v19Ymd(offset){
  const d = new Date(Date.now() + 9 * 3600 * 1000 + (offset || 0) * 86400000);
  return '' + d.getUTCFullYear() + String(d.getUTCMonth() + 1).padStart(2, '0') + String(d.getUTCDate()).padStart(2, '0');
}

/* v26 — 날짜 선택: 오늘~6일 뒤 칩 + 직접 고르는 날짜(오늘~60일 뒤).
   V19.dateYmd(YYYYMMDD)가 기준이고 V19.day 는 오늘로부터의 일수(오늘=0)다. */
const V19_DOW = ['일', '월', '화', '수', '목', '금', '토'];

const V19_DAY_CHIPS = 7, V19_DAY_MAX = 60;

function v19YmdNum(ymd){
  const m = /^(\d{4})(\d{2})(\d{2})$/.exec(String(ymd || ''));
  return m ? Date.UTC(+m[1], +m[2] - 1, +m[3]) / 86400000 : null;
}

function v19YmdParts(ymd){
  const n = v19YmdNum(ymd);
  if (n == null) return null;
  const d = new Date(n * 86400000);
  return { y: d.getUTCFullYear(), m: d.getUTCMonth() + 1, d: d.getUTCDate(), w: d.getUTCDay() };
}

function v19SelYmd(){ return v19YmdNum(V19.dateYmd) == null ? v19Ymd(0) : String(V19.dateYmd); }

function v19DayOff(ymd){ const n = v19YmdNum(ymd), t = v19YmdNum(v19Ymd(0)); return (n == null || t == null) ? 0 : n - t; }

function v19InputYmd(ymd){
  const p = v19YmdParts(ymd);
  return p ? p.y + '-' + String(p.m).padStart(2, '0') + '-' + String(p.d).padStart(2, '0') : '';
}

function v19DateShort(ymd){ const p = v19YmdParts(ymd); return p ? p.m + '월 ' + p.d + '일(' + V19_DOW[p.w] + ')' : ''; }

function v19DateChip(ymd){
  const off = v19DayOff(ymd);
  if (off === 0) return '오늘';
  if (off === 1) return '내일';
  if (off === 2) return '모레';
  const p = v19YmdParts(ymd);
  return p ? p.m + '/' + p.d + '(' + V19_DOW[p.w] + ')' : ymd;
}

function v19DayBarHTML(){
  const sel = v19SelYmd(), today = v19Ymd(0);
  let h = '<div class="bday" id="busDaySeg">';
  for (let i = 0; i < V19_DAY_CHIPS; i++){
    const ymd = v19Ymd(i);
    h += '<button type="button" data-bday="' + i + '" data-bdate="' + ymd + '" class="' + (sel === ymd ? 'on' : '') + '">' + esc(v19DateChip(ymd)) + '</button>';
  }
  h += '</div>'
    + '<div class="bday-pick">'
    + '<label for="busDayPick">다른 날짜</label>'
    + '<input type="date" id="busDayPick" value="' + v19InputYmd(sel) + '" min="' + v19InputYmd(today) + '" max="' + v19InputYmd(v19Ymd(V19_DAY_MAX)) + '" aria-label="날짜 직접 선택(오늘부터 60일 뒤까지)">'
    + (sel !== today ? '<button type="button" class="bday-today" data-bdate="' + today + '">오늘로</button>' : '')
    + '</div>';
  return h;
}

/* 날짜 기반 안내 — 표 위에 어느 날짜 시간표인지 늘 함께 보여 준다. */
function v19BasisText(){
  const sel = v19SelYmd(), off = v19DayOff(sel), d = V19.plan;
  const p = v19YmdParts(sel), t = v19YmdParts(v19Ymd(0));
  const head = (p && t && p.y !== t.y ? p.y + '년 ' : '') + v19DateShort(sel) + ' 기준';
  if (!d) return head + ' · 시간표를 불러오고 있어요';
  if (d.basisDate && d.basisDate !== sel) return head + ' · 운행계획이 아직 없어 ' + v19DateShort(d.basisDate) + ' 표로 보여 드려요';
  if (V19.mode === 'train') return head + (off === 0 ? ' · 지금 이후 편부터, 지난 편은 아래에 접어 뒀어요' : ' · 첫차부터 막차까지 전부 보여 드려요');
  const hasTt = !!(d.timetable && d.timetable.rows && d.timetable.rows.length);
  if (d.live) return head + ' · 당일 배차를 그대로 보여 드려요';
  if (off === 0) return head + (hasTt ? ' · 터미널 공개 시간표예요' : '');
  return head + (hasTt ? ' · TAGO는 당일 배차만 줘서 터미널 공개 시간표로 보여 드려요' : ' · TAGO는 당일 배차만 줘서 실시간 배차는 나오지 않아요');
}

/* 날짜를 고르면 그 날짜(YYYYMMDD)로 다시 조회한다. 지난 날짜는 오늘로, 60일 뒤를 넘기면 60일 뒤로 맞춘다. */
function v19SetDay(ymd){
  const n = v19YmdNum(ymd), t = v19YmdNum(v19Ymd(0));
  if (n == null || t == null) return;
  if (n < t) ymd = v19Ymd(0);
  else if (n > t + V19_DAY_MAX) ymd = v19Ymd(V19_DAY_MAX);
  ymd = String(ymd);
  if (v19SelYmd() === ymd && V19.plan){ v19RenderPlan(); return; }
  V19.dateYmd = ymd;
  V19.day = v19DayOff(ymd);
  V19.plan = null; V19.planErr = '';
  v19RenderPlan();
  v19LoadPlan();
}

function v19Hm(sec){
  const t = new Date(Date.now() + (Number(sec) || 0) * 1000);
  return String(t.getHours()).padStart(2, '0') + ':' + String(t.getMinutes()).padStart(2, '0');
}

/* v22 — 오늘 목록에서 이미 떠난 편을 가른다(KST 기준) */
function v19NowMin(){ const d = new Date(Date.now() + 9 * 3600000); return d.getUTCHours() * 60 + d.getUTCMinutes(); }

function v19DepMin(hm){ const m = /^(\d{1,2}):(\d{2})/.exec(String(hm || '')); return m ? (+m[1]) * 60 + (+m[2]) : null; }

/* v25 — 시외버스 전체 시간표(출발·도착·등급·요금·소요)를 표로 그린다. */
function v19Won(n){ return n ? String(n).replace(/\B(?=(\d{3})+(?!\d))/g, ',') + '원' : '–'; }

function v19Dur(m){
  if (!m) return '';
  const h = Math.floor(m / 60), r = m % 60;
  return h ? (r ? h + '시간 ' + r + '분' : h + '시간') : r + '분';
}

/* v41-10 — 한 방면이 여러 터미널로 나뉜 곳(부산: 사상·노포)은 표 위에서 골라 볼 수 있게 한다. */
function v19TtTerms(tt){
  const t = tt && tt.terminals;
  return Array.isArray(t) && t.length > 1 ? t : [];
}

function v19TtSel(tt){
  const terms = v19TtTerms(tt);
  return terms.some(function(t){ return t.code === V19.ttFilter; }) ? V19.ttFilter : '전체';
}

function v19TtRows(tt){
  const sel = v19TtSel(tt);
  return sel === '전체' ? tt.rows : tt.rows.filter(function(r){ return r.to === sel; });
}

function v19TtFilterHTML(tt){
  const terms = v19TtTerms(tt);
  if (!terms.length) return '';
  const sel = v19TtSel(tt);
  const one = function(code, label, count){
    return '<button type="button" data-ttterm="' + esc(code) + '" class="' + (sel === code ? 'on' : '') + '">' + esc(label)
      + ' <span style="font-weight:600;opacity:.7;font-size:11px">' + count + '</span></button>';
  };
  return '<div class="seg" id="ttTermSeg" style="margin-top:8px">'
    + one('전체', '전체', tt.count)
    + terms.map(function(t){ return one(t.code, t.label, t.count); }).join('')
    + '</div>';
}

/* v41-10 — '심야 12,000원'처럼 숫자와 단위 사이에서 줄이 갈라지지 않게 조각마다 nowrap 으로 묶는다.
   줄을 바꿀 때는 조각 사이(공백)에서만 바꾸고 '·'는 다음 조각 앞에 붙인다(줄 끝에 '·'만 남지 않게). */
function v19NowrapLine(parts){
  return parts.filter(Boolean).map(function(p, i){
    return '<span style="white-space:nowrap">' + (i ? '· ' : '') + esc(p) + '</span>';
  }).join(' ');
}

function v19TimetableHTML(tt, nowMin, fromLabel){
  if (!tt || !tt.rows || !tt.rows.length) return '';
  const hasTo = !!tt.hasTo;
  const sel = v19TtSel(tt);
  /* 터미널을 골라 보면 표 전체가 그 터미널이라 행마다 이름을 반복하지 않는다(위 칩·제목이 이미 말한다). */
  const showTo = hasTo && sel === '전체';
  const rows = v19TtRows(tt);
  const head = sel === '전체' ? '전체 출발 시간표' : (V19_TERM_LABEL[sel] || sel) + ' ' + rows.length + '편';
  const basis = (fromLabel || '진주시외버스터미널') + ' 출발 기준 · 개양 경유는 약 15분 뒤' + (nowMin != null ? ' · 지난 시각은 흐리게' : '');
  let body = '';
  rows.forEach(function(r){
    const dm = v19DepMin(r.dep);
    const past = nowMin != null && dm != null && dm < nowMin;
    body += '<tr' + (past ? ' class="past"' : '') + '>'
      + '<td class="ttb-dep">' + esc(r.dep) + (r.memo ? '<span class="ttb-memo">' + esc(r.memo) + '</span>' : '') + '</td>'
      + '<td>' + (showTo && r.to ? '<span class="ttb-to">' + esc(r.toLabel || V19_TERM_LABEL[r.to] || r.to) + '</span>' : '') + esc(r.arr || '–') + '</td>'
      + '<td>' + esc(r.grade || '–') + '</td>'
      + '<td class="ttb-fare">' + v19Won(r.fare) + '</td>'
      + '<td>' + (v19Dur(r.dur) || '–') + '</td></tr>';
  });
  return v19TtFilterHTML(tt)
    + '<div class="ttb-basis">' + esc(head) + ' · ' + esc(basis) + '</div>'
    + '<div class="ttb-wrap"><table class="ttb ttb-col5">'
    + '<colgroup><col class="c1"><col class="c2"><col class="c3"><col class="c4"><col class="c5"></colgroup>'
    + '<thead><tr><th>출발</th><th>' + (showTo ? '터미널 · 도착' : '도착') + '</th><th>등급</th><th>요금</th><th>소요</th></tr></thead>'
    + '<tbody>' + body + '</tbody></table></div>'
    + (tt.note ? '<div class="v7-note">' + esc(tt.note) + '</div>' : '')
    + '<div class="v7-note">' + esc(tt.source) + ' · ' + esc(tt.checkedAt) + ' 확인</div>';
}

function v19NextDayBtn(){ return '<button type="button" data-bdate="' + v19Ymd(1) + '" style="background:none;border:0;padding:0 2px;font:inherit;font-weight:800;color:var(--head);cursor:pointer;text-decoration:underline">내일 보기</button>'; }

function v19Fetch(path){
  return fetch(HONEY_API + path, { cache: 'no-store' }).then(function(r){
    return r.json();
  });
}

function v19LiveHTML(){
  let h = '<div class="v7-card" style="padding:12px 14px">'
    + '<div class="v7-h" style="margin:0 0 8px"><h2>지금 학교 앞 <span>실시간 도착</span></h2>'
    + '<button class="more" type="button" data-brefresh="1">새로고침</button></div>'
    + '<div class="seg" id="busStopSeg">'
    + V19_STOPS.map(function(s){
        return '<button type="button" data-bstop="' + s.id + '" class="' + (V19.stop === s.id ? 'on' : '') + '">' + esc(s.name)
          + ' <span style="font-weight:600;opacity:.6;font-size:11px">' + esc(s.id) + '</span></button>';
      }).join('')
    + '</div>';
  h += '<div id="busLiveList" style="padding-top:6px">';
  if (V19.liveBusy && !V19.live){
    h += '<div class="v7-empty">도착 정보를 불러오는 중…</div>';
  } else if (V19.liveErr && !V19.live){
    h += '<div class="v7-empty">' + esc(V19.liveErr) + '</div>';
  } else if (V19.live){
    const d = V19.live;
    if (!d.buses || !d.buses.length){
      h += '<div class="v7-empty">지금 도착 예정인 버스가 없습니다.</div>';
    } else {
      h += d.buses.map(function(b){
        const min = b.arrivalMin == null ? '-' : (b.arrivalMin <= 0 ? '곧 도착' : '약 ' + b.arrivalMin + '분');
        const stops = b.stopsLeft == null ? '' : ' · ' + b.stopsLeft + '정류장 전';
        return '<div data-busrow="1" style="display:flex;align-items:center;gap:10px;padding:9px 0;border-top:1px solid var(--v7line)">'
          + '<span style="min-width:46px;font-size:16px;font-weight:800;color:var(--head)">' + esc(b.routeNo) + '</span>'
          + '<div style="flex:1;min-width:0">'
          + '<div style="font-size:13.5px;font-weight:700">' + esc(min) + '<span style="font-weight:600;color:var(--v7sub)">' + esc(stops) + '</span>'
          + (b.lowFloor ? ' <span class="badge-soft">저상</span>' : '') + '</div>'
          + '<div style="font-size:11.5px;color:var(--v7sub);white-space:nowrap;overflow:hidden;text-overflow:ellipsis">' + esc(b.direction || '') + ' 방면</div></div>'
          + '<div style="font-size:11.5px;color:var(--v7muted)">' + esc(v19Hm(b.arrivalSec)) + '</div></div>';
      }).join('');
    }
    const stamp = (d.updatedAt || '').slice(11, 16);
    h += '<div class="v7-note" id="busLiveNote">' + (stamp ? esc(stamp) + ' 기준' : '기준 시각 미상')
      + (d.stale ? ' · 연결이 지연되어 직전 값을 보여 드려요' : ' · 45초마다 갱신')
      + (d.cached ? ' · 저장분' : '') + '</div>';
  }
  h += '</div></div>';
  return h;
}

function v19PlanHTML(){
  const isTrain = V19.mode === 'train';
  const dests = isTrain ? V19_TRAIN_DESTS : V19_BUS_DESTS;
  const dest = V19.dest[V19.mode];
  let h = '<div class="v7-card" style="padding:12px 14px">'
    + '<div class="v7-h" style="margin:0 0 8px"><h2>진주 출발 시간표</h2><span>' + (isTrain ? '진주역' : '진주 시외·고속') + '</span></div>'
    + '<div class="seg" id="busModeSeg">'
    + '<button type="button" data-bmode="train" class="' + (isTrain ? 'on' : '') + '">코레일 기차</button>'
    + '<button type="button" data-bmode="bus" class="' + (!isTrain ? 'on' : '') + '">시외버스</button>'
    + '</div>'
    + v19DayBarHTML()
    + (function(){
        const cho = V19.cho[isTrain ? 'train' : 'bus'];
        const present = {};
        dests.forEach(function(d){ present[v19ChoOf(d)] = 1; });
        const chips = ['전체'].concat(V19_CHO_ORDER.filter(function(c){ return present[c]; }));
        return '<div class="seg-line" id="busChoRow" style="padding-top:9px;flex-wrap:wrap;overflow:visible;row-gap:6px">'
          + chips.map(function(c){
              return '<button type="button" data-bcho="' + esc(c) + '" class="' + (cho === c ? 'on' : '') + '" style="min-width:34px">' + esc(c) + '</button>';
            }).join('') + '</div>';
      })()
    + '<div class="seg-line" id="busDestRow" style="padding-top:7px;flex-wrap:wrap;overflow:visible;row-gap:6px">'
    + dests.filter(function(d){ const cho = V19.cho[isTrain ? 'train' : 'bus']; return cho === '전체' || v19ChoOf(d) === cho; })
      .map(function(d){
        return '<button type="button" data-bdest="' + esc(d) + '" class="' + (dest === d ? 'on' : '') + '">' + esc(v19DestText(d, isTrain)) + '</button>';
      }).join('')
    + '</div>'
    + (isTrain
      ? '<div class="v7-note" style="padding-top:7px">경유역은 코레일 실제 운행 기록(가장 최근 운행일) 기준이라 고른 날짜의 표가 아닙니다. 김해·부산·전주·광주·여수는 진주역 직통 열차가 없어요.</div>'
      : '<div class="v7-note" style="padding-top:7px">시각은 모두 <b>진주시외버스터미널 출발 기준</b>이에요. 개양 시외버스 정류소는 터미널 출발 약 15분 뒤 경유해요(개양 기준 공식 시각표는 없음).</div>'
        + '<div class="v7-note" style="padding-top:4px">부산은 사상(서부)·노포(동부) 두 터미널로 나뉘고 동래는 따로 있어요 · 22:00·24:00 심야편은 서면·부산역까지 가요 · 버스타고·티머니GO에서 도착 터미널을 확인하세요.</div>')
    + '<div class="bday-basis" id="busDayBasis">' + esc(v19BasisText()) + '</div>'
    + '<div id="busPlanList" style="padding-top:8px">';
  if (V19.planBusy && !V19.plan){
    h += '<div class="v7-empty">시간표를 불러오는 중…</div>';
  } else if (V19.planErr && !V19.plan){
    h += '<div class="v7-empty">' + esc(V19.planErr) + '</div>';
  } else if (V19.plan){
    const d = V19.plan;
    if (isTrain){
      if (!d.trains || !d.trains.length){
        h += '<div class="v7-empty">' + esc(d.notice || '진주역 출발 열차 시간표가 없습니다.') + '</div>';
      } else {
        h += (d.notice ? '<div class="v7-note" style="padding:0 0 6px">' + esc(d.notice) + '</div>' : '');
        /* v26 — 오늘(offset 0)일 때만 지난 편을 흐리게/접는다. 내일 이후는 첫차부터 전부. */
        const today = v19DayOff(v19SelYmd()) === 0;
        const nowMin = v19NowMin();
        const rowHtml = function(t, isNext, isPast){
          const arrName = String(t.arrStation || '').replace(/^S/, '');
          /* 도착역 이름은 지금 고른 목적지와 같으면 빼서 좁은 화면에서 줄이 넘치지 않게 한다 */
          const showArr = arrName && arrName !== (isTrain ? dest : '');
          return '<div style="display:flex;align-items:center;gap:9px;padding:8px 0;border-top:1px solid var(--v7line)' + (isPast ? ';opacity:.45' : '') + '">'
            + '<span style="font-size:14px;font-weight:800;min-width:44px">' + esc(t.dep) + '</span>'
            + '<span style="color:var(--v7muted);font-size:11px">→</span>'
            + '<span style="font-size:13.5px;font-weight:700;min-width:44px">' + esc(t.arr) + (t.overnight ? '<span style="font-size:10px;color:var(--v7sub)">+1</span>' : '') + '</span>'
            + '<div style="flex:1;min-width:0"><div style="font-size:12px;color:var(--v7sub);white-space:nowrap;overflow:hidden;text-overflow:ellipsis">'
            + (isNext ? '<span class="badge-soft">다음</span> ' : '')
            + (t.type ? esc(t.type) + ' ' : '') + esc(t.trainNoShort) + ' · ' + esc(t.duration) + '</div></div>'
            + (showArr ? '<span style="font-size:10.5px;color:var(--v7muted);flex:none">' + esc(arrName) + '</span>' : '') + '</div>';
        };
        const past = today ? d.trains.filter(function(t){ const m = v19DepMin(t.dep); return m != null && m < nowMin; }) : [];
        const rest = today ? d.trains.filter(function(t){ const m = v19DepMin(t.dep); return !(m != null && m < nowMin); }) : d.trains;
        if (today && !rest.length){
          h += '<div class="v7-empty">오늘 남은 열차가 없어요 · ' + v19NextDayBtn() + '</div>';
        } else {
          h += rest.map(function(t, i){ return rowHtml(t, today && i === 0, false); }).join('');
        }
        if (past.length){
          h += '<details style="margin-top:6px"><summary style="cursor:pointer;font-size:12px;font-weight:700;color:var(--v7sub)">지난 열차 ' + past.length + '편 보기</summary>'
            + past.map(function(t){ return rowHtml(t, false, true); }).join('') + '</details>';
        }
        h += '<div class="v7-note">' + esc(d.label || '') + ' · ' + d.count + '편 · ' + (d.basis === 'run_info' ? '코레일 실제 운행 기록 기준이에요.' : '출발·도착 시각은 계획 기준이에요.') + '</div>';
      }
      if (d.noDirect) h += '<div class="v7-note" style="padding-top:7px">' + esc(d.noDirect) + '</div>';
    } else {
      if (d.live && d.routes && d.routes.length){
        const today = v19DayOff(v19SelYmd()) === 0;
        const nowMin = v19NowMin();
        const busRow = function(r, isNext, isPast){
          return '<div style="display:flex;align-items:center;gap:9px;padding:8px 0;border-top:1px solid var(--v7line)' + (isPast ? ';opacity:.45' : '') + '">'
            + '<span style="font-size:14px;font-weight:800;min-width:44px">' + esc(r.dep) + '</span>'
            + '<span style="color:var(--v7muted);font-size:11px">→</span>'
            + '<span style="font-size:13.5px;font-weight:700;min-width:44px">' + esc(r.arr) + '</span>'
            + '<div style="flex:1;min-width:0;font-size:12px;color:var(--v7sub)">' + (isNext ? '<span class="badge-soft">다음</span> ' : '') + esc(r.grade || '') + ' · ' + esc(r.duration) + '</div>'
            + '<span style="font-size:11.5px;font-weight:700;color:var(--head)">' + (r.fare ? esc(r.fare.toLocaleString('ko-KR')) + '원' : '') + '</span></div>';
        };
        const past = today ? d.routes.filter(function(r){ const m = v19DepMin(r.dep); return m != null && m < nowMin; }) : [];
        const rest = today ? d.routes.filter(function(r){ const m = v19DepMin(r.dep); return !(m != null && m < nowMin); }) : d.routes;
        if (today && !rest.length){
          h += '<div class="v7-empty">오늘 남은 버스가 없어요 · ' + v19NextDayBtn() + '</div>';
        } else {
          h += rest.map(function(r, i){ return busRow(r, today && i === 0, false); }).join('');
        }
        if (past.length){
          h += '<details style="margin-top:6px"><summary style="cursor:pointer;font-size:12px;font-weight:700;color:var(--v7sub)">지난 버스 ' + past.length + '편 보기</summary>'
            + past.map(function(r){ return busRow(r, false, true); }).join('') + '</details>';
        }
      } else if (d.reference && !(d.timetable && d.timetable.rows && d.timetable.rows.length)){
        const ref = d.reference;
        h += '<div style="padding:9px 0;border-top:1px solid var(--v7line)">'
          + '<div style="font-size:11.5px;font-weight:800;color:var(--head)">' + esc(d.from || '진주 시외버스터미널') + ' 출발</div>'
          + '<div style="font-size:13px;font-weight:700;padding-top:2px">' + esc(d.label || d.to) + ' 방면 <span style="font-weight:600;color:var(--v7sub)">' + (ref.trips ? '하루 ' + ref.trips + '회' : '직통 배차 미확인') + '</span></div>'
          + '<div style="font-size:12px;color:var(--v7sub);padding-top:3px">'
          + v19NowrapLine([(ref.first && ref.last ? '첫차 ' + ref.first + ' · 막차 ' + ref.last : ''), ref.duration ? '약 ' + ref.duration : '', ref.fare || ''])
          + '</div>'
          + (d.guide ? '<div class="v7-note" style="padding-top:6px">' + esc(d.guide) + '</div>' : '')
          + '</div>';
      }
      if (d.timetable && d.timetable.rows && d.timetable.rows.length){
        const ref = d.reference || {};
        const ttSel = v19TtSel(d.timetable);
        const ttRows = v19TtRows(d.timetable);
        const ttFirst = ttRows.length ? ttRows[0].dep : (d.timetable.first || '');
        const ttLast = ttRows.length ? ttRows[ttRows.length - 1].dep : (d.timetable.last || '');
        const ttName = ttSel === '전체' ? (d.label || d.to) : (V19_TERM_LABEL[ttSel] || ttSel);
        h += '<div class="v7-card" style="padding:11px 12px;margin-top:8px" id="ttCard">'
          + '<div style="padding-bottom:2px">'
            + '<div style="font-size:11.5px;font-weight:800;color:var(--head)">' + esc(d.from || '진주 시외버스터미널') + ' 출발</div>'
            + '<div style="font-size:13px;font-weight:700;padding-top:2px">' + esc(ttName) + ' 방면 <span style="font-weight:600;color:var(--v7sub)">' + (ttRows.length ? '하루 ' + ttRows.length + '회' : '직통 배차 미확인') + '</span></div>'
            + (ttFirst && ttLast ? '<div style="font-size:11.5px;color:var(--v7sub);padding-top:2px">' + esc(ttFirst + '~' + ttLast) + '</div>' : '')
            + (d.timetable.hasTo || !ref.fare ? '' : '<div style="font-size:11.5px;color:var(--v7sub);padding-top:1px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">' + esc(ref.fare) + '</div>')
          + '</div>'
          + v19TimetableHTML(d.timetable, v19DayOff(v19SelYmd()) === 0 ? v19NowMin() : null, d.from)
          + (d.guide ? '<div class="v7-note" style="padding-top:7px">' + esc(d.guide) + '</div>' : '')
          + '</div>';
      }
      /* v26 — 내일 이후는 TAGO가 당일 배차만 주므로 "배차가 등록돼 있지 않다"는 기본 안내 대신 날짜 이유를 밝힌다. */
      if (!d.live && v19DayOff(v19SelYmd()) !== 0){
        const hasTt = !!(d.timetable && d.timetable.rows && d.timetable.rows.length);
        h += '<div class="v7-note">' + esc(v19DateShort(v19SelYmd())) + ' 배차는 국토교통부 TAGO가 당일 배차만 제공해 실시간으로 나오지 않아요. '
          + (hasTt ? '아래 터미널 공개 시간표를 참고하고, ' : '') + '출발 전 예매 사이트에서 확인하세요.</div>';
      } else if (d.notice) h += '<div class="v7-note">' + esc(d.notice) + '</div>';
      if (d.reference) h += '<div class="v7-note">' + (d.timetable && d.timetable.rows && d.timetable.rows.length
        ? '위 시간표는 터미널 공개 자료 기준이에요 · 실제 출발 시각과 잔여석은 예매 사이트에서 확인하세요.'
        : '참고값 · 실제 출발 시각과 잔여석은 예매 사이트에서 확인하세요.') + '</div>';
    }
  }
  h += '</div>'
    + '<div class="row" style="padding-top:10px;flex-wrap:wrap;gap:6px">'
    + V19_BOOKINGS.map(function(b){
        return '<a class="pill' + (b.t.indexOf('코레일') === 0 ? ' dark' : '') + '" href="' + esc(b.u) + '" target="_blank" rel="noopener">' + esc(b.t) + ' ↗</a>';
      }).join('')
    + '</div></div>';
  return h;
}

function v19SchoolHTML(){
  return '<div class="v7-note" style="padding:12px 0 8px">학교 홈페이지 ‘찾아오시는 길’ 기준(' + esc(V17_BUS.checkedAt) + ' 확인) · 우리 학교 오는 길</div>'
    + '<div class="v7-card"><div style="padding:2px 15px">'
    + V17_BUS.routes.map(function(r, i){
        return '<div style="padding:11px 0' + (i < V17_BUS.routes.length - 1 ? ';border-bottom:1px solid var(--v7line)' : '') + '">'
          + '<div style="font-size:11.5px;font-weight:800;color:var(--head)">' + esc(r.from) + '</div>'
          + '<div style="font-size:13.5px;font-weight:700;padding-top:2px;overflow-wrap:anywhere">' + esc(r.bus.split('·').join('· ')) + '</div>'
          + '<div style="font-size:11.5px;color:var(--v7sub);line-height:1.55;padding-top:3px">' + esc(r.stop) + ' · ' + esc(r.taxi) + '</div></div>';
      }).join('')
    + '</div></div>'
    + '<div class="v7-card" style="padding:4px 15px;margin-top:10px">'
    + V17_BUS.links.map(function(l){
        return '<a class="asrc" href="' + esc(l.u) + '" target="_blank" rel="noopener"><span class="asrc-ct"><span class="asrc-t">' + esc(l.t) + ' ›</span>'
          + '<span class="asrc-s">' + esc(l.u.replace(/^https:\/\//, '')) + '</span></span></a>';
      }).join('')
    + '</div>'
    + '<div class="v7-card" style="padding:13px 15px;margin-top:10px"><div style="font-size:13px;font-weight:700">통학버스</div>'
    + '<div class="v7-note" style="padding-top:3px">학교 홈페이지에 통학버스 노선·시간표가 공개되어 있지 않습니다. 운행 여부는 학생성공센터(학생업무)에 문의하세요.</div>'
    + '<div class="row" style="padding-top:8px"><a class="pill" href="tel:055-751-2183">055-751-2183</a> <a class="pill" href="tel:055-751-2184">055-751-2184</a></div></div>'
    + '<div class="note">출처: <a href="' + esc(V17_BUS.source) + '" target="_blank" rel="noopener">연암공과대학교 찾아오시는 길</a> · 실시간 도착: 진주시 버스정보</div>';
}

function v19RenderLive(){
  const el = $('#busLiveWrap');
  if (!el) return;
  el.innerHTML = v19LiveHTML();
  $$('#busLiveWrap [data-bstop]').forEach(function(b){
    b.addEventListener('click', function(){ if (V19.stop === b.dataset.bstop) return; V19.stop = b.dataset.bstop; V19.live = null; v19LoadLive(false); });
  });
  const rf = $('#busLiveWrap [data-brefresh]');
  if (rf) rf.addEventListener('click', function(){ v19LoadLive(true); });
}

function v19RenderPlan(){
  const el = $('#busPlanWrap');
  if (!el) return;
  el.innerHTML = v19PlanHTML();
  $$('#busPlanWrap [data-bmode]').forEach(function(b){
    b.addEventListener('click', function(){ if (V19.mode === b.dataset.bmode) return; V19.mode = b.dataset.bmode; V19.plan = null; V19.planErr = ''; v19LoadPlan(); });
  });
  $$('#busPlanWrap [data-bdate]').forEach(function(b){
    b.addEventListener('click', function(){ v19SetDay(b.dataset.bdate); });
  });
  const pick = $('#busDayPick');
  if (pick) pick.addEventListener('change', function(){ if (pick.value) v19SetDay(pick.value.replace(/-/g, '')); });
  $$('#busPlanWrap [data-bcho]').forEach(function(b){
    b.addEventListener('click', function(){
      const key = V19.mode === 'train' ? 'train' : 'bus';
      if (V19.cho[key] === b.dataset.bcho) return;
      V19.cho[key] = b.dataset.bcho;
      const dests = V19.mode === 'train' ? V19_TRAIN_DESTS : V19_BUS_DESTS;
      const cur = V19.dest[V19.mode];
      if (b.dataset.bcho !== '전체' && v19ChoOf(cur) !== b.dataset.bcho){
        const first = dests.filter(function(d){ return v19ChoOf(d) === b.dataset.bcho; })[0];
        if (first){ V19.dest[V19.mode] = first; V19.plan = null; V19.planErr = ''; v19RenderPlan(); v19LoadPlan(); return; }
      }
      v19RenderPlan();
    });
  });
  $$('#busPlanWrap [data-bdest]').forEach(function(b){
    b.addEventListener('click', function(){
      if (V19.dest[V19.mode] === b.dataset.bdest) return;
      V19.dest[V19.mode] = b.dataset.bdest; V19.plan = null; V19.planErr = ''; v19LoadPlan();
    });
  });
  /* v41-10 — 부산 사상(서부)/노포(동부) 터미널 거르기(다시 조회하지 않고 표만 걸러낸다) */
  $$('#busPlanWrap [data-ttterm]').forEach(function(b){
    b.addEventListener('click', function(){
      if (V19.ttFilter === b.dataset.ttterm) return;
      V19.ttFilter = b.dataset.ttterm;
      v19RenderPlan();
    });
  });
}

function v19LoadLive(force){
  const seq = ++V19.liveSeq;
  V19.liveBusy = true; V19.liveErr = '';
  v19RenderLive();
  v19Fetch('/api/bus/arrival?stop=' + encodeURIComponent(V19.stop) + (force ? '&refresh=1' : ''))
    .then(function(d){
      if (seq !== V19.liveSeq) return;
      V19.liveBusy = false;
      if (d && d.ok) { V19.live = d; V19.liveErr = ''; }
      else { V19.live = null; V19.liveErr = (d && d.message) || '실시간 도착 정보를 받지 못했어요.'; }
      v19RenderLive();
    })
    .catch(function(){
      if (seq !== V19.liveSeq) return;
      V19.liveBusy = false; V19.liveErr = '진주시 버스정보에 연결하지 못했어요. 잠시 후 다시 시도해 주세요.';
      v19RenderLive();
    });
}

function v19LoadPlan(){
  const seq = ++V19.planSeq;
  const mode = V19.mode;
  const dest = V19.dest[mode];
  const date = v19SelYmd();
  V19.planBusy = true; V19.planErr = ''; V19.ttFilter = '전체';
  v19RenderPlan();
  const path = (mode === 'train' ? '/api/train/schedule?to=' : '/api/intercity/schedule?to=')
    + encodeURIComponent(dest) + '&date=' + date;
  v19Fetch(path)
    .then(function(d){
      if (seq !== V19.planSeq) return;
      V19.planBusy = false;
      if (d && d.ok) { V19.plan = d; V19.planErr = ''; }
      else { V19.plan = null; V19.planErr = (d && d.message) || '시간표를 받지 못했어요.'; }
      v19RenderPlan();
    })
    .catch(function(){
      if (seq !== V19.planSeq) return;
      V19.planBusy = false; V19.planErr = '시간표를 받지 못했어요. 잠시 후 다시 시도해 주세요.';
      v19RenderPlan();
    });
}

function openBusInfo(){
  V19.live = null; V19.liveErr = ''; V19.liveBusy = false; V19.liveSeq++;
  V19.plan = null; V19.planErr = ''; V19.planBusy = false; V19.planSeq++; V19.ttFilter = '전체';
  const html = '<div class="v7-note" style="padding:0 0 10px">학교 앞 정류장 도착 정보와 진주역·진주터미널 출발 시간표를 바로 보여 드려요. 예매는 맨 아래 버튼에서 해요.</div>'
    + '<div id="busLiveWrap"></div>'
    + '<div id="busPlanWrap" style="margin-top:10px"></div>'
    + v19SchoolHTML();
  openSheet('교통 · 버스', html);
  v19RenderLive();
  v19RenderPlan();
  v19LoadLive(false);
  v19LoadPlan();
}
