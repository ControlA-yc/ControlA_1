/* js/features/academic-calendar.js — 학사일정 데이터·D-day 계산·시험 기간 안내·달력 화면 */

/* v22 — 학사일정은 학교 홈페이지 학사일정(www.yc.ac.kr/www/scheduleList.do)·
   통합정보시스템(portal.yc.ac.kr) 학사일정·교무처 공지를 2026-11-27 원문 그대로 확인해 넣었다.
   원문에 없는 날짜·기간은 넣지 않는다(기말고사 포함). 2027-1학기 기말고사·성적·종강은 아직 공지 전이다. */
const ACADEMIC_SRC = {
  web: '학교 홈페이지 학사일정',
  portal: '통합정보시스템 학사일정',
  notice: '공지 33020(2026-11-24)'
};

const ACADEMIC = [
  { d:'2026-10-28~2026-11-03', t:'중간고사', src:'통합정보시스템 학사일정', checked:'2026-11-27' },
  { d:'2026-11-13', t:'중간고사 성적제출 마감', src:'통합정보시스템 학사일정', checked:'2026-11-27' },
  { d:'2026-11-17~2026-11-19', t:'중간고사 성적열람 및 이의신청', src:'통합정보시스템 학사일정', checked:'2026-11-27' },
  { d:'2026-11-25~2026-11-30', t:'겸임·강사 운영 점검 기간', src:'통합정보시스템 학사일정', checked:'2026-11-27' },
  { d:'2026-11-26', t:'수업 3/4선', src:'통합정보시스템 학사일정', checked:'2026-11-27' },
  { d:'2026-12-05', t:'수시 2차 면접', src:'학교 홈페이지 학사일정', checked:'2026-11-27' },
  { d:'2026-12-16~2026-12-22', t:'기말고사', src:'학교 홈페이지 학사일정 · 통합정보시스템 학사일정', checked:'2026-11-27' },
  { d:'2026-12-22', t:'수업 종료일(종강)', src:'학교 홈페이지 학사일정 · 통합정보시스템 학사일정', checked:'2026-11-27' },
  { d:'2026-12-25', t:'성탄절', src:'학교 홈페이지 학사일정 · 통합정보시스템 학사일정', checked:'2026-11-27' },
  { d:'2027-01-01', t:'신정', src:'통합정보시스템 학사일정', checked:'2026-11-27' },
  { d:'2027-01-04', t:'2학기 성적제출 마감', src:'통합정보시스템 학사일정', checked:'2026-11-27' },
  { d:'2027-01-04~2027-01-08', t:'2027-1학기 복학신청', src:'통합정보시스템 학사일정 · 공지 33020(2026-11-24)', checked:'2026-11-27' },
  { d:'2027-01-06~2027-01-08', t:'2학기 성적열람 및 이의신청', src:'통합정보시스템 학사일정 · 학교 홈페이지 학사일정', checked:'2026-11-27' },
  { d:'2027-01-13', t:'2학기 성적 및 졸업사정', src:'통합정보시스템 학사일정 · 학교 홈페이지 학사일정', checked:'2026-11-27' },
  { d:'2027-01-20', t:'교과목 CQI평가서·출석부 제출', src:'통합정보시스템 학사일정', checked:'2026-11-27' },
  { d:'2027-02-06~2027-02-08', t:'설연휴', src:'학교 홈페이지 학사일정 · 통합정보시스템 학사일정', checked:'2026-11-27' },
  { d:'2027-02-12', t:'제42회 학위수여식', src:'학교 홈페이지 학사일정 · 통합정보시스템 학사일정', checked:'2026-11-27' },
  { d:'2027-02-15', t:'2027-1학기 강의시간표 확인(이후 홈페이지 공지)', src:'공지 33020(2026-11-24)', checked:'2026-11-27' },
  { d:'2027-02-16~2027-02-18', t:'2027-1학기 수강신청', src:'학교 홈페이지 학사일정', checked:'2026-11-27' },
  { d:'2027-02-25', t:'제43회 입학식', src:'학교 홈페이지 학사일정 · 통합정보시스템 학사일정', checked:'2026-11-27' },
  { d:'2027-02-28', t:'휴학연기 신청기한', src:'공지 33020(2026-11-24)', checked:'2026-11-27' },
  { d:'2027-03-02', t:'2027-1학기 개강', src:'공지 33020(2026-11-24)', checked:'2026-11-27' }
];

function acadStart(a){ return dateOnly(String((a && a.d) || '').split('~')[0]); }

function acadEnd(a){ const p = String((a && a.d) || '').split('~'); return dateOnly(p[1] || p[0]); }

function acadState(a){
  const s = acadStart(a), e = acadEnd(a), t = todayStr();
  if (e < t) return 'past';
  if (s <= t && t <= e) return 'now';
  return 'future';
}

function acadSorted(){
  return ACADEMIC.slice().sort(function(x, y){
    return acadStart(x).localeCompare(acadStart(y)) || acadEnd(x).localeCompare(acadEnd(y));
  });
}

function acadUpcoming(){ return acadSorted().filter(function(a){ return acadState(a) !== 'past'; }); }

function acadPast(){ return acadSorted().filter(function(a){ return acadState(a) === 'past'; }).reverse(); }

function acadNextText(){
  const u = acadUpcoming();
  if (!u.length) return '학교 공지로 확인';
  const t = todayStr();
  const future = u.filter(function(a){ return acadStart(a) >= t; });
  if (future.length){
    const n = daysUntil(acadStart(future[0]));
    return '다음: ' + future[0].t + (n <= 0 ? ' D-day' : ' D-' + n);
  }
  const nowA = u.filter(function(a){ return acadState(a) === 'now'; })[0];
  return nowA ? '진행 중: ' + nowA.t : '학교 공지로 확인';
}

function acadRangeText(d){
  const p = String(d || '').split('~');
  if (p.length > 1) return fmtDate(p[0]) + '~' + fmtDate(p[1]);
  return fmtDate(p[0]);
}

/* 기말고사 기간 — 앱에 들어온 원문만 쓴다 */
function acadExamPeriod(){
  const up = acadSorted().filter(function(a){ return /기말고사/.test(a.t) && acadState(a) !== 'past'; });
  return up[0] || null;
}

function acadExamLine(){
  const a = acadExamPeriod();
  if (!a) return '';
  return '<div class="v7-note" style="padding-top:5px;color:var(--v7ink);font-weight:700">학교 기말고사 ' + esc(acadRangeText(a.d))
    + ' <span style="font-weight:600;color:var(--v7sub)">(출처: ' + esc(a.src) + ' · ' + esc(a.checked) + ' 확인)</span></div>';
}

/* v41-11 — 빈 강의실은 정규 개설강좌 시간표(TT_RAW)만 보므로, 시험이 치러지는 기간에는
   '빈 강의실'이 실제로는 시험장이거나 시험 준비로 닫혀 있을 수 있다.
   학사일정 원문(ACADEMIC)에 들어온 '중간고사'·'기말고사'·'보강'만 기간으로 본다.
   '중간고사 성적제출 마감'·'중간고사 성적열람 및 이의신청' 같은 파생 일정은 기간이 아니다(원문에 없는 기간은 만들지 않는다). */
const V411_EXAM_RE = /^(중간고사|기말고사|보강)(기간|주|수업|시험)?$/;

const V411_SOON_DAYS = 14;   /* 시험 기간이 이만큼 안으로 다가오면 예고한다 */

function v411ExamItems(){
  return acadSorted().filter(function(a){ return V411_EXAM_RE.test(String(a.t || '').replace(/\s+/g, '')); });
}

/* 기준일(없으면 오늘)의 시험 기간 — 그날이 기간 안이면 state 'now', 14일 안으로 다가오면 'soon', 아니면 null.
   겹치면 기간 안을 먼저, 그다음 가까운 기간을 쓴다. */
function examPeriodInfo(dateStr){
  const t = dateOnly(dateStr) || todayStr();
  const out = [];
  v411ExamItems().forEach(function(a){
    const s = acadStart(a), e = acadEnd(a);
    const kind = (String(a.t || '').replace(/\s+/g, '').match(/^(중간고사|기말고사|보강)/) || [''])[0];
    const it = { a: a, kind: kind || String(a.t || ''), start: s, end: e, dday: 0, state: '' };
    if (s <= t && t <= e){ it.state = 'now'; out.push(it); return; }
    if (s > t){
      const n = daysUntil(s);
      if (n <= V411_SOON_DAYS){ it.state = 'soon'; it.dday = n; out.push(it); }
    }
  });
  out.sort(function(x, y){
    if (x.state !== y.state) return x.state === 'now' ? -1 : 1;
    return x.start.localeCompare(y.start);
  });
  return out[0] || null;
}

function v411ExamRange(it){ return acadRangeText(it.a.d); }

function v411ExamName(it){ return it.kind + (it.start === it.end ? '' : ' 기간'); }

function v411DateText(d){
  const DT = ['일', '월', '화', '수', '목', '금', '토'];
  const x = new Date(dateOnly(d) + 'T00:00:00');
  return fmtDate(d) + ' ' + DT[x.getDay()];
}

/* 고른 요일(1=월 … 5=금)의 가장 가까운 날짜 — 이번 주 그 요일이 지났으면 다음 주 같은 요일. */
function v411DayDate(day){
  if (!(day >= 1 && day <= 5)) return '';
  const base = new Date(todayStr() + 'T00:00:00');
  let diff = day - base.getDay();
  if (diff < 0) diff += 7;
  const t = new Date(base.getTime() + diff * 86400000);
  return t.getFullYear() + '-' + pad(t.getMonth() + 1) + '-' + pad(t.getDate());
}

function v411ExamCard(it, selDate){
  const name = v411ExamName(it), range = v411ExamRange(it);
  const now = it.state === 'now';
  if (!now){
    return '<div class="v411-exm soon" id="freeExamNotice" data-exam="soon">'
      + '<div class="v411-exm-h"><span class="v411-exm-t">' + esc(name + ' ' + range) + '</span>'
      + '<span class="v411-exm-dd">D-' + it.dday + '</span></div>'
      + '<div class="v411-exm-b">' + esc('시험 기간에는 정규 시간표상 빈 강의실에서도 시험이 치러질 수 있어요.') + '</div>'
      + '</div>';
  }
  const head = (selDate && selDate !== todayStr())
    ? '고른 날(' + v411DateText(selDate) + ')은 ' + name + '(' + range + ')이에요'
    : '지금은 ' + name + '(' + range + ')이에요';
  return '<div class="v411-exm" id="freeExamNotice" data-exam="now">'
    + '<div class="v411-exm-h"><span class="v411-exm-t">' + esc(head) + '</span>'
    + '<span class="v411-exm-dd">진행 중</span></div>'
    + '<div class="v411-exm-b">' + esc('정규 시간표상 빈 강의실에서도 시험이 치러질 수 있어요. 학과·교수님 공지를 먼저 확인하세요.') + '</div>'
    + '<div class="v411-exm-s">' + esc('학사일정 원문(출처: ' + (it.a.src || '학사일정') + ' · ' + (it.a.checked || '') + ' 확인) 기준') + '</div>'
    + '</div>';
}

/* 빈 강의실 시트 맨 위의 시험 기간 안내(해당 없으면 '').
   오늘이 기간 안 → '지금은 …', 오늘은 아니지만 고른 요일이 기간 안 → '고른 날(…)은 …',
   14일 안으로 다가오면 한 줄 예고. */
function v411FreeExamHTML(day){
  const td = examPeriodInfo();
  const selDate = v411DayDate(day);
  const sel = selDate ? examPeriodInfo(selDate) : null;
  if (td && td.state === 'now') return v411ExamCard(td, '');
  if (sel && sel.state === 'now') return v411ExamCard(sel, selDate);
  if (td && td.state === 'soon') return v411ExamCard(td, '');
  return '';
}

/* v41-17 — 학사일정을 달력으로 (사용자 #33274 "학사일정 누르면 달력 느낌으로 정리돼서 보이면 좋겠음").
   · 한 달 그리드(일~토) 위에 일정이 있는 날은 점과 옅은 바탕, 오늘은 테두리, 고른 날은 진한 바탕
   · 이전/다음 달 이동 · [오늘] · 날짜를 누르면 그 날 일정 카드, 안 누르면 그 달 일정을 날짜별로
   · 값은 ACADEMIC(학교 원문 확인분)만 쓴다 — 없는 일정은 만들지 않는다. */
const V42_CAL = { month: '', sel: '' };

function v42CalPad(n){ return String(n).padStart(2, '0'); }

function v42CalShift(month, delta){
  const p = String(month || '').split('-');
  let y = Number(p[0]) || new Date().getFullYear();
  let m = (Number(p[1]) || 1) + delta;
  while (m < 1){ m += 12; y -= 1; }
  while (m > 12){ m -= 12; y += 1; }
  return y + '-' + v42CalPad(m);
}

function v42CalNext(dateStr){
  const d = new Date(dateOnly(dateStr) + 'T00:00:00');
  d.setDate(d.getDate() + 1);
  return d.getFullYear() + '-' + v42CalPad(d.getMonth() + 1) + '-' + v42CalPad(d.getDate());
}

function v42CalMonthLabel(month){
  const p = String(month || '').split('-');
  return (Number(p[0]) || '') + '년 ' + (Number(p[1]) || '') + '월';
}

function v42CalWeekday(dateStr){
  const d = new Date(dateOnly(dateStr) + 'T00:00:00');
  return ['일', '월', '화', '수', '목', '금', '토'][d.getDay()] || '';
}

/* 날짜별 일정 — 기간 일정은 기간 안의 날마다 넣는다(최대 70일까지만). */
function v42CalMap(){
  const map = {};
  acadSorted().forEach(function(a){
    const s = acadStart(a);
    const e = acadEnd(a) || s;
    let cur = s;
    let guard = 0;
    while (cur && s <= e && cur <= e && guard++ < 70){
      (map[cur] = map[cur] || []).push(a);
      cur = v42CalNext(cur);
    }
  });
  return map;
}

function v42CalGrid(month){
  const p = String(month || '').split('-');
  const y = Number(p[0]) || new Date().getFullYear();
  const m = Number(p[1]) || (new Date().getMonth() + 1);
  const first = new Date(y, m - 1, 1);
  const cells = [];
  for (let i = 0; i < first.getDay(); i++) cells.push('');
  const last = new Date(y, m, 0).getDate();
  for (let d = 1; d <= last; d++) cells.push(y + '-' + v42CalPad(m) + '-' + v42CalPad(d));
  while (cells.length % 7) cells.push('');
  return cells;
}

function v42CalItem(a, withDate){
  const st = acadState(a);
  const badge = st === 'now' ? ' <span class="badge-soft">진행 중</span>' : ddayTag(acadStart(a));
  return '<div class="v42-item" data-acad="1">'
    + '<div style="display:flex;align-items:flex-start;gap:8px">'
    + '<div style="flex:1;min-width:0">'
    + '<div style="font-size:13px;font-weight:800;color:var(--v7ink);word-break:keep-all">' + esc(a.t) + badge + '</div>'
    + '<div class="v7-note" style="padding:2px 0 0;word-break:keep-all;overflow-wrap:anywhere">'
    + (withDate ? esc(acadRangeText(a.d)) + ' · ' : '') + esc(a.src) + ' · 확인 ' + esc(a.checked) + '</div></div>'
    + '</div></div>';
}

function v42CalList(month, sel){
  const map = v42CalMap();
  if (sel){
    const list = map[sel] || [];
    const head = '<div class="v7-h" style="padding:14px 2px 0"><h2>' + (Number(sel.split('-')[1])) + '월 ' + (Number(sel.split('-')[2])) + '일 '
      + esc(v42CalWeekday(sel)) + '요일 <span>' + (acadState({ d: sel }) === 'past' ? '지난 날' : '') + '</span></h2></div>';
    if (!list.length) return head + '<div class="v7-card"><div class="v7-empty">이 날은 학사일정이 없어요.</div></div>';
    return head + '<div class="v7-card" style="padding:4px 15px 8px">' + list.map(function(a){ return v42CalItem(a, true); }).join('') + '</div>';
  }
  const all = acadSorted().filter(function(a){ return acadStart(a).slice(0, 7) === month || acadEnd(a).slice(0, 7) === month || (acadStart(a) <= month + '-31' && acadEnd(a) >= month + '-01'); });
  const head = '<div class="v7-h" style="padding:14px 2px 0"><h2>' + v42CalMonthLabel(month) + ' 일정 <span>' + all.length + '개</span></h2></div>';
  if (!all.length) return head + '<div class="v7-card"><div class="v7-empty">이 달에는 앱에 들어온 학사일정이 없어요. 학교 공지로 확인해 주세요.</div></div>';
  return head + '<div class="v7-card" style="padding:4px 15px 8px">' + all.map(function(a){ return v42CalItem(a, true); }).join('') + '</div>';
}

function v42CalHTML(){
  const month = V42_CAL.month || todayStr().slice(0, 7);
  const sel = V42_CAL.sel || '';
  const map = v42CalMap();
  const cells = v42CalGrid(month);
  const today = todayStr();
  const nextA = acadUpcoming()[0] || null;
  let h = '<div class="v7-note" style="padding:0 0 9px">학교 홈페이지·통합정보시스템 학사일정(2026-11-27 확인)입니다. 날짜를 누르면 그 날 일정만 보여 드려요.'
    + (nextA ? '<br>다음 일정: <b>' + esc(nextA.t) + '</b> · ' + esc(acadRangeText(nextA.d)) + ' '
        + (acadState(nextA) === 'now' ? '<span class="badge-soft">진행 중</span>' : ddayTag(acadStart(nextA))) : '')
    + '</div>';
  h += '<div class="v7-card" style="padding:11px 11px 12px">'
    + '<div class="v42-cal-h">'
    + '<button class="v42-nav" type="button" data-cal="prev" aria-label="이전 달">‹</button>'
    + '<b>' + v42CalMonthLabel(month) + '</b>'
    + '<button class="v42-nav" type="button" data-cal="next" aria-label="다음 달">›</button>'
    + '<button class="v42-today" type="button" data-cal="today">오늘</button>'
    + '</div>'
    + '<div class="v42-grid v42-wd"><span class="sun">일</span><span>월</span><span>화</span><span>수</span><span>목</span><span>금</span><span class="sat">토</span></div>'
    + '<div class="v42-grid" style="padding-top:2px">';
  cells.forEach(function(d){
    if (!d){ h += '<span class="v42-day empty" aria-hidden="true"></span>'; return; }
    const wd = new Date(d + 'T00:00:00').getDay();
    const has = !!(map[d] && map[d].length);
    const cls = 'v42-day' + (has ? ' has' : '') + (d === today ? ' today' : '') + (d === sel ? ' sel' : '') + (wd === 0 ? ' sun' : (wd === 6 ? ' sat' : ''));
    const label = d.slice(5).replace('-', '월 ') + '일' + (has ? ' · 일정 ' + map[d].length + '개' : '') + (d === today ? ' · 오늘' : '');
    h += '<button class="' + cls + '" type="button" data-cal="day" data-date="' + d + '" aria-label="' + esc(label) + '"' + (d === sel ? ' aria-pressed="true"' : '') + '>'
      + '<span class="n">' + Number(d.slice(8)) + '</span>' + (has ? '<i class="dot"></i>' : '') + '</button>';
  });
  h += '</div>'
    + '<div class="v42-legend"><span><i></i>학사일정</span><span>테두리 = 오늘</span><span>진한 칸 = 고른 날</span></div>'
    + '</div>';
  h += v42CalList(month, sel);
  h += '<div class="note">시험·성적·수강신청 기간은 학교 공지와 함께 확인하세요. 이전 달 일정은 ‹ 로 넘겨 볼 수 있습니다.</div>';
  return h;
}

function v42CalBind(){
  const body = $('#sheetBody');
  if (!body) return;
  body.querySelectorAll('[data-cal]').forEach(function(b){
    b.addEventListener('click', function(){
      const act = b.dataset.cal;
      if (act === 'prev'){ V42_CAL.month = v42CalShift(V42_CAL.month, -1); V42_CAL.sel = ''; }
      else if (act === 'next'){ V42_CAL.month = v42CalShift(V42_CAL.month, 1); V42_CAL.sel = ''; }
      else if (act === 'today'){ V42_CAL.month = todayStr().slice(0, 7); V42_CAL.sel = todayStr(); }
      else if (act === 'day'){
        const d = b.dataset.date || '';
        V42_CAL.sel = (V42_CAL.sel === d) ? '' : d;
        if (V42_CAL.sel) V42_CAL.month = V42_CAL.sel.slice(0, 7);
      }
      const keep = body.scrollTop;
      body.innerHTML = v42CalHTML();
      v42CalBind();
      body.scrollTop = keep;
    });
  });
}

function v7Calendar(){
  const t = todayStr();
  V42_CAL.month = t.slice(0, 7);
  V42_CAL.sel = '';
  openSheet('학사일정', v42CalHTML());
  v42CalBind();
}
