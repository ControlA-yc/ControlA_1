const MEMO_TYPES = [
  { id:'exam', label:'시험범위', icon:'target', dateLabel:'시험일', hint:'예: 중간고사 1~6주차, 교재 3장까지' },
  { id:'key', label:'중요내용', icon:'star', dateLabel:'날짜', hint:'예: 교수님이 꼭 나온다고 한 공식' },
  { id:'plan', label:'공부일정', icon:'calendar', dateLabel:'공부할 날', hint:'예: 4장 연습문제 풀기', check:true },
  { id:'task', label:'과제', icon:'flag', dateLabel:'마감일', hint:'예: 실습 보고서 제출', check:true },
  { id:'etc', label:'기타', icon:'note', dateLabel:'날짜', hint:'자유롭게 적어 두세요' }
];

function memoType(id){ return MEMO_TYPES.find(t => t.id === id) || MEMO_TYPES[4]; }

function loadMemos(){ return store.get(KEYS.memos, []).filter(m => m && m.id && m.lid); }
function saveMemos(list){ store.set(KEYS.memos, list); }

function memosFor(lid){ return sortMemos(loadMemos().filter(m => m.lid === lid)); }

function sortMemos(list){
  return list.slice().sort(function(a, b){
    if (!!b.pin !== !!a.pin) return b.pin ? 1 : -1;
    if (!!a.done !== !!b.done) return a.done ? 1 : -1;
    const da = a.date || '9999', db = b.date || '9999';
    if (da !== db) return da < db ? -1 : 1;
    return (b.at || 0) - (a.at || 0);
  });
}

function upcomingMemos(limit){
  const today = todayStr();
  return loadMemos().filter(m => m.date && m.date >= today && !m.done)
    .sort((a, b) => a.date < b.date ? -1 : a.date > b.date ? 1 : 0)
    .slice(0, limit || 99);
}

function memoCount(lid){ return loadMemos().filter(m => m.lid === lid).length; }

function memoLectureName(m){
  const l = lectureById(m.lid);
  return l ? String(l.name) : String(m.lname || '강의');
}

function orphanLectures(){
  const ids = lectures().map(l => l.id);
  const map = {};
  loadMemos().forEach(function(m){
    if (ids.indexOf(m.lid) >= 0) return;
    if (map[m.lid]) return;
    let where = '지난 강의';
    loadTimetables().forEach(function(t){
      const hit = (t.lectures || []).find(x => x.id === m.lid);
      if (hit) where = timetableLabel(t) + ' 시간표';
    });
    map[m.lid] = { id:m.lid, name:m.lname || '강의', prof:m.lprof || '', orphan:true, where:where, blocks:[] };
  });
  return Object.values(map);
}

function lectureOrOrphan(id){ return lectureById(id) || orphanLectures().find(l => l.id === id) || null; }

function ddayChip(date, done){
  const n = daysUntil(date);
  if (n == null) return '';
  const cls = done ? 'done' : n < 0 ? 'past' : n <= 3 ? 'hot' : n <= 7 ? 'warm' : '';
  return '<span class="dday ' + cls + '">' + ddayText(n) + '</span>';
}

function memoCardHTML(m, opts){
  const o = opts || {};
  const t = memoType(m.type);
  return '<article class="memo-card t-' + t.id + (m.done ? ' is-done' : '') + '" data-memo="' + esc(m.id) + '" tabindex="0">'
    + '<header>'
    + (t.check ? '<button type="button" class="check' + (m.done ? ' on' : '') + '" data-done="' + esc(m.id) + '" aria-label="완료 표시">' + icon('check') + '</button>' : '')
    + '<span class="memo-type">' + icon(t.icon, 'sm') + t.label + '</span>'
    + (m.pin ? '<span class="memo-pin" title="고정됨">' + icon('pin', 'sm') + '</span>' : '')
    + (m.date ? '<span class="memo-date">' + esc(t.dateLabel) + ' ' + shortDate(m.date) + ' ' + ddayChip(m.date, m.done) + '</span>' : '')
    + '</header>'
    + (o.showLecture ? '<div class="memo-lec"><i class="tone-dot tone-' + toneOf(m.lid) + '"></i>' + esc(memoLectureName(m)) + '</div>' : '')
    + (m.title ? '<h3>' + esc(m.title) + '</h3>' : '')
    + (m.body ? '<p class="memo-body">' + esc(m.body) + '</p>' : '')
    + '</article>';
}

function bindMemoCards(root, after){
  $$('[data-done]', root).forEach(function(b){
    b.addEventListener('click', function(e){
      e.stopPropagation();
      const list = loadMemos();
      const m = list.find(x => x.id === b.getAttribute('data-done'));
      if (!m) return;
      m.done = !m.done; m.at = Date.now();
      saveMemos(list);
      toast(m.done ? '완료로 표시했어요' : '다시 진행 중으로 바꿨어요');
      (after || rerender)();
    });
  });
  $$('[data-memo]', root).forEach(function(c){
    const open = function(){ openMemoEditor(null, c.getAttribute('data-memo'), after); };
    c.addEventListener('click', open);
    c.addEventListener('keydown', function(e){ if (e.key === 'Enter') open(); });
  });
}

function openMemoEditor(lid, memoId, after){
  const list = loadMemos();
  const cur = memoId ? list.find(m => m.id === memoId) : null;
  const lecId = cur ? cur.lid : lid;
  const lec = lectureOrOrphan(lecId);
  const m = cur || { type:'exam', title:'', body:'', date:'', pin:false };
  const lecOpts = lectures().map(l => '<option value="' + esc(l.id) + '"' + (l.id === lecId ? ' selected' : '') + '>' + esc(String(l.name)) + '</option>').join('')
    + (lec && lec.orphan ? '<option value="' + esc(lec.id) + '" selected>' + esc(String(lec.name)) + ' (' + esc(lec.where) + ')</option>' : '');
  const body = '<div class="form memo-form">'
    + '<label class="field"><span>강의</span><select id="meLec">' + lecOpts + '</select></label>'
    + '<div class="field"><span>종류</span><div class="seg" id="meType" role="radiogroup">'
    + MEMO_TYPES.map(t => '<button type="button" role="radio" data-type="' + t.id + '" aria-checked="' + (t.id === m.type) + '" class="' + (t.id === m.type ? 'on' : '') + '">' + icon(t.icon, 'sm') + t.label + '</button>').join('')
    + '</div></div>'
    + '<label class="field"><span>제목</span><input id="meTitle" maxlength="80" value="' + esc(m.title) + '" placeholder="' + esc(memoType(m.type).hint) + '" autofocus></label>'
    + '<label class="field"><span>내용</span><textarea id="meBody" rows="6" placeholder="범위, 꼭 외울 것, 해야 할 일 등을 자유롭게 적어 주세요">' + esc(m.body) + '</textarea></label>'
    + '<div class="field-row">'
    + '<label class="field"><span id="meDateLabel">' + esc(memoType(m.type).dateLabel) + '</span><input type="date" id="meDate" value="' + esc(m.date || '') + '"></label>'
    + '<label class="toggle"><input type="checkbox" id="mePin"' + (m.pin ? ' checked' : '') + '><i></i><span>맨 위에 고정</span></label>'
    + '</div></div>';
  const footer = (cur ? '<button type="button" class="btn ghost danger-text" id="meDel">' + icon('trash', 'sm') + '삭제</button>' : '<span></span>')
    + '<button type="button" class="btn primary" id="meSave">' + (cur ? '저장' : '메모 추가') + '</button>';
  if (!lectures().length && !lec){
    openPanel('메모 추가', emptyState('calendar', '시간표에 강의가 없어요', '시간표 화면에서 강의를 먼저 입력해 주세요.'));
    return;
  }
  openPanel(cur ? '메모 수정' : '새 메모', body, { footer:footer });
  let type = m.type;
  $$('#meType button').forEach(function(b){
    b.addEventListener('click', function(){
      type = b.getAttribute('data-type');
      $$('#meType button').forEach(x => { x.classList.toggle('on', x === b); x.setAttribute('aria-checked', x === b); });
      $('#meDateLabel').textContent = memoType(type).dateLabel;
      $('#meTitle').placeholder = memoType(type).hint;
    });
  });
  $('#meSave').addEventListener('click', function(){
    const title = $('#meTitle').value.trim();
    const text = $('#meBody').value.replace(/\s+$/, '');
    if (!title && !text.trim()){ toast('제목이나 내용을 적어 주세요'); $('#meTitle').focus(); return; }
    const chosen = $('#meLec').value;
    const l = lectureOrOrphan(chosen);
    const all = loadMemos();
    const rec = cur ? all.find(x => x.id === cur.id) : { id:uid(), done:false, created:Date.now() };
    Object.assign(rec, { lid:chosen, lname:l ? l.name : (rec.lname || ''), lprof:l ? l.prof : (rec.lprof || ''),
      type:type, title:title, body:text, date:$('#meDate').value || '', pin:$('#mePin').checked, at:Date.now() });
    if (!cur) all.push(rec);
    saveMemos(all);
    closePanel(true);
    toast(cur ? '메모를 저장했어요' : '메모를 추가했어요');
    (after || rerender)();
  });
  if (cur) $('#meDel').addEventListener('click', function(){
    confirmPanel('메모 삭제', '이 메모를 삭제할까요? 되돌릴 수 없어요.', '삭제', function(){
      saveMemos(loadMemos().filter(x => x.id !== cur.id));
      toast('메모를 삭제했어요');
      (after || rerender)();
    });
  });
}

function memoTypeCounts(list){
  const c = {};
  MEMO_TYPES.forEach(t => c[t.id] = 0);
  list.forEach(m => { c[m.type] = (c[m.type] || 0) + 1; });
  return c;
}

function lectureRowHTML(l, active){
  const n = memoCount(l.id);
  return '<button type="button" class="lec-row' + (active ? ' on' : '') + '" data-lec="' + esc(l.id) + '">'
    + '<i class="tone-bar tone-' + toneOf(l.id) + '"></i>'
    + '<div class="lec-main"><b>' + esc(String(l.name)) + '</b><small>'
    + (l.orphan ? esc(l.where) : esc(lectureSchedule(l)) + (l.prof ? ' · ' + esc(l.prof) : ''))
    + '</small></div>'
    + (n ? '<span class="count">' + n + '</span>' : '<span class="count zero">+</span>')
    + '</button>';
}

function upcomingStripHTML(){
  const up = upcomingMemos(8);
  if (!up.length) return '';
  return '<section class="up-strip"><div class="sec-head"><h2>다가오는 일정</h2><span>' + up.length + '개</span></div><div class="up-scroll">'
    + up.map(m => '<button type="button" class="up-card t-' + m.type + '" data-memo-open="' + esc(m.id) + '">'
      + '<span class="up-top">' + ddayChip(m.date) + '<em>' + memoType(m.type).label + '</em></span>'
      + '<b>' + esc(m.title || m.body.split('\n')[0]) + '</b>'
      + '<small><i class="tone-dot tone-' + toneOf(m.lid) + '"></i>' + esc(memoLectureName(m)) + ' · ' + shortDate(m.date) + '</small></button>').join('')
    + '</div></section>';
}

function lectureBoardHTML(l){
  const list = memosFor(l.id);
  const counts = memoTypeCounts(list);
  const f = state.memoFilter;
  const shown = f === 'all' ? list : list.filter(m => m.type === f);
  const nextDated = list.filter(m => m.date && m.date >= todayStr() && !m.done).sort((a, b) => a.date < b.date ? -1 : 1)[0];
  let h = '<div class="board-head tone-' + toneOf(l.id) + '">'
    + (UI.desktop ? '' : '<button type="button" class="back-btn" id="lecBack">' + icon('chevronL') + '강의 목록</button>')
    + '<div class="board-title"><h2>' + esc(String(l.name)) + '</h2>'
    + '<div class="board-meta">'
    + (l.prof ? '<span>' + icon('user', 'sm') + esc(l.prof) + ' 교수</span>' : '')
    + (l.blocks.length ? '<span>' + icon('clock', 'sm') + esc(l.blocks.map(b => DAYS[b.day - 1] + ' ' + periodLabel(b)).join(', ')) + '</span>' : '')
    + (l.room ? '<span>' + icon('map', 'sm') + esc(String(l.room)) + '</span>' : '')
    + (l.orphan ? '<span>' + esc(l.where) + '</span>' : '')
    + '</div></div>'
    + '<button type="button" class="btn primary" id="memoAdd">' + icon('plus', 'sm') + '메모</button>'
    + '</div>';
  h += '<div class="type-stats">' + MEMO_TYPES.map(t => '<div class="stat t-' + t.id + '">' + icon(t.icon, 'sm') + '<span>' + t.label + '</span><b>' + counts[t.id] + '</b></div>').join('')
    + (nextDated ? '<div class="stat next">' + icon('clock', 'sm') + '<span>다음 ' + esc(memoType(nextDated.type).dateLabel) + '</span><b>' + ddayText(daysUntil(nextDated.date)) + '</b></div>' : '')
    + '</div>';
  h += '<div class="chips" role="tablist">'
    + '<button type="button" class="chip' + (f === 'all' ? ' on' : '') + '" data-filter="all">전체 ' + list.length + '</button>'
    + MEMO_TYPES.map(t => '<button type="button" class="chip' + (f === t.id ? ' on' : '') + '" data-filter="' + t.id + '">' + t.label + (counts[t.id] ? ' ' + counts[t.id] : '') + '</button>').join('')
    + '</div>';
  if (!shown.length){
    h += emptyState('note', list.length ? '이 종류의 메모가 없어요' : '아직 메모가 없어요',
      '시험범위, 중요내용, 공부일정처럼 이 강의에서 기억할 것을 적어 두세요.',
      '<div class="quick-add">' + MEMO_TYPES.slice(0, 4).map(t => '<button type="button" class="btn soft sm" data-quick="' + t.id + '">' + icon(t.icon, 'sm') + t.label + '</button>').join('') + '</div>');
  } else {
    h += '<div class="memo-grid">' + shown.map(m => memoCardHTML(m)).join('') + '</div>';
  }
  return h;
}

function allMemosHTML(){
  const q = state.memoQuery.trim().toLowerCase();
  let list = sortMemos(loadMemos());
  if (q) list = list.filter(m => (m.title + ' ' + m.body + ' ' + memoLectureName(m)).toLowerCase().indexOf(q) >= 0);
  if (state.memoFilter !== 'all') list = list.filter(m => m.type === state.memoFilter);
  const f = state.memoFilter;
  let h = '<div class="board-head plain"><div class="board-title"><h2>' + (q ? '‘' + esc(state.memoQuery.trim()) + '’ 검색 결과' : '모든 메모') + '</h2>'
    + '<div class="board-meta"><span>' + list.length + '개</span></div></div>'
    + '<button type="button" class="btn primary" id="memoAdd">' + icon('plus', 'sm') + '메모</button></div>';
  h += '<div class="chips"><button type="button" class="chip' + (f === 'all' ? ' on' : '') + '" data-filter="all">전체</button>'
    + MEMO_TYPES.map(t => '<button type="button" class="chip' + (f === t.id ? ' on' : '') + '" data-filter="' + t.id + '">' + t.label + '</button>').join('') + '</div>';
  h += list.length ? '<div class="memo-grid">' + list.map(m => memoCardHTML(m, { showLecture:true })).join('') + '</div>'
    : emptyState('search', q ? '맞는 메모가 없어요' : '아직 메모가 없어요', q ? '다른 낱말로 찾아보세요.' : '왼쪽에서 강의를 고르고 첫 메모를 남겨 보세요.');
  return h;
}

function searchBoxHTML(){
  return '<label class="search">' + icon('search') + '<input id="memoSearch" type="search" placeholder="메모 검색" value="' + esc(state.memoQuery) + '"></label>';
}

