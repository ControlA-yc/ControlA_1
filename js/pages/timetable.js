function visiblePeriods(blocks){
  let max = 9;
  blocks.forEach(b => { if (b.end > max) max = b.end; });
  return Math.min(max, PERIODS.length);
}

function layoutDay(list){
  const sorted = list.slice().sort((a, b) => a.start - b.start || b.end - a.end);
  const lanesEnd = [];
  sorted.forEach(function(b){
    let lane = lanesEnd.findIndex(e => e < b.start);
    if (lane < 0){ lane = lanesEnd.length; lanesEnd.push(b.end); } else lanesEnd[lane] = b.end;
    b._lane = lane;
  });
  sorted.forEach(function(b){
    const overlap = sorted.filter(x => x.start <= b.end && x.end >= b.start);
    b._lanes = Math.max.apply(null, overlap.map(x => x._lane)) + 1;
  });
  return sorted;
}

function nowLineOffset(maxP){
  const m = nowMin();
  for (let i = 0; i < maxP; i++){
    const s = toMin(PERIODS[i][1]), e = toMin(PERIODS[i][2]);
    const nextS = i + 1 < PERIODS.length ? toMin(PERIODS[i + 1][1]) : e;
    if (m >= s && m < nextS) return i + Math.min(1, (m - s) / (e - s));
  }
  return null;
}

function blockHTML(b){
  const isPers = b.kind === 'personal';
  const n = isPers ? 0 : memoCount(b.id);
  const cls = 'tt-block ' + (isPers ? 'personal' : 'tone-' + toneOf(b.id));
  const style = 'top:calc(var(--row) * ' + (b.start - 1) + ' + 2px);height:calc(var(--row) * ' + (b.end - b.start + 1) + ' - 4px);'
    + 'left:calc(' + (100 / b._lanes * b._lane) + '% + 2px);width:calc(' + (100 / b._lanes) + '% - 4px)';
  return '<button type="button" class="' + cls + '" style="' + style + '" data-block="' + esc(b.id) + '">'
    + '<b>' + esc(b.name) + '</b>'
    + (isPers ? '<small>' + esc(b.tag) + '</small>' : (b.room ? '<small>' + esc(b.room) + '</small>' : ''))
    + (n ? '<span class="memo-badge" title="메모 ' + n + '개">' + icon('note', 'xs') + n + '</span>' : '')
    + '</button>';
}

function gridHTML(){
  const blocks = allBlocks();
  const maxP = visiblePeriods(blocks);
  const dow = new Date().getDay();
  let h = '<div class="tt-grid" style="--periods:' + maxP + '">';
  h += '<div class="tt-corner"></div>' + DAYS.map((d, i) => '<div class="tt-day' + (dow === i + 1 ? ' today' : '') + '">' + d + '</div>').join('');
  h += '<div class="tt-times">' + PERIODS.slice(0, maxP).map((p, i) => '<div class="tt-time"><b>' + (i + 1) + '</b><small>' + p[1] + '</small></div>').join('') + '</div>';
  for (let d = 1; d <= 5; d++){
    const list = layoutDay(blocks.filter(b => b.day === d));
    h += '<div class="tt-col' + (dow === d ? ' today' : '') + '">';
    for (let p = 0; p < maxP; p++) h += '<button type="button" class="tt-cell" data-slot="' + d + '-' + (p + 1) + '" aria-label="' + DAYS[d - 1] + '요일 ' + (p + 1) + '교시에 수업 추가"></button>';
    if (dow === d){
      const off = nowLineOffset(maxP);
      if (off != null) h += '<div class="tt-now" style="top:calc(var(--row) * ' + off.toFixed(3) + ')"></div>';
    }
    h += list.map(blockHTML).join('') + '</div>';
  }
  h += '</div>';
  return h;
}

function blockById(id){ return allBlocks().find(b => b.id === id) || null; }

function lectureDetailHTML(id){
  const b = id ? blockById(id) : null;
  const l = id && !b ? lectureById(id) : null;
  if (!b && !l) return emptyState('calendar', '강의를 골라 주세요', '시간표의 수업을 누르면 강의 정보와 메모가 여기에 나와요. 빈 칸을 누르면 그 시간에 수업을 추가할 수 있어요.');
  if (b && b.kind === 'personal'){
    return '<div class="lec-detail">'
      + '<div class="lec-hero personal"><span class="pill">' + esc(b.tag) + '</span><h3>' + esc(b.name) + '</h3>'
      + '<p>' + DAYS[b.day - 1] + '요일 · ' + periodLabel(b) + ' · ' + timeRange(b) + '</p></div>'
      + (b.room ? '<div class="kv">' + icon('map', 'sm') + '<span>' + esc(b.room) + '</span></div>' : '')
      + (b.prof ? '<div class="kv">' + icon('note', 'sm') + '<span>' + esc(b.prof) + '</span></div>' : '')
      + '<div class="btn-row"><button type="button" class="btn soft" data-pers-edit="' + esc(b.uid) + '">' + icon('edit', 'sm') + '수정</button>'
      + '<button type="button" class="btn ghost danger-text" data-pers-del="' + esc(b.uid) + '">' + icon('trash', 'sm') + '삭제</button></div></div>';
  }
  const lec = l || lectureById(b.id);
  const memos = memosFor(lec.id);
  let h = '<div class="lec-detail">'
    + '<div class="lec-hero tone-' + toneOf(lec.id) + '"><h3>' + esc(lec.name) + '</h3><p>' + (lec.prof ? esc(lec.prof) + ' 교수' : '담당 교수 미입력') + '</p></div>'
    + '<div class="kv">' + icon('clock', 'sm') + '<span>' + (lec.blocks.length ? lec.blocks.map(x => DAYS[x.day - 1] + ' ' + periodLabel(x) + ' <em>' + timeRange(x) + '</em>').join('<br>') : '시간 미정') + '</span></div>'
    + '<div class="kv">' + icon('map', 'sm') + '<span>' + esc(lec.room || '강의실 미입력') + '</span></div>'
    + '<div class="lec-memos"><div class="sec-head"><h4>강의 메모</h4><span>' + memos.length + '개</span></div>';
  if (memos.length){
    h += memos.slice(0, 3).map(m => {
      const t = memoType(m.type);
      return '<button type="button" class="memo-mini t-' + t.id + (m.done ? ' is-done' : '') + '" data-memo-edit="' + esc(m.id) + '">'
        + '<span class="memo-type">' + icon(t.icon, 'xs') + t.label + '</span><b>' + esc(m.title || m.body.split('\n')[0]) + '</b>'
        + (m.date ? ddayChip(m.date, m.done) : '') + '</button>';
    }).join('');
    if (memos.length > 3) h += '<div class="more-note">외 ' + (memos.length - 3) + '개</div>';
  } else {
    h += '<p class="muted">시험범위나 중요한 내용을 강의별로 적어 둘 수 있어요.</p>';
  }
  h += '</div><div class="btn-row">'
    + '<button type="button" class="btn primary" data-memo-new="' + esc(lec.id) + '">' + icon('plus', 'sm') + '메모 추가</button>'
    + '<button type="button" class="btn soft" data-memo-all="' + esc(lec.id) + '">메모 모아보기</button></div>'
    + '<div class="btn-row subtle"><button type="button" class="link-btn" data-lec-edit="' + esc(lec.id) + '">' + icon('edit', 'xs') + '강의 정보 수정</button>'
    + '<button type="button" class="link-btn danger-text" data-lec-del="' + esc(lec.id) + '">' + icon('trash', 'xs') + '강의 삭제</button></div>';
  return h + '</div>';
}

function bindLectureDetail(root, afterChange){
  const done = afterChange || function(){ rerender(); };
  $$('[data-memo-edit]', root).forEach(b => b.addEventListener('click', () => openMemoEditor(null, b.getAttribute('data-memo-edit'), done)));
  $$('[data-memo-new]', root).forEach(b => b.addEventListener('click', () => openMemoEditor(b.getAttribute('data-memo-new'), null, done)));
  $$('[data-memo-all]', root).forEach(b => b.addEventListener('click', function(){
    closePanel(true);
    state.selectedLecture = b.getAttribute('data-memo-all'); state.memoFilter = 'all'; state.memoQuery = '';
    go('memos');
  }));
  $$('[data-lec-edit]', root).forEach(b => b.addEventListener('click', () => openLectureForm(b.getAttribute('data-lec-edit'))));
  $$('[data-lec-del]', root).forEach(b => b.addEventListener('click', function(){
    const l = lectureById(b.getAttribute('data-lec-del'));
    confirmPanel('강의 삭제', '‘' + l.name + '’ 강의를 시간표에서 지울까요? 이 강의의 메모는 ‘지난 강의’로 남아 있어요.', '삭제', function(){
      removeLecture(l.id); state.ttSel = null; toast('강의를 삭제했어요'); rerender();
    });
  }));
  $$('[data-pers-edit]', root).forEach(b => b.addEventListener('click', () => openPersonalForm(b.getAttribute('data-pers-edit'))));
  $$('[data-pers-del]', root).forEach(b => b.addEventListener('click', function(){
    confirmPanel('일정 삭제', '이 개인 일정을 삭제할까요?', '삭제', function(){
      savePersonal(loadPersonal().filter(p => p.id !== b.getAttribute('data-pers-del')));
      state.ttSel = null; toast('일정을 삭제했어요'); rerender();
    });
  }));
}

function periodSelect(cls, val){
  return '<select class="' + cls + '">' + PERIODS.map((p, i) => '<option value="' + (i + 1) + '"' + ((i + 1) === +val ? ' selected' : '') + '>' + p[0] + ' ' + p[1] + '</option>').join('') + '</select>';
}

function daySelect(cls, val){
  return '<select class="' + cls + '">' + DAYS.map((d, i) => '<option value="' + (i + 1) + '"' + ((i + 1) === +val ? ' selected' : '') + '>' + d + '요일</option>').join('') + '</select>';
}

function slotRowHTML(s){
  return '<div class="slot-row">' + daySelect('s-day', s.day) + periodSelect('s-start', s.start) + '<span class="slot-dash">~</span>' + periodSelect('s-end', s.end)
    + '<button type="button" class="icon-btn sm" data-slot-del aria-label="이 시간 빼기">' + icon('x', 'sm') + '</button></div>';
}

function ensureTimetable(cb){
  if (activeTimetable()) return cb();
  openTimetableManager(true, cb);
}

function openLectureForm(editId, preset){
  ensureTimetable(function(){
    const cur = editId ? rawLectures().find(l => l.id === editId) : null;
    const l = cur || { name:'', prof:'', room:'', tone:nextTone(), slots:[preset || { day:1, start:1, end:2 }] };
    const body = '<div class="form">'
      + '<label class="field"><span>강의명</span><input id="lfName" maxlength="40" value="' + esc(l.name) + '" placeholder="예: 공업수학" autofocus></label>'
      + '<div class="field-row"><label class="field"><span>교수</span><input id="lfProf" maxlength="20" value="' + esc(l.prof) + '"></label>'
      + '<label class="field"><span>강의실</span><input id="lfRoom" maxlength="30" value="' + esc(l.room) + '" placeholder="예: A201"></label></div>'
      + '<div class="field"><span>수업 시간</span><div id="lfSlots">' + (l.slots.length ? l.slots : [{ day:1, start:1, end:2 }]).map(slotRowHTML).join('') + '</div>'
      + '<button type="button" class="btn ghost sm add-slot" id="lfAddSlot">' + icon('plus', 'sm') + '시간 추가</button></div>'
      + '<div class="field"><span>색상</span><div class="tone-pick" id="lfTone">'
      + Array.from({ length:LECTURE_TONES }, (_, i) => '<button type="button" class="tone-' + i + (i === +l.tone ? ' on' : '') + '" data-tone="' + i + '" aria-label="색상 ' + (i + 1) + '"></button>').join('')
      + '</div></div></div>';
    openPanel(cur ? '강의 수정' : '강의 추가', body, { footer:'<button type="button" class="btn primary block" id="lfSave">' + (cur ? '저장' : '시간표에 추가') + '</button>' });
    let tone = +l.tone;
    const slotsBox = $('#lfSlots');
    const bindDel = () => $$('[data-slot-del]', slotsBox).forEach(b => { b.onclick = function(){ if ($$('.slot-row', slotsBox).length > 1) b.parentNode.remove(); else toast('수업 시간은 하나 이상 있어야 해요'); }; });
    bindDel();
    $('#lfAddSlot').addEventListener('click', function(){
      const last = $$('.slot-row', slotsBox).pop();
      const s = last ? { day:Math.min(5, +$('.s-day', last).value + 1), start:+$('.s-start', last).value, end:+$('.s-end', last).value } : { day:1, start:1, end:2 };
      slotsBox.insertAdjacentHTML('beforeend', slotRowHTML(s)); bindDel();
    });
    $$('#lfTone button').forEach(b => b.addEventListener('click', function(){ tone = +b.getAttribute('data-tone'); $$('#lfTone button').forEach(x => x.classList.toggle('on', x === b)); }));
    $('#lfSave').addEventListener('click', function(){
      const name = $('#lfName').value.trim();
      if (!name){ toast('강의명을 적어 주세요'); $('#lfName').focus(); return; }
      const slots = $$('.slot-row', slotsBox).map(r => ({ day:+$('.s-day', r).value, start:+$('.s-start', r).value, end:+$('.s-end', r).value }));
      if (slots.some(s => s.end < s.start)){ toast('끝 교시가 시작 교시보다 빠른 시간이 있어요'); return; }
      saveLecture({ id:cur ? cur.id : uid(), name:name, prof:$('#lfProf').value.trim(), room:$('#lfRoom').value.trim(), tone:tone, slots:slots });
      closePanel(true);
      toast(cur ? '강의를 저장했어요' : '‘' + name + '’ 강의를 추가했어요');
      rerender();
    });
  });
}

function openPersonalForm(editId, preset){
  const cur = editId ? loadPersonal().find(p => p.id === editId) : null;
  const p = cur || Object.assign({ kind:'개인', title:'', day:1, start:1, end:1, memo:'', room:'' }, preset || {});
  const body = '<div class="form">'
    + '<div class="field"><span>종류</span><div class="seg" id="pfKind">' + PERSONAL_KINDS.map(k => '<button type="button" data-kind="' + k + '" class="' + (k === p.kind ? 'on' : '') + '">' + k + '</button>').join('') + '</div></div>'
    + '<label class="field"><span>이름</span><input id="pfTitle" maxlength="30" value="' + esc(p.title) + '" placeholder="예: 도서관 근로" autofocus></label>'
    + '<div class="field"><span>시간</span><div class="slot-row" id="pfSlot">' + daySelect('s-day', p.day) + periodSelect('s-start', p.start) + '<span class="slot-dash">~</span>' + periodSelect('s-end', p.end) + '</div></div>'
    + '<div class="field-row"><label class="field"><span>장소</span><input id="pfRoom" maxlength="30" value="' + esc(p.room) + '"></label>'
    + '<label class="field"><span>메모</span><input id="pfMemo" maxlength="60" value="' + esc(p.memo) + '"></label></div>'
    + '<p class="muted small">개인 일정은 학과·반을 바꿔도 모든 시간표에 함께 보여요.</p></div>';
  openPanel(cur ? '개인 일정 수정' : '개인 일정 추가', body, { footer:'<button type="button" class="btn primary block" id="pfSave">' + (cur ? '저장' : '추가') + '</button>' });
  let kind = p.kind;
  $$('#pfKind button').forEach(b => b.addEventListener('click', function(){ kind = b.getAttribute('data-kind'); $$('#pfKind button').forEach(x => x.classList.toggle('on', x === b)); }));
  $('#pfSave').addEventListener('click', function(){
    const title = $('#pfTitle').value.trim();
    if (!title){ toast('이름을 적어 주세요'); return; }
    const r = $('#pfSlot');
    const slot = { day:+$('.s-day', r).value, start:+$('.s-start', r).value, end:+$('.s-end', r).value };
    if (slot.end < slot.start){ toast('끝 교시가 시작 교시보다 빨라요'); return; }
    const list = loadPersonal();
    const rec = cur ? list.find(x => x.id === cur.id) : { id:uid() };
    Object.assign(rec, slot, { kind:kind, title:title, room:$('#pfRoom').value.trim(), memo:$('#pfMemo').value.trim() });
    if (!cur) list.push(rec);
    savePersonal(list); closePanel(true); toast(cur ? '일정을 저장했어요' : '일정을 추가했어요'); rerender();
  });
}

function openSlotChooser(day, period){
  const label = DAYS[day - 1] + '요일 ' + period + '교시';
  openPanel(label, '<div class="choice-list">'
    + '<button type="button" class="choice" id="scLec">' + icon('book') + '<div><b>강의 추가</b><small>' + label + '부터 시작하는 수업</small></div>' + icon('chevronR', 'sm') + '</button>'
    + '<button type="button" class="choice" id="scPers">' + icon('clock') + '<div><b>개인 일정 추가</b><small>국가근로 · 동아리 · 알바 등</small></div>' + icon('chevronR', 'sm') + '</button>'
    + '</div>');
  const end = Math.min(PERIODS.length, period + 1);
  $('#scLec').addEventListener('click', () => openLectureForm(null, { day:day, start:period, end:end }));
  $('#scPers').addEventListener('click', () => openPersonalForm(null, { day:day, start:period, end:period }));
}

function openTimetableManager(mustCreate, after){
  const list = loadTimetables();
  const act = activeTimetable();
  const rows = list.map(t => '<div class="tt-profile' + (act && act.id === t.id ? ' on' : '') + '">'
    + '<button type="button" class="tt-profile-main" data-tt-use="' + esc(t.id) + '"><i class="radio"></i><div><b>' + esc(timetableLabel(t)) + '</b><small>강의 ' + (t.lectures || []).length + '개</small></div></button>'
    + '<button type="button" class="icon-btn sm" data-tt-edit="' + esc(t.id) + '" aria-label="이름 바꾸기">' + icon('edit', 'sm') + '</button>'
    + '<button type="button" class="icon-btn sm" data-tt-del="' + esc(t.id) + '" aria-label="삭제">' + icon('trash', 'sm') + '</button></div>').join('');
  const body = (list.length ? '<div class="tt-profiles">' + rows + '</div><div class="divider"><span>새 시간표</span></div>'
      : '<div class="callout">' + (mustCreate ? '시간표를 먼저 만들어 주세요. ' : '') + '학과와 반을 적으면 그 이름으로 시간표가 따로 저장돼요. 비워 두면 ‘내 시간표’로 만들어요.</div>')
    + '<div class="form"><div class="field-row"><label class="field"><span>학과</span><input id="tmDept" maxlength="30" placeholder="예: 전기전자공학과" list="tmDeptList"></label>'
    + '<label class="field"><span>학년 · 반</span><input id="tmCls" maxlength="20" placeholder="예: 1A"></label></div>'
    + '<datalist id="tmDeptList">' + Array.from(new Set(list.map(t => t.dept).filter(Boolean))).map(d => '<option value="' + esc(d) + '">').join('') + '</datalist>'
    + '<button type="button" class="btn primary block" id="tmCreate">' + icon('plus', 'sm') + '새 시간표 만들기</button></div>'
    + (list.length ? '<p class="muted small">학과·반마다 시간표와 강의가 따로 저장돼요. 강의 메모는 강의에 연결돼 있어요.</p>' : '');
  openPanel('시간표 관리', body);
  $('#tmCreate').addEventListener('click', function(){
    const t = createTimetable($('#tmDept').value.trim(), $('#tmCls').value.trim());
    closePanel(true); syncShell();
    toast('‘' + timetableLabel(t) + '’ 시간표를 만들었어요');
    if (after) after(); else rerender();
  });
  $$('[data-tt-use]').forEach(b => b.addEventListener('click', function(){
    setActiveTimetable(b.getAttribute('data-tt-use'));
    state.ttSel = null; state.selectedLecture = null;
    closePanel(true); syncShell(); rerender();
    toast('‘' + timetableLabel(activeTimetable()) + '’ 시간표로 바꿨어요');
  }));
  $$('[data-tt-edit]').forEach(b => b.addEventListener('click', function(){
    const t = loadTimetables().find(x => x.id === b.getAttribute('data-tt-edit'));
    openPanel('시간표 이름 바꾸기', '<div class="form"><div class="field-row"><label class="field"><span>학과</span><input id="teDept" maxlength="30" value="' + esc(t.dept) + '"></label>'
      + '<label class="field"><span>학년 · 반</span><input id="teCls" maxlength="20" value="' + esc(t.cls) + '"></label></div></div>',
      { footer:'<button type="button" class="btn primary block" id="teSave">저장</button>' });
    $('#teSave').addEventListener('click', function(){
      updateTimetable(t.id, x => { x.dept = $('#teDept').value.trim(); x.cls = $('#teCls').value.trim(); });
      closePanel(true); syncShell(); rerender(); toast('이름을 바꿨어요');
    });
  }));
  $$('[data-tt-del]').forEach(b => b.addEventListener('click', function(){
    const t = loadTimetables().find(x => x.id === b.getAttribute('data-tt-del'));
    confirmPanel('시간표 삭제', '‘' + timetableLabel(t) + '’ 시간표와 강의 ' + (t.lectures || []).length + '개를 지울까요? 강의 메모는 ‘지난 강의’로 남아요.', '삭제', function(){
      deleteTimetable(t.id); state.ttSel = null; syncShell(); rerender(); toast('시간표를 삭제했어요');
    });
  }));
}

function openClassPicker(){ openTimetableManager(false); }

function lectureListSideHTML(){
  const lecs = lectures();
  if (!lecs.length) return '<div class="sec-head"><h4>이번 학기 강의</h4></div><p class="muted">아직 입력한 강의가 없어요.</p>';
  return '<div class="sec-head"><h4>이번 학기 강의</h4><span>' + lecs.length + '과목</span></div><div class="lec-mini-list">'
    + lecs.map(l => {
      const n = memoCount(l.id);
      return '<button type="button" class="lec-mini' + (state.ttSel === l.id ? ' on' : '') + '" data-lec-pick="' + esc(l.id) + '"><i class="tone-dot tone-' + toneOf(l.id) + '"></i>'
        + '<span>' + esc(l.name) + '</span>' + (n ? '<em>' + icon('note', 'xs') + n + '</em>' : '') + '</button>';
    }).join('') + '</div>';
}

function ttEmptyHTML(){
  const t = activeTimetable();
  return '<div class="tt-empty">' + emptyState('calendar', t ? '강의를 입력해 보세요' : '시간표를 만들어 주세요',
    t ? '위의 ‘강의’ 버튼이나 표의 빈 칸을 눌러 수업을 하나씩 넣을 수 있어요.' : '학과와 반을 적어 시간표를 만들면 강의를 직접 입력할 수 있어요.',
    t ? '<button type="button" class="btn primary sm" id="ttEmptyAdd">' + icon('plus', 'sm') + '첫 강의 추가</button>'
      : '<button type="button" class="btn primary sm" data-action="class">' + icon('plus', 'sm') + '시간표 만들기</button>') + '</div>';
}

PAGES.timetable = {
  render(main){
    const t = activeTimetable();
    const actions = '<button type="button" class="btn primary sm" id="ttAddLec">' + icon('plus', 'sm') + '강의</button>'
      + '<button type="button" class="btn soft sm" id="ttAddPers">' + icon('plus', 'sm') + '개인 일정</button>';
    const empty = !allBlocks().length;
    if (UI.desktop){
      if (state.ttSel && !blockById(state.ttSel) && !lectureById(state.ttSel)) state.ttSel = null;
      main.innerHTML = pageHead('시간표', esc(timetableLabel(t)) + (t ? ' · 강의 ' + lectures().length + '개' : ''), '<button type="button" class="btn ghost sm" data-action="class">' + icon('list', 'sm') + '시간표 관리</button>' + actions)
        + '<div class="tt-layout"><section class="card tt-card">' + gridHTML() + (empty ? ttEmptyHTML() : '') + '</section>'
        + '<aside class="tt-side"><div class="card side-detail" id="ttDetail">' + lectureDetailHTML(state.ttSel) + '</div>'
        + '<div class="card">' + lectureListSideHTML() + '</div></aside></div>';
      bindLectureDetail($('#ttDetail'));
    } else {
      main.innerHTML = '<div class="page tt-page"><div class="tt-toolbar"><button type="button" class="tt-class" data-action="class"><b>' + esc(timetableLabel(t)) + '</b>'
        + '<small>' + (t ? '강의 ' + lectures().length + '개 · 바꾸기' : '시간표 만들기') + '</small>' + icon('chevronR', 'sm') + '</button>'
        + '<div class="tt-acts">' + actions + '</div></div>'
        + '<section class="tt-card">' + gridHTML() + (empty ? ttEmptyHTML() : '') + '</section></div>';
    }
    const select = function(id){
      if (UI.desktop){
        state.ttSel = id;
        $$('.tt-block', main).forEach(x => x.classList.toggle('on', x.getAttribute('data-block') === id));
        $$('.lec-mini', main).forEach(x => x.classList.toggle('on', x.getAttribute('data-lec-pick') === id));
        const d = $('#ttDetail'); d.innerHTML = lectureDetailHTML(id); bindLectureDetail(d);
      } else {
        const blk = blockById(id);
        openPanel(blk && blk.kind === 'personal' ? '개인 일정' : '강의 정보', lectureDetailHTML(id));
        bindLectureDetail($('#panelBody'), function(){ closePanel(true); rerender(); });
      }
    };
    $$('[data-block]', main).forEach(b => b.addEventListener('click', () => select(b.getAttribute('data-block'))));
    $$('[data-lec-pick]', main).forEach(b => b.addEventListener('click', () => select(b.getAttribute('data-lec-pick'))));
    $$('[data-slot]', main).forEach(b => b.addEventListener('click', function(){
      const p = b.getAttribute('data-slot').split('-');
      ensureTimetable(() => openSlotChooser(+p[0], +p[1]));
    }));
    if (state.ttSel) $$('.tt-block', main).forEach(x => x.classList.toggle('on', x.getAttribute('data-block') === state.ttSel));
    $('#ttAddLec').addEventListener('click', () => openLectureForm(null));
    $('#ttAddPers').addEventListener('click', () => openPersonalForm(null));
    const ea = $('#ttEmptyAdd', main);
    if (ea) ea.addEventListener('click', () => openLectureForm(null));
  }
};
