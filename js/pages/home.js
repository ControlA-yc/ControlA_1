function greeting(){
  const h = new Date().getHours();
  if (h < 6) return '늦은 밤이에요';
  if (h < 11) return '좋은 아침이에요';
  if (h < 14) return '점심 맛있게 드세요';
  if (h < 18) return '오후도 힘내요';
  return '오늘 하루 수고했어요';
}

function heroHTML(){
  const t = activeTimetable();
  if (!t || !lectures().length){
    return '<section class="hero">'
      + '<div class="hero-tag">' + icon('sparkle', 'sm') + '시작하기</div>'
      + '<h2>' + (t ? '강의를 입력하면<br>오늘 수업이 여기에 나와요' : '내 시간표를<br>먼저 만들어 볼까요?') + '</h2>'
      + '<p>강의마다 시험범위 · 중요내용 · 공부일정을 메모로 정리할 수 있어요.</p>'
      + '<button type="button" class="btn light" id="heroStart">' + (t ? '강의 입력하기' : '시간표 만들기') + icon('chevronR', 'sm') + '</button></section>';
  }
  const nn = nowNext();
  if (nn.mode === 'none') return '<section class="hero"><div class="hero-tag">이번 주</div><h2>남은 수업이 없어요</h2><p>푹 쉬고 다음 주에 만나요.</p></section>';
  const b = nn.b;
  const l = lectureById(b.id);
  const tag = nn.mode === 'now' ? '<span class="pulse"></span>지금 수업 중' : nn.mode === 'next' ? '다음 수업' : (nn.gap === 1 ? '내일 첫 수업' : DAYS[b.day - 1] + '요일 첫 수업');
  const memos = memosFor(b.id);
  const exam = memos.find(m => m.type === 'exam' && m.date && m.date >= todayStr());
  let sub = timeRange(b) + (b.room ? ' · ' + b.room : '') + (b.prof ? ' · ' + b.prof : '');
  let progress = '';
  if (nn.mode === 'now'){
    const s = toMin(periodStart(b.start)), e = toMin(periodEnd(b.end));
    const pct = Math.max(0, Math.min(100, (nowMin() - s) / (e - s) * 100));
    progress = '<div class="hero-progress"><i style="width:' + pct.toFixed(1) + '%"></i></div><small class="hero-left">' + Math.max(0, e - nowMin()) + '분 남음</small>';
  } else if (nn.mode === 'next'){
    const left = toMin(periodStart(b.start)) - nowMin();
    progress = '<small class="hero-left">' + (left >= 60 ? Math.floor(left / 60) + '시간 ' : '') + (left % 60) + '분 뒤 시작</small>';
  }
  return '<section class="hero tone-' + toneOf(b.id) + '">'
    + '<div class="hero-tag">' + tag + '</div>'
    + '<h2>' + esc(b.name) + '</h2><p>' + esc(sub) + '</p>' + progress
    + '<div class="hero-foot">'
    + (exam ? '<span class="hero-chip">' + icon('target', 'xs') + '시험 ' + ddayText(daysUntil(exam.date)) + '</span>' : '')
    + '<button type="button" class="btn light sm" data-hero-lec="' + esc(l.id) + '">' + icon('note', 'sm') + '메모 ' + memos.length + '</button>'
    + '</div></section>';
}

function todayTimelineHTML(){
  const list = todayBlocks();
  const d = new Date().getDay();
  let h = '<div class="sec-head"><h2>오늘 일정</h2><button type="button" class="link" data-go="timetable">시간표' + icon('chevronR', 'xs') + '</button></div>';
  if (d === 0 || d === 6) return h + '<p class="muted pad">주말이에요. 수업이 없어요.</p>';
  if (!list.length) return h + '<p class="muted pad">오늘은 수업이 없어요.</p>';
  return h + '<ol class="timeline">' + list.map(function(b){
    const st = blockState(b);
    const isPers = b.kind === 'personal';
    return '<li class="tl ' + st + (isPers ? ' personal' : '') + '"' + (isPers ? '' : ' data-hero-lec="' + esc(b.id) + '"') + '>'
      + '<span class="tl-time">' + periodStart(b.start) + '</span>'
      + '<i class="tl-dot ' + (isPers ? '' : 'tone-' + toneOf(b.id)) + '"></i>'
      + '<div class="tl-body"><b>' + esc(b.name) + '</b><small>' + (isPers ? esc(b.tag) : esc(b.room || '')) + ' · ' + timeRange(b) + '</small></div>'
      + (st === 'now' ? '<span class="tl-now">진행 중</span>' : '')
      + '</li>';
  }).join('') + '</ol>';
}

function upcomingHomeHTML(){
  const up = upcomingMemos(5);
  let h = '<div class="sec-head"><h2>다가오는 일정</h2><button type="button" class="link" data-go="memos">메모' + icon('chevronR', 'xs') + '</button></div>';
  if (!up.length) return h + '<p class="muted pad">날짜를 넣은 시험범위 · 공부일정 · 과제가 여기에 모여요.</p>';
  return h + '<div class="up-list">' + up.map(m => '<button type="button" class="up-row t-' + m.type + '" data-memo-open="' + esc(m.id) + '">'
    + ddayChip(m.date) + '<div><b>' + esc(m.title || m.body.split('\n')[0]) + '</b><small><i class="tone-dot tone-' + toneOf(m.lid) + '"></i>' + esc(memoLectureName(m)) + ' · ' + memoType(m.type).label + '</small></div>'
    + '<span class="up-date">' + shortDate(m.date) + '</span></button>').join('') + '</div>';
}

function mealHomeHTML(){
  const k = ymdCompact(new Date());
  let h = '<div class="sec-head"><h2>오늘 학식</h2><button type="button" class="link" data-go="meal">주간 식단' + icon('chevronR', 'xs') + '</button></div>';
  const day = mealDay(k);
  if (!day) return h + '<div class="skeleton-list"><i></i><i class="short"></i></div>';
  const meals = (day.meals || []).filter(m => m && m.name);
  const wd = new Date().getDay();
  if (!meals.length) return h + '<p class="muted pad">' + (wd === 0 || wd === 6 ? '주말에는 학생식당을 운영하지 않아요.' : '아직 등록된 메뉴가 없어요.') + '</p>';
  return h + '<div class="meal-mini">' + meals.map(function(m){
    const live = mealLive(m, k);
    const menu = mealMenus(m).map(c => c.menu).filter(Boolean).join(' · ');
    return '<div class="mm' + (live ? ' live' : '') + (mealPast(m, k) ? ' past' : '') + '"><span class="mm-name">' + esc(m.name) + (live ? '<i></i>' : '') + '</span><p>' + esc(menu || '메뉴 미등록') + '</p><small>' + hm(m.from) + '–' + hm(m.to) + '</small></div>';
  }).join('') + '</div>';
}

function calendarHomeHTML(){
  const up = acadUpcoming(4);
  return '<div class="sec-head"><h2>학사일정</h2><button type="button" class="link" data-go="calendar">전체' + icon('chevronR', 'xs') + '</button></div>'
    + (up.length ? '<div class="acad-list">' + up.map(acadRowHTML).join('') + '</div>' : acadEmptyHTML('남은 학사일정이 없어요.'));
}

function noticesHomeHTML(){
  const list = noticeItems().slice(0, UI.desktop ? 6 : 4);
  return '<div class="sec-head"><h2>최근 공지</h2><button type="button" class="link" data-go="notices">전체' + icon('chevronR', 'xs') + '</button></div>'
    + (list.length ? '<div class="notice-list compact">' + list.map(noticeRowHTML).join('') + '</div>' : noticeEmptyHTML());
}

PAGES.home = {
  render(main){
    const now = new Date();
    const head = '<div class="home-head"><p>' + longDate(now) + '</p><h1>' + greeting() + '</h1></div>';
    if (UI.desktop){
      main.innerHTML = head + '<div class="home-grid">'
        + '<div class="hg-hero">' + heroHTML() + '</div>'
        + '<section class="card hg-up">' + upcomingHomeHTML() + '</section>'
        + '<section class="card hg-today">' + todayTimelineHTML() + '</section>'
        + '<section class="card hg-meal">' + mealHomeHTML() + '</section>'
        + '<section class="card hg-cal">' + calendarHomeHTML() + '</section>'
        + '<section class="card hg-notice">' + noticesHomeHTML() + '</section>'
        + '</div>';
    } else {
      main.innerHTML = '<div class="page home">' + head + heroHTML()
        + '<section class="card">' + upcomingHomeHTML() + '</section>'
        + '<section class="card">' + todayTimelineHTML() + '</section>'
        + '<section class="card">' + calendarHomeHTML() + '</section>'
        + '<section class="card">' + mealHomeHTML() + '</section>'
        + '<section class="card">' + noticesHomeHTML() + '</section></div>';
    }
    $$('[data-go]', main).forEach(b => b.addEventListener('click', () => go(b.getAttribute('data-go'))));
    $$('[data-hero-lec]', main).forEach(b => b.addEventListener('click', function(){
      state.selectedLecture = b.getAttribute('data-hero-lec'); state.memoFilter = 'all'; state.memoQuery = '';
      go('memos');
    }));
    $$('[data-memo-open]', main).forEach(b => b.addEventListener('click', () => openMemoEditor(null, b.getAttribute('data-memo-open'))));
    $$('[data-notice]', main).forEach(b => b.addEventListener('click', () => openNotice(b.getAttribute('data-notice'))));
    const st = $('#heroStart', main);
    if (st) st.addEventListener('click', function(){
      if (activeTimetable()){ go('timetable'); openLectureForm(null); }
      else openTimetableManager(true, function(){ go('timetable'); });
    });
    if (!NOTICE.items && !NOTICE.loading && !NOTICE.error) loadNotices();
    loadMealWeek(mondayOf(new Date()));
  }
};
