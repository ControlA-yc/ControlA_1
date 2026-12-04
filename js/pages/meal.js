const MEAL = { weeks:{}, busy:{}, err:{}, tried:{} };

function mondayOf(d){
  const x = new Date(d.getFullYear(), d.getMonth(), d.getDate());
  x.setDate(x.getDate() - ((x.getDay() + 6) % 7));
  return x;
}

(function restoreMeal(){
  const c = store.get(KEYS.meal, null);
  if (c && c.key && c.days && Date.now() - (c.at || 0) < 6 * 3600 * 1000) MEAL.weeks[c.key] = { days:c.days, at:c.at, cached:true };
})();

async function loadMealWeek(monday, force){
  const key = ymdCompact(monday);
  if (MEAL.busy[key]) return;
  const w = MEAL.weeks[key];
  if (!force && w && !w.cached && Date.now() - w.at < 30 * 60 * 1000) return;
  if (!force && MEAL.err[key] && Date.now() - (MEAL.tried[key] || 0) < 60000) return;
  MEAL.tried[key] = Date.now();
  MEAL.busy[key] = true; MEAL.err[key] = '';
  if (state.view === 'meal') paintMeal();
  try{
    const isThisWeek = key === ymdCompact(mondayOf(new Date()));
    const res = await fetch(API + '/api/yc/meal?week=1' + (isThisWeek ? '' : '&date=' + key) + (force ? '&refresh=1' : ''), { cache:'no-store' });
    if (!res.ok) throw new Error('HTTP ' + res.status);
    const d = await readJson(res);
    if (!d || !d.ok || !Array.isArray(d.days)) throw new Error((d && (d.error || d.message)) || '응답 형식 오류');
    MEAL.weeks[key] = { days:d.days, at:Date.now() };
    if (isThisWeek) store.set(KEYS.meal, { key:key, days:d.days, at:Date.now() });
  }catch(e){ MEAL.err[key] = '식단을 불러오지 못했어요 (' + (e && e.message || e) + ')'; }
  MEAL.busy[key] = false;
  if (state.view === 'meal') paintMeal();
  if (state.view === 'home') rerender();
}

function mealDay(dateKey){
  const w = MEAL.weeks[ymdCompact(mondayOf(parseDate(dateKey)))];
  if (!w) return null;
  return w.days.find(d => String(d.date) === dateKey) || { date:dateKey, meals:[] };
}

function mealMenus(m){ return (m.corners || []).filter(c => c && c.show !== false); }

function mealLive(m, dateKey){
  if (dateKey !== ymdCompact(new Date())) return false;
  const a = toMin(m.from), b = toMin(m.to), n = nowMin();
  return a != null && b != null && a <= n && n < b;
}

function mealPast(m, dateKey){
  const today = ymdCompact(new Date());
  if (dateKey < today) return true;
  if (dateKey > today) return false;
  const b = toMin(m.to);
  return b != null && nowMin() >= b;
}

function mealCardHTML(m, dateKey, compact){
  const live = mealLive(m, dateKey);
  const menus = mealMenus(m);
  return '<article class="meal-card' + (live ? ' live' : '') + (mealPast(m, dateKey) ? ' past' : '') + (compact ? ' compact' : '') + '">'
    + '<header><b>' + esc(m.name) + '</b>' + (live ? '<span class="live-tag">배식 중</span>' : '') + '<span class="time">' + hm(m.from) + '–' + hm(m.to) + '</span></header>'
    + (menus.length ? menus.map(c => '<div class="menu">' + (c.corner ? '<span class="corner">' + esc(c.corner) + '</span>' : '')
        + '<p>' + esc(c.menu || '메뉴 미등록') + '</p>'
        + (c.detail && !compact ? '<small>' + esc(c.detail) + '</small>' : '')
        + (c.kcal && c.showKcal && !compact ? '<em>' + esc(c.kcal) + ' kcal</em>' : '') + '</div>').join('')
      : '<p class="muted">메뉴 미등록</p>')
    + '</article>';
}

function mealDayHTML(dateKey, compact){
  const day = mealDay(dateKey);
  const d = parseDate(dateKey);
  const weekend = d.getDay() === 0 || d.getDay() === 6;
  const key = ymdCompact(mondayOf(d));
  if (!day){
    if (MEAL.err[key]) return '<div class="meal-empty">' + esc(MEAL.err[key]) + ' <button type="button" class="btn ghost sm" data-meal-retry>다시 시도</button></div>';
    return '<div class="skeleton-list"><i></i><i></i><i class="short"></i></div>';
  }
  const meals = (day.meals || []).filter(m => m && m.name);
  if (!meals.length) return '<div class="meal-empty">' + (weekend ? '주말에는 학생식당을 운영하지 않아요.' : '아직 등록된 메뉴가 없어요.') + '</div>';
  return '<div class="meal-cards">' + meals.map(m => mealCardHTML(m, dateKey, compact)).join('') + '</div>';
}

function mealInfoHTML(){
  const I = MEAL_INFO;
  return '<div class="meal-info"><h3>' + icon('map', 'sm') + '운영 안내</h3>'
    + '<div class="info-row"><span>장소</span><p>' + esc(I.place) + '</p></div>'
    + '<div class="info-row"><span>조식</span><p>일반식 ' + esc(I.breakfast.general) + ' · 간편식 ' + esc(I.breakfast.simple) + '</p></div>'
    + '<div class="info-row"><span>중식</span><p>' + esc(I.lunch.time) + ' · ' + esc(I.lunch.courses) + '</p></div>'
    + '<div class="info-row"><span>석식</span><p>' + esc(I.dinner.time) + ' · ' + esc(I.dinner.note) + '</p></div>'
    + '<div class="info-highlight"><b>' + esc(I.cheap.name) + ' ' + esc(I.cheap.price) + '</b><p>' + esc(I.cheap.note) + '</p></div>'
    + '<div class="info-row"><span>문의</span><p><a href="tel:' + esc(I.tel) + '">' + esc(I.tel) + '</a> · ' + esc(I.operator) + '</p></div>'
    + '<div class="btn-row"><a class="btn soft sm" href="' + esc(I.apps.ios) + '" target="_blank" rel="noopener">밀케어 iOS</a><a class="btn soft sm" href="' + esc(I.apps.android) + '" target="_blank" rel="noopener">밀케어 Android</a></div>'
    + '</div>';
}

function paintMeal(){
  const box = $('#mealBody');
  if (!box) return;
  const sel = state.mealDate || ymdCompact(new Date());
  const mon = mondayOf(parseDate(sel));
  const today = ymdCompact(new Date());
  const days = Array.from({ length:7 }, (_, i) => { const d = new Date(mon); d.setDate(mon.getDate() + i); return d; });
  const sun = days[6];
  const range = (mon.getMonth() + 1) + '월 ' + mon.getDate() + '일 – ' + (sun.getMonth() !== mon.getMonth() ? (sun.getMonth() + 1) + '월 ' : '') + sun.getDate() + '일';
  const nav = '<div class="week-nav"><button type="button" class="icon-btn" data-week="-1" aria-label="이전 주">' + icon('chevronL') + '</button>'
    + '<b>' + range + '</b><button type="button" class="icon-btn" data-week="1" aria-label="다음 주">' + icon('chevronR') + '</button>'
    + (ymdCompact(mon) !== ymdCompact(mondayOf(new Date())) ? '<button type="button" class="btn ghost sm" data-week="0">이번 주</button>' : '')
    + (MEAL.busy[ymdCompact(mon)] ? '<span class="muted small">불러오는 중…</span>' : '') + '</div>';
  if (UI.desktop){
    const wd = days.slice(0, 5);
    box.innerHTML = nav + '<div class="meal-week">' + wd.map(d => {
      const k = ymdCompact(d);
      return '<section class="meal-col' + (k === today ? ' today' : '') + '"><h3><span>' + WEEKDAY[d.getDay()] + '</span>' + (d.getMonth() + 1) + '.' + d.getDate() + (k === today ? '<em>오늘</em>' : '') + '</h3>' + mealDayHTML(k, true) + '</section>';
    }).join('') + '</div>';
  } else {
    box.innerHTML = nav + '<div class="day-strip">' + days.map(d => {
      const k = ymdCompact(d);
      return '<button type="button" class="day-pill' + (k === sel ? ' on' : '') + (k === today ? ' today' : '') + (d.getDay() % 6 === 0 ? ' weekend' : '') + '" data-day="' + k + '"><span>' + WEEKDAY[d.getDay()] + '</span><b>' + d.getDate() + '</b></button>';
    }).join('') + '</div>'
      + '<div class="sec-head"><h2>' + longDate(parseDate(sel)) + '</h2></div>' + mealDayHTML(sel, false);
  }
  $$('[data-week]', box).forEach(b => b.addEventListener('click', function(){
    const step = +b.getAttribute('data-week');
    const base = step === 0 ? new Date() : new Date(mon.getFullYear(), mon.getMonth(), mon.getDate() + step * 7);
    state.mealDate = step === 0 ? today : ymdCompact(base);
    paintMeal(); loadMealWeek(mondayOf(base));
  }));
  $$('[data-day]', box).forEach(b => b.addEventListener('click', function(){ state.mealDate = b.getAttribute('data-day'); paintMeal(); }));
  $$('[data-meal-retry]', box).forEach(b => b.addEventListener('click', () => loadMealWeek(mon, true)));
}

PAGES.meal = {
  render(main){
    if (UI.desktop){
      main.innerHTML = pageHead('학식', '상남숙사 3관 학생식당 주간 식단이에요.', '<button type="button" class="btn soft sm" id="mealRefresh">' + icon('refresh', 'sm') + '새로고침</button>')
        + '<div class="meal-layout"><section class="card" id="mealBody"></section><aside class="card">' + mealInfoHTML() + '</aside></div>';
      $('#mealRefresh').addEventListener('click', () => loadMealWeek(mondayOf(parseDate(state.mealDate || ymdCompact(new Date()))), true));
    } else {
      main.innerHTML = '<div class="page"><div id="mealBody"></div><details class="card fold"><summary>' + icon('map', 'sm') + '운영 시간 · 천원의 아침밥</summary>' + mealInfoHTML() + '</details></div>';
    }
    paintMeal();
    loadMealWeek(mondayOf(parseDate(state.mealDate || ymdCompact(new Date()))));
  }
};
