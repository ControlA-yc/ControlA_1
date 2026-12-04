function lectureListHTML(sel){
  const lecs = lectures(), orphans = orphanLectures();
  return '<div class="lec-list">'
    + (UI.desktop ? '<button type="button" class="lec-row all' + (!sel ? ' on' : '') + '" data-lec="">' + icon('list') + '<div class="lec-main"><b>모든 메모</b><small>강의 구분 없이 보기 · 검색</small></div><span class="count">' + loadMemos().length + '</span></button>' : '')
    + (lecs.length ? lecs.map(l => lectureRowHTML(l, sel && sel.id === l.id)).join('') : '<div class="hint-box">시간표에서 강의를 먼저 입력해 주세요.</div>')
    + (orphans.length ? '<div class="list-sub">다른 시간표 · 지난 강의</div>' + orphans.map(l => lectureRowHTML(l, sel && sel.id === l.id)).join('') : '')
    + '</div>';
}

function memoResultsHTML(sel){
  if (UI.desktop) return sel && !state.memoQuery ? lectureBoardHTML(sel) : allMemosHTML();
  if (state.memoQuery) return '<div class="m-board">' + allMemosHTML() + '</div>';
  return upcomingStripHTML() + '<div class="sec-head"><h2>내 강의</h2><span>' + lectures().length + '개</span></div>' + lectureListHTML(null);
}

PAGES.memos = {
  render(main){
    let sel = state.selectedLecture ? lectureOrOrphan(state.selectedLecture) : null;
    if (state.selectedLecture && !sel){ state.selectedLecture = null; sel = null; }
    if (UI.desktop){
      main.innerHTML = pageHead('강의 메모', '시간표의 강의마다 시험범위 · 중요내용 · 공부일정을 정리하세요.')
        + '<div class="memo-layout">'
        + '<aside class="card memo-side">' + searchBoxHTML() + lectureListHTML(sel) + '</aside>'
        + '<section class="memo-main">' + upcomingStripHTML() + '<div class="card board" id="memoResults">' + memoResultsHTML(sel) + '</div></section>'
        + '</div>';
    } else if (sel){
      main.innerHTML = '<div class="page m-board">' + lectureBoardHTML(sel) + '</div>';
    } else {
      main.innerHTML = '<div class="page">' + searchBoxHTML() + '<div id="memoResults">' + memoResultsHTML(null) + '</div></div>';
    }
    bindMemoInner(main);
    const s = $('#memoSearch', main);
    if (s) s.addEventListener('input', function(){
      state.memoQuery = s.value;
      if (state.memoQuery) state.selectedLecture = null;
      const box = $('#memoResults');
      if (!box) return;
      if (UI.desktop) $$('.memo-side .lec-row', main).forEach(r => r.classList.toggle('on', r.getAttribute('data-lec') === '' && !state.selectedLecture));
      box.innerHTML = memoResultsHTML(state.selectedLecture ? lectureOrOrphan(state.selectedLecture) : null);
      bindMemoInner(box);
    });
  }
};

function bindMemoInner(root){
  $$('[data-lec]', root).forEach(b => b.addEventListener('click', function(){
    state.selectedLecture = b.getAttribute('data-lec') || null;
    state.memoFilter = 'all'; state.memoQuery = '';
    rerender(); window.scrollTo(0, 0);
  }));
  $$('[data-filter]', root).forEach(b => b.addEventListener('click', function(){ state.memoFilter = b.getAttribute('data-filter'); rerender(); }));
  $$('[data-memo-open]', root).forEach(b => b.addEventListener('click', function(){ openMemoEditor(null, b.getAttribute('data-memo-open')); }));
  $$('[data-quick]', root).forEach(b => b.addEventListener('click', function(){
    openMemoEditor(state.selectedLecture);
    const t = $('#meType [data-type="' + b.getAttribute('data-quick') + '"]');
    if (t) t.click();
  }));
  const add = $('#memoAdd', root);
  if (add) add.addEventListener('click', function(){ openMemoEditor(state.selectedLecture || (lectures()[0] || {}).id); });
  const back = $('#lecBack', root);
  if (back) back.addEventListener('click', function(){ state.selectedLecture = null; rerender(); });
  bindMemoCards(root);
}
