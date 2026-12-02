/* js/features/meal/home.js — 홈·시트용 오늘 학식(밀케어) 계산과 카드 */

/* ---------------- 학식 ---------------- */
function mealPartHTML(key, tiny){
  const cls = tiny ? 'ml' : 'meal-part';
  const L = MEAL_LABEL[key] || key;
  let h = '<div class="' + cls + '"><div class="k">' + L + '</div><div class="v">';
  if (key === 'breakfast'){
    h += '<div class="opt">일반식(한식) ' + MEAL_INFO.breakfast.general + ' · 간편식 ' + MEAL_INFO.breakfast.simple + '</div>';
    h += '<div class="tm">조기 소진 시 마감</div>';
    h += '<div class="tm"><b>천원의 아침밥 ' + MEAL_INFO.cheap.price + '</b> · QR 인증 필수</div>';
    if (!tiny) h += '<div class="tm">2026-2학기 시행 중</div>';
    return h + '</div></div>';
  }
  if (key === 'lunch'){
    h += '<div class="opt">' + MEAL_INFO.lunch.courses + '</div>';
    h += '<div class="tm">' + MEAL_INFO.lunch.time + ' · ' + MEAL_INFO.lunch.note + '</div>';
    return h + '</div></div>';
  }
  h += '<div class="opt">' + MEAL_INFO.dinner.courses + '</div>';
  h += '<div class="tm">' + MEAL_INFO.dinner.time + ' · ' + MEAL_INFO.dinner.note + '</div>';
  return h + '</div></div>';
}

/* ---------- 학식(아워홈 밀케어) ---------- */
function v7MealToday(week){
  const w = week || V7S.mealWeek;
  if (!w || !w.days) return null;
  const ymd = v7Ymd(new Date());
  return w.days.find(d => d.date === ymd) || null;
}

function v7MealNow(day){
  if (!day || !day.meals) return null;
  const min = v7NowMin();
  const list = day.meals.filter(m => {
    const a = v7HmToMin(m.from), b = v7HmToMin(m.to);
    return a != null && b != null && a <= min && min < b;
  });
  return list.length ? list[0] : null;
}

/* v22 — 식단 응답의 from/to 는 '11:30' 또는 '2026-11-27 11:30' 둘 다 올 수 있다 */
function v7MealMin(t){ const m = /(\d{1,2}):(\d{2})/.exec(String(t || '')); return m ? (+m[1]) * 60 + (+m[2]) : null; }

function v7MealHm(t){ const m = /(\d{1,2}):(\d{2})/.exec(String(t || '')); return m ? v7Pad(+m[1]) + ':' + m[2] : ''; }

/* v22 — 오늘 배식이 끝났을 때 다음 배식일의 첫 식사 */
function v7MealNext(week, ymd){
  const w = week || V7S.mealWeek;
  if (!w || !w.days || !w.days.length) return null;
  const idx = w.days.findIndex(function(d){ return d && d.date === ymd; });
  if (idx < 0) return null;
  for (let k = 1; k < w.days.length; k++){
    const d = w.days[(idx + k) % w.days.length];
    const m = d && (d.meals || [])[0];
    if (!m || !m.name) continue;
    const ds = String(d.date || '');
    let wd = '';
    if (/^\d{8}$/.test(ds)){
      const dt = new Date(+ds.slice(0, 4), +ds.slice(4, 6) - 1, +ds.slice(6, 8));
      wd = dayName(dt.getDay()) + ' ';
    }
    const a = v7MealMin(m.from), b = v7MealMin(m.to);
    return {
      label: wd + m.name,
      time: (a != null && b != null) ? (v7MealHm(m.from) + '~' + v7MealHm(m.to)) : '',
      menu: (m.corners || []).filter(function(c){ return c.show !== false; }).map(function(c){ return c.menu || ''; }).filter(Boolean)[0] || ''
    };
  }
  return null;
}

function v7MealSave(){
  try { localStorage.setItem('yc.meal.v2', JSON.stringify({ at: V7S.mealAt, ts: Date.now(), week: V7S.mealWeek, upd: V7S.mealUpdated || '', cached: !!V7S.mealCached })); } catch(e){}
}

function v7MealLoadCached(){
  try {
    const d = JSON.parse(localStorage.getItem('yc.meal.v2') || 'null');
    if (d && d.week && d.week.days){ V7S.mealWeek = d.week; V7S.mealAt = d.at || ''; V7S.mealTs = d.ts || 0; V7S.mealUpdated = d.upd || ''; V7S.mealCached = !!d.cached; }
  } catch(e){}
}

/* v15 — Worker 응답의 갱신 시각(updatedAt)·캐시 여부 표기 */
function v7KstStamp(iso){
  const t = Date.parse(String(iso || ''));
  if (!t) return '';
  const d = new Date(t + 9 * 3600 * 1000);
  return v7Pad(d.getUTCMonth() + 1) + '.' + v7Pad(d.getUTCDate()) + ' ' + v7Pad(d.getUTCHours()) + ':' + v7Pad(d.getUTCMinutes());
}

function v7MealStamp(){
  if (V7S.mealUpdated) return '갱신 ' + v7KstStamp(V7S.mealUpdated) + ' · ' + (V7S.mealCached ? '캐시' : '새로 조회');
  if (V7S.mealAt) return V7S.mealAt + ' 기준 · 기기 저장본';
  return '';
}

async function v7MealFetch(force){
  if (V7S.mealBusy) return;
  const now = Date.now();
  if (!force && V7S.mealTryAt && now - V7S.mealTryAt < 60000) return;   /* 실패 시 1분에 한 번만 재시도 */
  V7S.mealTryAt = now;
  V7S.mealBusy = true; V7S.mealErr = '';
  if (state.view === 'meal') renderMeal();
  try {
    const res = await fetch(YC_API + '/api/yc/meal?week=1' + (force ? '&refresh=1' : ''));
    const d = await res.json();
    if (d && d.ok && d.days){
      V7S.mealWeek = d;
      V7S.mealAt = new Date().toLocaleString('ko-KR', { month:'2-digit', day:'2-digit', hour:'2-digit', minute:'2-digit' });
      /* 서버가 알려 준 갱신 시각(updatedAt, 없으면 각 날짜의 fetchedAt 최신값) */
      let upd = d.updatedAt || '';
      if (!upd) d.days.forEach(function(x){ if (x && x.fetchedAt && String(x.fetchedAt) > String(upd)) upd = x.fetchedAt; });
      V7S.mealUpdated = upd;
      V7S.mealCached = (typeof d.cached === 'boolean') ? d.cached : d.days.every(function(x){ return x && x.cached; });
      v7MealSave();
      v24IngestWeek(d);   /* v24 — 오늘 주는 달력에도 그대로 쓴다 */
    } else {
      V7S.mealErr = (d && (d.error || d.message)) || '식단을 불러오지 못했습니다.';
    }
  } catch(e){
    V7S.mealErr = '식단을 불러오지 못했습니다.';
  }
  V7S.mealBusy = false;
  if (state.view === 'meal') renderMeal();
  if (state.view === 'home') renderHome();
  if (state.view === 'more') renderMore();
}

function v7MealCard(day, opts){
  const o = opts || {};
  const now = v7MealNow(day);
  const min = v7NowMin();
  let html = '<div class="meal-c"><div class="meal-h">'
    + '<div><div style="font-size:12.5px;font-weight:800;color:var(--v7ink)">' + esc(day && day.store ? day.store.name : '진주연암점') + ' · 학생식당</div>'
    + '<div class="v7-note" style="padding:1px 0 0;font-size:11px">'
    + (day && day.date ? esc(fmtYmd(day.date)) + ' ' + esc(dayName(new Date(+String(day.date).slice(0, 4), +String(day.date).slice(4, 6) - 1, +String(day.date).slice(6, 8)).getDay())) + '요일 식단' : '오늘 식단')
    + (V7S.mealCached ? ' · 저장본' : '')
    + '</div></div>';
  if (!day || !day.meals || !day.meals.length){
    /* v28 — 빈 메뉴를 휴무로 단정하지 않는다: 주말이면 휴무, 평일이면 메뉴 미등록 */
    const wd = new Date().getDay();
    const weekend = (wd === 0 || wd === 6);
    html += '<span class="when off">' + (weekend ? '휴무' : (V7S.mealBusy ? '확인 중' : '메뉴 미등록')) + '</span></div>'
      + '<div class="v7-empty">' + (weekend
          ? '주말은 학생식당을 운영하지 않습니다. 평일 식단은 [주간 식단]에서 볼 수 있어요.'
          : '오늘은 운영일이지만 아직 메뉴가 올라오지 않았습니다. 잠시 뒤 다시 확인하거나 밀케어 앱에서 확인하세요.') + '</div></div>';
    return html;
  }
  html += '<span class="when' + (now ? '' : ' off') + '">' + (now ? '지금 ' + esc(now.name) + ' 운영 중' : '배식 시간 아님') + '</span></div>';
  html += '<div class="meal-b">';
  /* v22 — 그날 마지막 배식이 끝났으면 다음 식사 안내 */
  const lastTo = v7MealMin((day.meals[day.meals.length - 1] || {}).to);
  if (!now && lastTo != null && min >= lastTo){
    const nextMeal = v7MealNext(V7S.mealWeek, day.date);
    html += '<div class="v7-note" style="padding:2px 0 8px;color:var(--v7ink);font-weight:700">'
      + (nextMeal
          ? '다음 식사 · ' + esc(nextMeal.label) + (nextMeal.time ? ' <span style="font-weight:600;color:var(--v7sub)">' + esc(nextMeal.time) + '</span>' : '')
            + (nextMeal.menu ? '<div style="font-weight:600;color:var(--v7sub)">' + esc(nextMeal.menu) + '</div>' : '')
          : '오늘 배식 끝 — 다음 식단은 아직 안 올라왔어요')
      + '</div>';
  }
  day.meals.forEach(function(m){
    const isNow = now && now.code === m.code;
    const a = v7HmToMin(m.from), b = v7HmToMin(m.to);
    const passed = b != null && min >= b;
    html += '<div class="row-m"' + (passed ? ' style="opacity:.55"' : '') + '>'
      + '<div class="c">' + esc(m.name) + (isNow ? '<span class="meal-live">운영 중</span>' : '') + (a != null ? '<em>' + esc(v7Hm(a)) + '~' + esc(v7Hm(b)) + '</em>' : '') + '</div>';
    (m.corners || []).filter(c => c.show !== false).forEach(function(c){
      html += '<div class="n">' + (c.corner ? esc(c.corner) + '코스 · ' : '') + esc(c.menu || '메뉴 미등록') + '</div>'
        + (c.detail ? '<div class="d">' + esc(c.detail) + '</div>' : '')
        + (c.kcal && c.showKcal ? '<div class="kcal">' + esc(c.kcal) + ' kcal</div>' : '');
    });
    html += '</div>';
  });
  html += '</div></div>';
  return html;
}

function fmtYmd(s){ const t = String(s || ''); return t.length === 8 ? (+t.slice(4, 6)) + '월 ' + (+t.slice(6, 8)) + '일' : t; }

/* v28 — 오늘 학식 상태. 빈 메뉴만 보고 휴무를 추정하지 않는다.
   ok       식단 있음
   closed   운영 일정상 휴무(주말)
   unregistered 운영일인데 메뉴가 비어 있음
   loading  아직 확인 중(저장본도 없다)
   error    최종 조회 실패 */
function v28MealState(){
  const now = new Date();
  const wd = now.getDay();
  const weekend = (wd === 0 || wd === 6);
  const day = v7MealToday();
  const meals = (day && day.meals) || [];
  if (meals.length) return { k:'ok', day:day };
  if (day && day.error) return { k:'error', day:day, why:String(day.error) };
  if (!V7S.mealWeek){
    if (V7S.mealErr) return { k:'error', why:String(V7S.mealErr) };
    return { k:'loading' };
  }
  const ymd = v7Ymd(new Date());
  const inWeek = (V7S.mealWeek.days || []).some(h => h && h.date === ymd);
  if (!inWeek) return { k:'error', why:'이번 주 응답에 오늘 날짜가 없습니다' };
  if (weekend) return { k:'closed', day:day };
  return { k:'unregistered', day:day };
}

function v28MealHint(){
  /* 캐시를 쓸 때는 대상 날짜와 갱신 시각을 함께 보여 준다 */
  const st = v7MealStamp ? v7MealStamp() : '';
  return st ? ' · ' + esc(st) : '';
}

/* 오늘 학식 — 1단 목록(중첩 테두리 카드 대신). 상태 문구는 v28 그대로 유지한다 */
function v30MealRows(){
  const ms = v28MealState();
  const hint = V7S.mealWeek ? v28MealHint() : '';
  if (ms.k === 'loading') return '<div class="v30-list"><div class="v30-empty">오늘 식단 확인 중…</div></div>';
  if (ms.k === 'error'){
    return '<div class="v30-list"><div class="v30-empty"><b style="color:var(--v7ink)">식단 확인 실패 · 다시 시도</b>'
      + '<div class="v30-cta"><button class="pill" type="button" id="mealRetry">다시 시도</button></div>' + esc(hint) + '</div></div>';
  }
  if (ms.k === 'closed'){
    const nx = v7MealNext(V7S.mealWeek, v7Ymd(new Date()));
    return '<div class="v30-list"><div class="v30-empty"><b style="color:var(--v7ink)">오늘은 학생식당 휴무</b>(토·일 미운영)'
      + (nx ? '<br>다음 식사 · ' + esc(nx.label) + (nx.time ? ' ' + esc(nx.time) : '') : '')
      + esc(hint) + '</div></div>';
  }
  if (ms.k === 'unregistered'){
    return '<div class="v30-list"><div class="v30-empty"><b style="color:var(--v7ink)">오늘 메뉴 미등록</b> · 운영일이지만 밀케어에 식단이 아직 올라오지 않았습니다.'
      + '<div class="v30-cta"><button class="pill" type="button" id="mealRetry">새로고침</button></div>' + esc(hint) + '</div></div>';
  }
  const day = ms.day || {};
  const meals = (day.meals || []).filter(m => m && m.name);
  let h = '';
  /* v28 계약 유지 — 대상 날짜·갱신 시각을 위에 한 줄로 */
  if (/^\d{8}$/.test(String(day.date || ''))){
    const dt = new Date(+String(day.date).slice(0, 4), +String(day.date).slice(4, 6) - 1, +String(day.date).slice(6, 8));
    h += '<div class="v30-stamp" style="padding-left:16px;padding-top:0">' + (dt.getMonth() + 1) + '월 ' + dt.getDate() + '일 '
      + dayName(dt.getDay()) + '요일 식단' + hint + '</div>';
  }
  h += '<div class="v30-list">';
  meals.forEach(function(m){
    const menu = (m.corners || []).filter(c => c && c.show !== false).map(c => c.menu || '').filter(Boolean).join(' · ');
    const a = v7MealMin(m.from), b = v7MealMin(m.to);
    const now = v7NowMin();
    const live = a != null && b != null && a <= now && now < b;
    h += '<div class="v30-row" role="button" tabindex="0" data-go="meal">'
      + '<span class="lb">' + esc(m.name) + (live ? '<span class="meal-live" style="margin-left:2px">지금</span>' : '') + '</span>'
      + '<span class="menu">' + esc(menu || '메뉴 미등록') + '</span>'
      + '<span class="tm">' + esc(v7MealHm(m.from)) + '~' + esc(v7MealHm(m.to)) + '</span></div>';
  });
  if (!meals.length) h += '<div class="v30-empty">오늘 메뉴가 비어 있습니다. 주간 식단에서 확인해 주세요.</div>';
  h += '</div>';
  /* v22 계약 유지 — 오늘 배식이 다 끝났으면 다음 식사를 알려 준다 */
  const nowMin = v7NowMin();
  const ends = meals.map(m => v7MealMin(m.to)).filter(v => v != null);
  if (ends.length && ends.every(e => e <= nowMin)){
    const nx = v7MealNext(V7S.mealWeek, v7Ymd(new Date()));
    h += '<div class="v30-empty" style="padding-left:16px;padding-top:4px">오늘 배식 끝'
      + (nx ? ' · 다음 식사 · ' + esc(nx.label) + (nx.time ? ' ' + esc(nx.time) : '') : '') + '</div>';
  }
  return h;
}
