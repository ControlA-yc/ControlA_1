/* js/features/meal/screen.js — 학식 화면(한 달 달력·하루 식단) */

/* ---------- 학식 화면(주간) ---------- */
/* v24 — 사용자 "한 달 기준으로 표로 정리 / 오늘의 식단은 크게"
   · 밀케어 식단은 하루(MENU_DT) 단위로만 받는다. Worker(/api/yc/meal)는 하루(date=)와
     주 월~일(week=1&date=) 조회만 있고 '한 달' 파라미터는 없다(worker.js 확인, 2026-11-28).
     그래서 이 화면은 달력 격자에 필요한 주(보통 5~6주)를 week=1 로 받아 이어 붙인다.
   · 밀케어는 보통 다음 주까지만 미리 올라와 있고, 그 뒤 날짜는 빈 목록으로 온다.
     → 주말은 '미운영', 평일 빈 날은 '아직 미등록'으로 사실대로 나눠 보여 준다(없는 메뉴를 만들지 않는다). */
const V24M = { ym:'', days:{}, weeks:{}, busy:false, sel:'', seq:0 };

const V24M_TTL = 3 * 3600 * 1000;

function v24ParseYmd(s){
  const t = String(s || '');
  return t.length === 8 ? new Date(+t.slice(0, 4), +t.slice(4, 6) - 1, +t.slice(6, 8)) : null;
}

function v24DayMeals(day){ return (day && day.meals) ? day.meals : []; }

function v24Weekend(d){ return !!d && (d.getDay() === 0 || d.getDay() === 6); }

/* 이 달 달력 격자: 1일이 든 주 월요일 ~ 말일이 든 주 일요일 */
function v24MonthGrid(ym){
  const y = +String(ym).slice(0, 4), m = +String(ym).slice(4, 6);
  const first = new Date(y, m - 1, 1);
  const last = new Date(y, m, 0);
  const start = v7Monday(first);
  const lastMon = v7Monday(last);
  const end = new Date(lastMon.getFullYear(), lastMon.getMonth(), lastMon.getDate() + 6);
  return { first: first, last: last, start: start, end: end };
}

function v24MealSave(){
  try {
    const weeks = {};
    Object.keys(V24M.weeks).forEach(function(k){
      const w = V24M.weeks[k];
      if (w && w.days) weeks[k] = { days: w.days, at: w.at || Date.now() };
    });
    localStorage.setItem('yc.meal.m24', JSON.stringify({ at: Date.now(), weeks: weeks }));
  } catch(e){}
}

function v24MealLoadCached(){
  try {
    const o = JSON.parse(localStorage.getItem('yc.meal.m24') || 'null');
    if (!o || !o.weeks) return;
    Object.keys(o.weeks).forEach(function(k){
      const w = o.weeks[k];
      if (!w || !w.days) return;
      const cur = V24M.weeks[k];
      if (!cur || (cur.at || 0) < (w.at || 0)) V24M.weeks[k] = w;
    });
  } catch(e){}
}

/* 주 응답을 달력용으로 넘긴다(오늘 주는 v7MealFetch 결과를 그대로 쓴다) */
function v24IngestWeek(w){
  if (!w || !w.days || !w.start) return;
  V24M.weeks[String(w.start)] = { days: w.days, at: Date.now() };
  V24M.days = v24BuildDays(V24M.ym);
}

function v24BuildDays(ym){
  const out = {};
  if (!ym) return out;
  const g = v24MonthGrid(ym);
  for (let t = new Date(g.start); t <= g.end; t.setDate(t.getDate() + 1)){
    const k = v7Ymd(t);
    const w = V24M.weeks[v7Ymd(v7Monday(t))];
    if (!w) continue;
    if (w.error) { out[k] = { date: k, meals: [], error: w.error }; continue; }
    const found = (w.days || []).filter(function(x){ return x && String(x.date) === k; })[0];
    out[k] = found || { date: k, meals: [] };
  }
  return out;
}

async function v24LoadMonth(ym, force){
  if (!ym) return;
  V24M.ym = ym;
  V24M.seq += 1;
  const seq = V24M.seq;
  const g = v24MonthGrid(ym);
  const need = [];
  for (let t = new Date(g.start); t <= g.end; t.setDate(t.getDate() + 7)){
    const k = v7Ymd(t);
    const w = V24M.weeks[k];
    if (force || !w || !w.days || (w.at && Date.now() - w.at > V24M_TTL)) need.push(k);
  }
  V24M.days = v24BuildDays(ym);
  if (!need.length){ V24M.busy = false; v24Paint(); return; }
  V24M.busy = true;
  v24Paint();
  const res = await Promise.all(need.map(function(k){
    return fetch(YC_API + '/api/yc/meal?week=1&date=' + k + (force ? '&refresh=1' : ''))
      .then(function(r){ return r.json(); })
      .then(function(d){ return { k: k, d: d }; })
      .catch(function(){ return { k: k, d: null }; });
  }));
  if (seq !== V24M.seq) return;             /* 그사이 다른 달을 열었으면 버린다 */
  res.forEach(function(x){
    if (x.d && x.d.ok && x.d.days && x.d.days.length) V24M.weeks[x.k] = { days: x.d.days, at: Date.now() };
    else V24M.weeks[x.k] = { days: [], at: Date.now(), error: (x.d && (x.d.error || x.d.message)) || '식단을 불러오지 못했어요' };
  });
  V24M.busy = false;
  V24M.days = v24BuildDays(V24M.ym);
  v24MealSave();
  v24Paint();
}

function v24MonthSummary(ym){
  const g = v24MonthGrid(ym);
  let reg = 0, none = 0, we = 0, miss = 0, unknown = 0;
  for (let d = new Date(g.first); d <= g.last; d.setDate(d.getDate() + 1)){
    const day = V24M.days[v7Ymd(d)];
    if (!day){ unknown += 1; continue; }
    if (v24DayMeals(day).length) reg += 1;
    else if (day.error) miss += 1;
    else if (v24Weekend(d)) we += 1;
    else none += 1;
  }
  const total = reg + none + we + miss + unknown;
  let s = '이 달 ' + total + '일 중 <b>식단 등록 ' + reg + '일</b>';
  if (we) s += ' · 주말 ' + we + '일';
  if (none) s += ' · 평일 미등록 ' + none + '일';
  if (miss) s += ' · 조회 실패 ' + miss + '일';
  if (unknown) s += ' · 확인 전 ' + unknown + '일';
  s += '<br>밀케어는 보통 다음 주까지만 미리 올라옵니다. 등록 전 날짜는 비워 두었습니다.';
  return s;
}

function v24MonthHTML(){
  const ym = V24M.ym || v7Ymd(new Date()).slice(0, 6);
  const y = +ym.slice(0, 4), m = +ym.slice(4, 6);
  const g = v24MonthGrid(ym);
  const todayYmd = v7Ymd(new Date());
  const DN = ['월', '화', '수', '목', '금', '토', '일'];
  let h = '<div class="mo"><div class="mo-h">'
    + '<button type="button" data-mm="-1" aria-label="이전 달">‹</button>'
    + '<div class="mo-t">' + y + '년 ' + m + '월' + (V24M.busy ? '<span>불러오는 중…</span>' : '') + '</div>'
    + '<button type="button" data-mm="1" aria-label="다음 달">›</button></div>'
    + '<div class="mo-dow">' + DN.map(function(x, i){ return '<span' + (i >= 5 ? ' class="we"' : '') + '>' + x + '</span>'; }).join('') + '</div>'
    + '<div class="mo-g">';
  for (let t = new Date(g.start); t <= g.end; t.setDate(t.getDate() + 1)){
    const k = v7Ymd(t);
    const day = V24M.days[k];
    const n = v24DayMeals(day).length;
    const we = v24Weekend(t);
    const cls = ['c'];
    if (t.getMonth() !== m - 1) cls.push('out');
    if (we) cls.push('we');
    if (n) cls.push('on'); else if (day) cls.push(day.error ? 'err' : 'none');
    if (k === todayYmd) cls.push('today');
    if (k === V24M.sel) cls.push('sel');
    const lbl = (t.getMonth() + 1) + '월 ' + t.getDate() + '일' + (n ? ' 식단 ' + n + '개' : (day ? (we ? ' 주말' : ' 식단 없음') : ''));
    h += '<button type="button" class="' + cls.join(' ') + '" data-mday="' + k + '" aria-label="' + esc(lbl) + '">'
      + '<span class="n">' + t.getDate() + '</span>'
      + '<span class="b">' + (t.getMonth() !== m - 1 ? '' : (n ? n + '식' : (day ? (day.error ? '!' : (we ? '–' : '·')) : ''))) + '</span></button>';
  }
  h += '</div>'
    + '<div class="mo-leg">'
    + '<span><i style="background:var(--linegreen);border:1px solid #9ecfb7"></i>식단 등록</span>'
    + '<span><i style="background:var(--card);border:1px solid var(--v7line2)"></i>평일 미등록</span>'
    + '<span><i style="background:var(--s3);border:1px solid var(--v7line2)"></i>주말</span>'
    + '</div>'
    + '<div class="mo-f">' + v24MonthSummary(ym) + '</div></div>';
  return h;
}

function v24DayCard(day, o){
  o = o || {};
  const ymd = String((day && day.date) || o.ymd || '');
  const d = v24ParseYmd(ymd);
  const today = ymd === v7Ymd(new Date());
  const meals = v24DayMeals(day);
  /* '운영 중'·'배식 끝'은 오늘 날짜일 때만 따진다(다른 날짜에 지금 시각을 붙이지 않는다) */
  const now = (today && meals.length) ? v7MealNow(day) : null;
  const min = v7NowMin();
  const lastTo = meals.length ? v7MealMin((meals[meals.length - 1] || {}).to) : null;
  let h = '<div class="mealc' + (o.big ? ' mealc-big' : '') + '"><div class="mealc-h"><div class="mealc-d">'
    + (d ? (d.getMonth() + 1) + '월 ' + d.getDate() + '일 <b>' + dayName(d.getDay()) + '요일</b>' : '식단')
    + (today && o.big ? '<span class="mealc-tag">오늘</span>' : '')
    + '</div>';
  let st;
  if (meals.length) st = today ? (now ? '지금 ' + now.name + ' 운영 중' : (lastTo != null && min >= lastTo ? '배식 끝' : '배식 전')) : meals.length + '식';
  else if (day && day.error) st = '조회 실패';
  else if (d && v24Weekend(d)) st = '주말 미운영';
  else st = '식단 없음';
  h += '<span class="mealc-st' + (now ? ' on' : '') + '">' + esc(st) + '</span></div>';
  if (!day || !meals.length){
    const why = !day ? (V24M.busy ? '식단을 불러오는 중…' : '이 주의 식단을 아직 불러오지 못했어요.')
      : day.error ? '식단을 불러오지 못했어요. (' + esc(day.error) + ')'
      : (d && v24Weekend(d)) ? '주말은 학생식당을 운영하지 않아요.'
      : '이 날 식단은 아직 등록되지 않았어요.';
    /* 오늘 식단이 없으면(주말·공휴일) 다음 배식일을 함께 알려 준다 */
    let nxt = '';
    if (today && day && !day.error && V7S.mealWeek){
      const nx = v7MealNext(V7S.mealWeek, day.date);
      if (nx) nxt = '<div class="ml-next" style="border:0;margin:12px 0 0;padding:0">다음 식사 · ' + esc(nx.label)
        + (nx.time ? ' <span style="font-weight:600;color:var(--v7sub)">' + esc(nx.time) + '</span>' : '')
        + (nx.menu ? '<div class="sub" style="font-weight:600;padding-top:2px">' + esc(nx.menu) + '</div>' : '') + '</div>';
    }
    h += '<div class="mealc-e">' + why
      + (day && !day.error && !(d && v24Weekend(d))
          ? '<br><span class="sub">주말·공휴일·방학이면 운영하지 않고, 그 밖의 날은 밀케어에 아직 올라오지 않은 것입니다.</span>'
          : '')
      + nxt
      + '</div>';
    return h + '</div>';
  }
  h += '<div class="mealc-b">';
  /* 그날 마지막 배식이 끝났으면 다음 식사 안내(v22 동작 유지) */
  if (today && !now && lastTo != null && min >= lastTo){
    const nextMeal = v7MealNext(V7S.mealWeek, day.date);
    h += '<div class="ml-next">'
      + (nextMeal
          ? '다음 식사 · ' + esc(nextMeal.label) + (nextMeal.time ? ' <span style="font-weight:600;color:var(--v7sub)">' + esc(nextMeal.time) + '</span>' : '')
            + (nextMeal.menu ? '<div style="font-weight:600;color:var(--v7sub);font-size:11.5px">' + esc(nextMeal.menu) + '</div>' : '')
          : '오늘 배식 끝 — 다음 식단은 아직 안 올라왔어요')
      + '</div>';
  }
  meals.forEach(function(m){
    const isNow = now && now.code === m.code;
    const a = v7HmToMin(m.from), b = v7HmToMin(m.to);
    const passed = today && b != null && min >= b && !isNow;
    h += '<div class="ml"' + (passed ? ' style="opacity:.55"' : '') + '>'
      + '<div class="ml-h"><span class="k">' + esc(m.name) + '</span>'
      + (a != null ? '<span class="t">' + esc(v7Hm(a)) + '~' + esc(v7Hm(b)) + '</span>' : '')
      + (isNow ? '<span class="ml-live">운영 중</span>' : '') + '</div>';
    (m.corners || []).filter(function(c){ return c.show !== false; }).forEach(function(c){
      h += '<div class="ml-m">' + (c.corner ? '<span class="cn">' + esc(c.corner) + '</span>' : '')
        + '<span class="mn">' + esc(c.menu || '메뉴 미등록') + '</span></div>'
        + (c.detail ? '<div class="ml-s">' + esc(c.detail) + '</div>' : '')
        + (c.kcal && c.showKcal ? '<div class="ml-kc">' + esc(c.kcal) + ' kcal</div>' : '');
    });
    h += '</div>';
  });
  h += '</div>';
  if (day.store && day.store.name) h += '<div class="mealc-f">아워홈 밀케어 · ' + esc(day.store.name) + ' 학생식당</div>';
  return h + '</div>';
}

function v24DayHTML(){
  const k = V24M.sel;
  if (!k) return '<div class="v7-note" style="padding-top:8px">날짜를 누르면 그 날 식단을 여기에서 보여 드려요.</div>';
  if (k === v7Ymd(new Date())) return '<div class="v7-note" style="padding-top:8px">오늘 식단은 위에 크게 있어요. 다른 날짜를 누르면 그 날 식단이 여기 나옵니다.</div>';
  return '<div style="padding-top:10px">' + v24DayCard(V24M.days[k] || null, { ymd: k }) + '</div>';
}

function v24TodayHTML(){
  const ymd = v7Ymd(new Date());
  let day = v7MealToday();
  if (!day) day = V24M.days[ymd] || null;
  if (!day && !V7S.mealWeek && V7S.mealBusy) return '<div class="mealc"><div class="mealc-e">아워홈 밀케어에서 오늘 식단을 불러오는 중…</div></div>';
  return v24DayCard(day, { big: 1, ymd: ymd });
}

function v24Paint(){
  const t = $('#mealToday'); if (t) t.innerHTML = v24TodayHTML();
  const m = $('#mealMonth'); if (m) m.innerHTML = v24MonthHTML();
  const d = $('#mealDay'); if (d) d.innerHTML = v24DayHTML();
  bindMealV24();
}

function bindMealV24(){
  const root = $('#view-meal');
  if (!root) return;
  root.querySelectorAll('[data-mday]').forEach(function(b){
    b.addEventListener('click', function(){
      V24M.sel = b.dataset.mday;
      v24Paint();
      const box = (V24M.sel === v7Ymd(new Date())) ? $('#mealToday') : $('#mealDay');
      if (box && box.scrollIntoView) box.scrollIntoView({ block: 'nearest' });
    });
  });
  root.querySelectorAll('[data-mm]').forEach(function(b){
    b.addEventListener('click', function(){
      const mv = +b.dataset.mm;
      const d = new Date(+V24M.ym.slice(0, 4), +V24M.ym.slice(4, 6) - 1 + mv, 1);
      const ym = d.getFullYear() + v7Pad(d.getMonth() + 1);
      const todayYm = v7Ymd(new Date()).slice(0, 6);
      V24M.ym = ym;
      V24M.sel = (ym === todayYm) ? v7Ymd(new Date()) : '';
      V24M.days = v24BuildDays(ym);
      v24Paint();
      v24LoadMonth(ym, false);
    });
  });
}

function renderMeal(){
  v7MealLoadCached();
  v24MealLoadCached();
  const todayYmd = v7Ymd(new Date());
  if (!V24M.ym) V24M.ym = todayYmd.slice(0, 6);
  if (!V24M.sel && V24M.ym === todayYmd.slice(0, 6)) V24M.sel = todayYmd;
  if (V7S.mealWeek && V7S.mealWeek.start) v24IngestWeek(V7S.mealWeek);
  V24M.days = v24BuildDays(V24M.ym);

  let html = '<div class="v7" style="padding-top:14px">'
    + '<div class="v7-note" style="padding:0">' + esc(MEAL_INFO.place) + ' · ' + esc(MEAL_INFO.operator) + ' · ' + esc(MEAL_INFO.tel) + '</div></div>';

  html += '<div class="v30-sep"></div>';
  /* ① 오늘의 식단 — 크게 */
  html += '<div class="v7-sec"><div class="v7-h"><h2>오늘의 식단</h2>'
    + '<span class="sub">' + (V7S.mealAt ? esc(v7MealStamp()) : '아워홈 밀케어') + '</span></div>'
    + '<div id="mealToday">' + v24TodayHTML() + '</div></div>';

  html += '<div class="v30-sep"></div>';
  /* ② 한 달 식단 달력 */
  html += '<div class="v7-sec"><div class="v7-h"><h2>이 달 식단</h2><span class="sub">날짜를 누르면 그 날 식단</span></div>'
    + '<div id="mealMonth">' + v24MonthHTML() + '</div>'
    + '<div id="mealDay">' + v24DayHTML() + '</div></div>';

  html += '<div class="v30-sep"></div>';
  /* ③ 운영 안내 */
  html += '<div class="v7-sec"><div class="v7-h"><h2>운영 안내</h2></div><div class="v7-card" style="padding:4px 15px 14px">'
    + '<div class="meal-b" style="padding:0">'
    + '<div class="row-m"><div class="c">조식<em>' + esc(MEAL_INFO.breakfast.general) + ' / 간편 ' + esc(MEAL_INFO.breakfast.simple) + '</em></div>'
    + '<div class="d">' + esc(MEAL_INFO.breakfast.note) + ' · 천원의 아침밥 1,000원(QR 인증 필수)</div></div>'
    + '<div class="row-m"><div class="c">중식<em>12:00~13:30 (밀케어)</em></div>'
    + '<div class="d">' + esc(MEAL_INFO.lunch.courses) + ' · ' + esc(MEAL_INFO.lunch.note) + ' · 기숙사 공지는 11:30~13:30</div></div>'
    + '<div class="row-m"><div class="c">석식<em>' + esc(MEAL_INFO.dinner.time) + '</em></div>'
    + '<div class="d">' + esc(MEAL_INFO.dinner.courses) + ' · ' + esc(MEAL_INFO.dinner.note) + '</div></div>'
    + '</div></div>'
    + '<div class="v7-note">' + esc(MEAL_INFO.srcNote) + '</div></div>';

  html += '<div class="v30-sep"></div>';
  /* ④ 새로고침·앱 */
  html += '<div class="v7-sec"><div style="display:flex;gap:6px;flex-wrap:wrap">'
    + '<button class="pill" type="button" id="mealReload">' + (V7S.mealBusy ? '불러오는 중…' : '새로고침') + '</button>'
    + '<a class="pill" href="' + MEAL_INFO.apps.android + '" target="_blank" rel="noopener">밀케어 앱(Android)</a>'
    + '<a class="pill" href="' + MEAL_INFO.apps.ios + '" target="_blank" rel="noopener">App Store</a>'
    + '</div>'
    + '<div class="v7-note" style="padding-top:4px">출처 아워홈 밀케어(진주연암점) · 조회 시점 기준</div></div>';

  const el = $('#view-meal');
  el.innerHTML = html;
  bindMealV24();
  const rl = el.querySelector('#mealReload');
  if (rl) rl.addEventListener('click', function(){ V24M.weeks = {}; v7MealFetch(true); v24LoadMonth(V24M.ym, true); });
  if (!V7S.mealWeek && !V7S.mealBusy) v7MealFetch(false);
  v24LoadMonth(V24M.ym, false);
}
