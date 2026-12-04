// 학교 홈페이지 학사일정 받아 오기 (오늘 기준, 6시간마다)
const ACAD_TTL = 6 * 60 * 60 * 1000;
function acadUse(c){
  if (!c || !Array.isArray(c.items) || !c.items.length) return false;
  ACADEMIC.length = 0;
  c.items.forEach(x => { if (x && typeof x.d === 'string' && typeof x.t === 'string') ACADEMIC.push({ d:x.d, t:x.t }); });
  const at = new Date(c.at);
  ACADEMIC_SOURCE = '학교 홈페이지 학사일정 (' + (at.getMonth() + 1) + '.' + at.getDate() + ' ' + pad(at.getHours()) + ':' + pad(at.getMinutes()) + ' 받음)';
  return true;
}
async function loadAcademic(force){
  const c = store.get(KEYS.academic, null);
  const month = todayStr().slice(0, 7);
  if (c) acadUse(c);
  if (!force && c && c.month === month && Date.now() - c.at < ACAD_TTL) return;
  if (location.protocol === 'file:'){ ACAD.error = !ACADEMIC.length; return; }
  ACAD.loading = true; ACAD.error = false;
  if (!ACADEMIC.length && (state.view === 'calendar' || state.view === 'home') && !$('#layer')) rerender();
  let ok = false;
  try{
    const res = await fetch(API + '/api/academic?month=' + month, { cache:'no-store' });
    const d = await readJson(res);
    if (d && d.ok && Array.isArray(d.items) && d.items.length){
      const next = { at:Date.now(), month, items:d.items };
      store.set(KEYS.academic, next);
      ok = acadUse(next);
    }
  }catch(e){}
  ACAD.loading = false;
  ACAD.error = !ok && !ACADEMIC.length;
  if ((state.view === 'calendar' || state.view === 'home') && !$('#layer')) rerender();
}

// 받은 학사일정이 하나도 없을 때 보여 줄 안내
function acadEmptyHTML(fallback){
  if (ACADEMIC.length) return '<p class="muted pad">' + fallback + '</p>';
  if (ACAD.loading) return '<p class="muted pad">학사일정을 불러오는 중이에요…</p>';
  if (ACAD.error) return '<p class="muted pad">학사일정을 불러오지 못했어요. <button type="button" class="link" data-acad-retry>다시 시도</button></p>';
  return '<p class="muted pad">' + fallback + '</p>';
}

function acadStart(a){ return a.d.split('~')[0]; }
function acadEnd(a){ const p = a.d.split('~'); return p[1] || p[0]; }

function acadState(a){
  const t = todayStr();
  if (acadEnd(a) < t) return 'past';
  if (acadStart(a) <= t) return 'now';
  return 'future';
}

function acadSorted(){
  return ACADEMIC.slice().sort((x, y) => acadStart(x).localeCompare(acadStart(y)) || acadEnd(x).localeCompare(acadEnd(y)));
}

function acadUpcoming(limit){ return acadSorted().filter(a => acadState(a) !== 'past').slice(0, limit || 99); }

function acadKind(a){
  if (/고사|시험/.test(a.t) && !/성적/.test(a.t)) return 'exam';
  if (/성탄|신정|설|추석|연휴|공휴/.test(a.t)) return 'holiday';
  if (/수강신청|복학|휴학|신청/.test(a.t)) return 'apply';
  if (/개강|종강|종료|입학|학위/.test(a.t)) return 'milestone';
  return 'etc';
}

function acadRange(a){
  const s = acadStart(a), e = acadEnd(a);
  const f = d => { const x = parseDate(d); return (x.getMonth() + 1) + '.' + x.getDate() + '(' + WEEKDAY[x.getDay()] + ')'; };
  return s === e ? f(s) : f(s) + ' – ' + f(e);
}

function acadBadge(a){
  const st = acadState(a);
  if (st === 'now') return '<span class="dday hot">진행 중</span>';
  if (st === 'past') return '<span class="dday past">지남</span>';
  const n = daysUntil(acadStart(a));
  return '<span class="dday' + (n <= 7 ? ' warm' : '') + '">' + ddayText(n) + '</span>';
}

function acadRowHTML(a){
  return '<div class="acad-row k-' + acadKind(a) + ' ' + acadState(a) + '"><i class="acad-dot"></i>'
    + '<div class="acad-main"><b>' + esc(a.t) + '</b><small>' + acadRange(a) + '</small></div>' + acadBadge(a) + '</div>';
}

function acadMonthHTML(ym){
  const y = +ym.slice(0, 4), m = +ym.slice(4, 6) - 1;
  const first = new Date(y, m, 1);
  const start = new Date(y, m, 1 - first.getDay());
  const today = todayStr();
  const list = acadSorted();
  let h = '<div class="cal-grid">' + WEEKDAY.map((d, i) => '<div class="cal-wd' + (i === 0 ? ' sun' : i === 6 ? ' sat' : '') + '">' + d + '</div>').join('');
  for (let i = 0; i < 42; i++){
    const d = new Date(start.getFullYear(), start.getMonth(), start.getDate() + i);
    const k = ymd(d);
    const ev = list.filter(a => acadStart(a) <= k && k <= acadEnd(a));
    const out = d.getMonth() !== m;
    h += '<div class="cal-day' + (out ? ' out' : '') + (k === today ? ' today' : '') + (d.getDay() === 0 ? ' sun' : d.getDay() === 6 ? ' sat' : '') + '">'
      + '<span class="cal-num">' + d.getDate() + '</span>'
      + ev.slice(0, UI.desktop ? 3 : 2).map(a => '<span class="cal-ev k-' + acadKind(a) + '" title="' + esc(a.t) + '">' + (UI.desktop ? esc(a.t) : '') + '</span>').join('')
      + '</div>';
    if (i === 34 && new Date(start.getFullYear(), start.getMonth(), start.getDate() + 35).getMonth() !== m) break;
  }
  return h + '</div>';
}

function acadMonthList(ym){
  const s = ym.slice(0, 4) + '-' + ym.slice(4, 6) + '-01';
  const e = ym.slice(0, 4) + '-' + ym.slice(4, 6) + '-31';
  return acadSorted().filter(a => acadStart(a) <= e && acadEnd(a) >= s);
}

function acadLegend(){
  return '<div class="cal-legend"><span class="k-exam">시험</span><span class="k-apply">신청</span><span class="k-milestone">개강·종강</span><span class="k-holiday">휴일</span><span class="k-etc">기타</span></div>';
}

PAGES.calendar = {
  render(main){
    if (!state.calYm) state.calYm = ymdCompact(new Date()).slice(0, 6);
    const ym = state.calYm;
    const y = +ym.slice(0, 4), m = +ym.slice(4, 6);
    const nav = '<div class="week-nav"><button type="button" class="icon-btn" data-cal="-1" aria-label="이전 달">' + icon('chevronL') + '</button>'
      + '<b>' + y + '년 ' + m + '월</b><button type="button" class="icon-btn" data-cal="1" aria-label="다음 달">' + icon('chevronR') + '</button>'
      + (ym !== ymdCompact(new Date()).slice(0, 6) ? '<button type="button" class="btn ghost sm" data-cal="0">이번 달</button>' : '') + '</div>';
    const monthEv = acadMonthList(ym);
    const monthList = monthEv.length ? monthEv.map(acadRowHTML).join('') : acadEmptyHTML('이 달에는 등록된 학사일정이 없어요.');
    const up = acadUpcoming(8);
    const upList = up.length ? up.map(acadRowHTML).join('') : acadEmptyHTML('남은 학사일정이 없어요.');
    const src = ACADEMIC_SOURCE ? '<p class="muted small acad-src">출처: ' + esc(ACADEMIC_SOURCE) + '. 바뀔 수 있으니 중요한 일정은 학교 공지를 함께 확인해 주세요.</p>' : '';
    if (UI.desktop){
      main.innerHTML = pageHead('학사일정', '학교 홈페이지 학사일정을 오늘 날짜 기준으로 받아 와요.')
        + '<div class="cal-layout"><section class="card">' + nav + acadMonthHTML(ym) + acadLegend() + '</section>'
        + '<aside class="cal-side"><section class="card"><div class="sec-head"><h2>' + m + '월 일정</h2><span>' + monthEv.length + '개</span></div>' + monthList + '</section>'
        + '<section class="card"><div class="sec-head"><h2>다가오는 일정</h2></div>' + upList + src + '</section></aside></div>';
    } else {
      main.innerHTML = '<div class="page"><section class="card">' + nav + acadMonthHTML(ym) + acadLegend() + '</section>'
        + '<section class="card"><div class="sec-head"><h2>' + m + '월 일정</h2><span>' + monthEv.length + '개</span></div>' + monthList + '</section>'
        + '<section class="card"><div class="sec-head"><h2>다가오는 일정</h2></div>' + upList + src + '</section></div>';
    }
    $$('[data-cal]', main).forEach(b => b.addEventListener('click', function(){
      const step = +b.getAttribute('data-cal');
      if (step === 0) state.calYm = ymdCompact(new Date()).slice(0, 6);
      else { const d = new Date(y, m - 1 + step, 1); state.calYm = ymdCompact(d).slice(0, 6); }
      rerender();
    }));
  }
};

// '다시 시도' (학사일정 페이지·홈 카드 공통)
document.addEventListener('click', function(e){
  const b = e.target.closest && e.target.closest('[data-acad-retry]');
  if (!b) return;
  e.preventDefault(); e.stopPropagation();
  loadAcademic(true);
});
