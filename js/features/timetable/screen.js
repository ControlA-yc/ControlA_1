/* js/features/timetable/screen.js — 시간표 화면(학과·반 선택, 주간 그리드, 개인 일정 추가·수정) */

/* ---------------- 시간표 화면 ---------------- */
function deptOptions(){
  return DEPTS.map(d => '<option value="' + d.id + '"' + (state.dept === d.id ? ' selected' : '') + '>' + esc(d.name) + '</option>').join('');
}

function deptClasses(id){
  const d = DEPTS.find(x => x.id === id) || DEPTS[0];
  return d.groups.reduce((a, g) => a.concat(g.cls), []);
}

function clsOptions(){
  const d = DEPTS.find(x => x.id === state.dept) || DEPTS[0];
  return d.groups.map(g => '<optgroup label="' + esc(g.g) + '">'
    + g.cls.map(c => '<option value="' + c + '"' + (state.cls === c ? ' selected' : '') + '>' + esc(c) + '</option>').join('')
    + '</optgroup>').join('');
}

function clsFull(c){
  if (c === 'SAP') return 'SAP전공';
  if (c === 'SF') return '스마트팩토리 SW전공';
  const g = c.charAt(0), n = c.slice(1);
  if (g === '1') return '1학년 ' + n + '반';
  if (g === '2' || g === '3') return g + '학년 ' + n + '분반';
  return c;
}

function clsMetaText(){
  const m = CLASS_META[editKey()] || '';
  const base = clsFull(state.cls);
  if (!m || m === base || m === '계열(학과)공통') return base;
  return base + ' · ' + m;
}

/* 주간 시간표 그리드 — 학과·반 시간표와 트랙반 시간표를 함께 그린다.
   같은 요일·교시가 겹치면 한 칸에 여러 과목을 위아래로 쌓아 표시한다. */
function ttGroups(blocks){
  const out = { 1:[], 2:[], 3:[], 4:[], 5:[] };
  [1, 2, 3, 4, 5].forEach(function(d){
    const list = blocks.filter(function(b){ return b.day === d; }).sort(function(a, b){ return a.start - b.start || a.end - b.end; });
    const groups = [];
    list.forEach(function(b){
      const hit = groups.find(function(g){ return b.start <= g.end; });
      if (hit){
        hit.items.push(b);
        hit.end = Math.max(hit.end, b.end);
      } else {
        groups.push({ start:b.start, end:b.end, items:[b] });
      }
    });
    out[d] = groups;
  });
  return out;
}

/* v31 — 에브리타임식 시간표: 회색 격자 대신 과목마다 다른 파스텔 블록.
   색은 홈 '주간 미니 시간표'와 같은 함수(v30Tone)가 정하므로 두 화면의 같은 과목은 같은 색이다. */
function ttGridHTML(blocks, maxP, clickable){
  const groups = ttGroups(blocks);
  let html = '<div class="tt tt2" role="table" aria-label="주간 시간표" style="grid-template-rows:30px repeat(' + maxP + ',46px)">';
  html += '<div class="th p" style="grid-column:1;grid-row:1">교시</div>';
  DAYS.forEach(function(d, i){ html += '<div class="th" style="grid-column:' + (i + 2) + ';grid-row:1">' + d + '</div>'; });
  for (let p = 1; p <= maxP; p++){
    html += '<div class="pc" style="grid-column:1;grid-row:' + (p + 1) + '"><b>' + p + '</b>' + PERIODS[p - 1][1].slice(0, 5) + '</div>';
  }
  for (let p = 1; p <= maxP; p++){
    for (let d = 1; d <= 5; d++){
      const g = groups[d].find(function(x){ return x.start === p; });
      const col = 'grid-column:' + (d + 1) + ';';
      if (g){
        const span = g.end - p + 1;
        const anyTrk = g.items.some(function(x){ return x.trk; });
        const first = g.items[0];
        const onlyPers = g.items.every(function(x){ return x.pers; });
        const persItem = g.items.find(function(x){ return x.pers; });
        const persCls = onlyPers ? ' pers' + (persItem && persItem.tone && persItem.tone !== 'own' ? ' ' + persItem.tone : '') : '';
        const tone = onlyPers ? '' : ' ' + v30Tone(first.name);
        html += '<div class="cell has' + (anyTrk ? ' trk' : '') + (first.added ? ' add' : '') + persCls + '"'
          + (onlyPers
              ? ' role="button" tabindex="0" data-pers="' + esc(persItem.uid) + '"'
              : (clickable ? ' role="button" tabindex="0" data-course="' + esc(first.id) + '"' : ''))
          + ' style="' + col + 'grid-row:' + (p + 1) + '/span ' + span + '">'
          + '<div class="blk' + tone + '">'
          + g.items.map(function(it, i){
              return (it.pers && it.kind !== it.name ? '<span class="pk">' + esc(it.kind) + '</span>' : '')
                + '<span class="n' + (i ? ' multi' : '') + ttNameSizeClass(it.name) + '">' + esc(ttSpaced(it.name)) + '</span>'
                + (it.room ? '<span class="r">' + esc(shortRoom(it.room)) + '</span>' : '');
            }).join('')
          + '<span class="p">' + esc(periodLabel(first)) + '</span>'
          + '</div>'
          + '</div>';
        continue;
      }
      const covered = groups[d].some(function(x){ return x.start < p && x.end >= p; });
      if (covered) continue;
      html += '<div class="cell" style="' + col + 'grid-row:' + (p + 1) + '"></div>';
    }
  }
  html += '</div>';
  return html;
}

function trackSelOptions(){
  let html = '<option value="">트랙반 합치기 없음</option>';
  TRACK_MERGE_LIST.forEach(function(o){
    html += '<option value="' + esc(o.key) + '"' + (state.trackMerge === o.key ? ' selected' : '') + '>' + esc(o.name) + ' ' + esc(o.sec) + '</option>';
  });
  return html;
}

function renderTimetableV6(){
  const blocks = allBlocks();
  const courses = groupCourses(myBlocks());
  const tCourses = groupCourses(trackMergeBlocks());
  const dropIds = myEdit().drop;
  const pers = persSorted();
  const maxP = Math.max(6, ...blocks.map(function(e){ return e.end; }));
  const merge = !!state.trackMerge;

  let html = '<div class="selector">'
    + '<select id="deptSel" aria-label="학과">' + deptOptions() + '</select>'
    + '<select id="clsSel" aria-label="학년·반">' + clsOptions() + '</select>'
    + '</div>'
    + '<div class="selector" style="padding-top:8px">'
    + '<select id="trkSel" aria-label="트랙반 합치기">' + trackSelOptions() + '</select>'
    + '</div>';
  html += '<div class="tt-meta">' + esc(clsMetaText()) + (merge ? ' · 트랙반 ' + esc(trackMergeLabel()) + ' 함께 보기' : '') + '</div>';
  /* 표 바로 위 추가 란 — 과목(교양·전공)·개인 일정 모두 여기서 바로 */
  html += '<div class="tt-add" aria-label="시간표에 추가">'
    + '<div class="tt-add-top"><div class="tt-add-h">시간표에 추가</div>'
    + '<button class="btn ' + (state.ttEdit ? 'line' : 'ghost') + ' sm" type="button" id="editToggle">'
    + (state.ttEdit ? '편집 끝내기' : '내 시간표 수정') + '</button></div>'
    + '<div class="tt-add-btns">'
    + '<button class="btn sm" type="button" id="ttAddCourse">+ 과목 추가</button>'
    + '<button class="btn line sm" type="button" id="ttAddPers">+ 개인 일정</button>'
    + '</div>'
    + '<div class="tt-add-note">교양·전공 과목 · 국가근로·동아리·알바·개인</div>'
    + '</div>';

  html += ttGridHTML(blocks, maxP, true);
  if (merge){
    html += '<div class="tt-legend"><span><i class="dept"></i>학과 수업</span><span><i class="trk"></i>트랙반 수업(호박색 글자)</span></div>'
      + '<div class="note" style="padding-top:6px">트랙반 시간표는 개설강좌목록(SSU1900E) ‘공통학과’ 편성을 그대로 겹쳐 보여 줍니다. 트랙반 과목은 드랍·추가 대상이 아닙니다.</div>';
  }
  if (pers.length){
    html += '<div class="tt-legend"><span class="perslg"><i class="pers work"></i><i class="pers club"></i><i class="pers part"></i><i class="pers own"></i>개인 일정(국가근로·동아리·알바·개인) — 칸을 누르면 수정</span></div>';
  }
  html += '<div class="tt-legend"><span><i class="dept"></i>과목마다 다른 색</span><span><i class="trk"></i>트랙반은 테두리</span></div>';

  html += '<div class="note">2026학년도 2학기 <b>개설강좌목록(SSU1900E)</b> 실제 편성입니다(2026-11-27 조회). 1학년은 계열(학과)공통, 2·3학년은 세부전공·분반, 전공심화는 학사학위 전공심화 과정입니다. '
    + (myEdit().drop.length || myEdit().add.length ? '지금은 <b>내 시간표</b>로 드랍 ' + myEdit().drop.length + '과목 · 추가 ' + myEdit().add.length + '과목이 반영되어 있습니다.' : '수업이 실제와 다르면 [내 시간표 수정]에서 드랍·추가할 수 있습니다.')
    + (merge ? '' : ' 트랙반 수업이 따로 있으면 위 선택에서 <b>트랙반 합치기</b>를 골라 한 표로 볼 수 있습니다.') + '</div>';

  /* v40 — 수업 카드 목록 섹션 삭제(사용자 #30639) — 시간표 간을 탭하면 이미 과목 상세 시트가 열려 같은 목록과 중복이었다. */

  /* 개인 일정 — 국가근로·동아리·알바·개인 (이 기기 저장, 표·홈 오늘 일정에 함께 표시) */
  html += '<div class="v30-sep"></div>';
  html += '<div class="sect" style="padding-top:16px"><div class="sect-h"><h2>개인 일정</h2><span class="sub">' + pers.length + '개 · 이 기기 저장</span></div>'
    + '<div class="card">'
    + '<div class="row"><div><div style="font-size:13px;font-weight:600">국가근로 · 동아리 · 알바 · 개인</div><div class="sub">수업이 아닌 시간을 넣으면 표와 홈 오늘 일정에 다른 색으로 뜸니다</div></div>'
    + '<button class="btn sm" type="button" id="persNew">추가</button></div>';
  if (pers.length){
    pers.forEach(function(p){
      html += '<div class="row"><div><div style="font-size:13px;font-weight:600">' + (p.kind && p.kind !== p.title ? '<em class="pk">' + esc(p.kind) + '</em>' : '') + esc(p.title) + '</div>'
        + '<div class="sub">' + dayName(+p.day) + '요일 ' + p.start + '~' + p.end + '교시 (' + persStartLabel({ start:+p.start }) + '~' + persEndLabel({ end:+p.end }) + ')'
        + (p.room ? ' · ' + esc(p.room) : '') + (p.memo ? ' · ' + esc(p.memo) : '') + '</div></div>'
        + '<button class="btn line sm" type="button" data-pedit="' + esc(p.id) + '">수정</button>'
        + '<button class="btn danger sm" type="button" data-pdel="' + esc(p.id) + '">삭제</button></div>';
    });
  } else {
    html += '<div class="note" style="padding:8px 0 0">아직 없습니다. [추가]로 국가근로·동아리 시간을 넣어 두면 시간표 칸과 홈 오늘 일정에 수업과 다른 색으로 함께 뜸니다.</div>';
  }
  html += '</div></div>';

  if (merge){
    html += '<div class="v30-sep"></div>';
    html += '<div class="sect" style="padding-top:16px"><div class="sect-h"><h2>트랙반 수업</h2><span class="sub">' + esc(trackMergeLabel()) + ' · ' + tCourses.length + '과목</span></div><div class="card">';
    if (!tCourses.length) html += '<div class="empty">이 분반에 편성된 트랙 수업이 없습니다.</div>';
    tCourses.forEach(function(c){
      html += '<div class="item" data-course="' + esc(c.id) + '">'
        + '<div><div class="t"><span class="v31-dot ' + v30Tone(c.name) + '"></span>' + esc(ttSpaced(c.name)) + ' <span class="tag">트랙반</span></div>'
        + '<div class="m">' + c.blocks.map(function(x){ return dayName(x.day) + ' ' + periodLabel(x) + ' ' + timeRange(x); }).join(' / ')
        + (c.room ? ' · ' + esc(shortRoom(c.room)) : '') + (c.prof ? ' · ' + esc(c.prof) : '') + '</div></div>'
        + '<div class="arr">›</div></div>';
    });
    html += '</div></div>';
  }

  /* 편집 모드 */
  if (state.ttEdit){
    html += '<div class="v30-sep"></div>';
    html += '<div class="sect" style="padding-top:16px"><div class="sect-h"><h2>내 시간표 편집</h2><span class="sub">이 기기에 저장</span></div>'
      + '<div class="card">'
      + '<div class="row"><div><div style="font-size:13px;font-weight:600">수업 추가</div><div class="sub">과목명·요일·교시·강의실을 직접 넣습니다</div></div>'
      + '<button class="btn sm" type="button" id="addCourse">추가</button></div>'
      + (dropIds.length ? '<div class="row"><div><div style="font-size:13px;font-weight:600">드랍한 과목 ' + dropIds.length + '개</div><div class="sub">' + esc(dropIds.map(function(id){ return id.split('|')[0]; }).join(', ')) + '</div></div>'
        + '<button class="btn line sm" type="button" id="restoreAll">전체 복구</button></div>'
        + dropIds.map(function(id, i){
            return '<div class="row"><div><div style="font-size:13px;font-weight:600">' + esc(id.split('|')[0]) + '</div>'
              + '<div class="sub">' + esc(id.split('|')[1] || '교수 미표기') + ' · 드랍됨</div></div>'
              + '<button class="btn line sm" type="button" data-restore="' + esc(id) + '">복구</button></div>';
          }).join('') : '')
      + '<div class="row"><div><div style="font-size:13px;font-weight:600">기본 반 시간표로 초기화</div><div class="sub">드랍·추가한 내용을 모두 지웁니다</div></div>'
      + '<button class="btn danger sm" type="button" id="resetTT">초기화</button></div>'
      + '</div>'
      + '<div class="note">과목을 누르면 상세에서 [드랍]할 수 있습니다. 드랍·추가한 시간표는 홈의 다음 수업과 오늘의 브리핑에도 그대로 반영됩니다.</div></div>';
  }

  const el = $('#view-timetable');
  el.innerHTML = html;

  /* v40 — 과목 상세 시트는 시간표 간(data-course)에서 바로 연다(위 '수업 목록'을 없없다) */
  el.querySelector('#deptSel').addEventListener('change', function(ev){
    state.dept = ev.target.value;
    const list = deptClasses(state.dept);
    if (list.indexOf(state.cls) < 0) state.cls = list[0];
    store.set('yc_dept', state.dept); store.set('yc_cls', state.cls);
    syncChip(); renderAll();
  });
  el.querySelector('#clsSel').addEventListener('change', function(ev){
    state.cls = ev.target.value; store.set('yc_cls', state.cls); syncChip(); renderAll();
  });
  el.querySelector('#trkSel').addEventListener('change', function(ev){
    state.trackMerge = ev.target.value; store.set('yc_track_merge_v6', state.trackMerge);
    renderAll();
  });
  el.querySelector('#editToggle').addEventListener('click', function(){
    state.ttEdit = !state.ttEdit; renderTimetable();
  });
  const allCourses = courses.concat(tCourses);
  el.querySelectorAll('[data-course]').forEach(function(node){
    const open = function(){
      const c = allCourses.find(function(x){ return x.id === node.dataset.course; });
      if (c) openCourseSheet(c);
    };
    node.addEventListener('click', open);
    node.addEventListener('keydown', function(ev){ if (ev.key === 'Enter' || ev.key === ' '){ ev.preventDefault(); open(); } });
  });
  const tac = el.querySelector('#ttAddCourse'); if (tac) tac.addEventListener('click', openAddSheet);
  const tap = el.querySelector('#ttAddPers'); if (tap) tap.addEventListener('click', function(){ openPersSheet(''); });
  const ac = el.querySelector('#addCourse'); if (ac) ac.addEventListener('click', openAddSheet);
  const pnw = el.querySelector('#persNew'); if (pnw) pnw.addEventListener('click', function(){ openPersSheet(''); });
  el.querySelectorAll('[data-pedit]').forEach(function(b){ b.addEventListener('click', function(){ openPersSheet(b.dataset.pedit); }); });
  el.querySelectorAll('[data-pdel]').forEach(function(b){
    b.addEventListener('click', function(){
      const p = PERS.find(function(x){ return String(x.id) === String(b.dataset.pdel); });
      if (!p) return;
      if (!window.confirm('"' + p.title + '" 개인 일정을 삭제할까요?')) return;
      PERS = PERS.filter(function(x){ return String(x.id) !== String(p.id); });
      persSave(); renderAll();
    });
  });
  el.querySelectorAll('[data-pers]').forEach(function(node){
    const open = function(){ openPersSheet(node.dataset.pers); };
    node.addEventListener('click', open);
    node.addEventListener('keydown', function(ev){ if (ev.key === 'Enter' || ev.key === ' '){ ev.preventDefault(); open(); } });
  });
  const ra = el.querySelector('#restoreAll'); if (ra) ra.addEventListener('click', function(){ saveEdit({ drop:[], add:myEdit().add }); renderAll(); });
  el.querySelectorAll('[data-restore]').forEach(function(b){
    b.addEventListener('click', function(){ saveEdit({ drop:myEdit().drop.filter(function(x){ return x !== b.dataset.restore; }), add:myEdit().add }); renderAll(); });
  });
  const rs = el.querySelector('#resetTT'); if (rs) rs.addEventListener('click', function(){ delete EDIT[editKey()]; store.set('yc_tt_edit_v4', EDIT); renderAll(); });
}

function openTrackCourseSheet(c){
  const blocks = c.blocks.slice().sort(function(a, b){ return a.day - b.day || a.start - b.start; });
  const t = blocks[0] || {};
  const body = '<div style="font-size:17px;font-weight:800;color:var(--head);margin-bottom:6px">' + esc(ttSpaced(c.name)) + '</div>'
    + '<div class="sub" style="margin-bottom:12px">' + esc(t.trackName || '트랙반') + ' 수업</div>'
    + '<dl class="dl">'
    + '<dt>시간</dt><dd>' + blocks.map(function(b){ return dayName(b.day) + '요일 ' + periodLabel(b) + ' (' + timeRange(b) + ')'; }).join('<br>') + '</dd>'
    + '<dt>교수</dt><dd>' + (c.prof ? esc(c.prof) : '미표기') + '</dd>'
    + '<dt>강의실</dt><dd>' + esc(c.room ? roomText(c.room) : '강의실 미표기') + '</dd>'
    + '</dl>'
    + '<div style="display:flex;gap:7px;margin-top:16px">'
    + '<button class="btn block" type="button" id="goTrkBtn" style="flex:1">트랙반 안내 보기</button>'
    + '</div>'
    + '<div class="note" style="padding:10px 0 0">트랙반 수업은 개설강좌목록(SSU1900E) ‘공통학과’ 편성이라 내 시간표 드랍·추가 대상이 아닙니다.</div>';
  openSheet('트랙반 과목', body);
  $('#goTrkBtn').addEventListener('click', function(){
    closeSheet();
    state.trackId = t.trackId || state.trackId;
    state.trackSec = t.trackSec || '';
    go('track');
  });
}

function openCourseSheet(c){
  if (isTrackCourse(c.id)){ openTrackCourseSheet(c); return; }
  const blocks = c.blocks.slice().sort((a, b) => a.day - b.day || a.start - b.start);
  const r = roomOf(c.room);
  const dropped = myEdit().drop.indexOf(c.id) >= 0;
  let body = '<div style="font-size:17px;font-weight:800;color:var(--head);letter-spacing:-.01em;margin-bottom:10px">' + esc(ttSpaced(c.name)) + '</div>'
    + '<dl class="dl">'
    + '<dt>시간</dt><dd>' + blocks.map(function(b){ return dayName(b.day) + '요일 ' + periodLabel(b) + ' (' + timeRange(b) + ')'; }).join('<br>') + '</dd>'
    + '<dt>교수</dt><dd>' + (c.prof ? esc(c.prof) : '미표기') + '</dd>'
    + '<dt>강의실</dt><dd>' + esc(roomText(c.room)) + '</dd>'
    + '<dt>분반</dt><dd>' + esc(deptName(state.dept)) + ' ' + esc(state.cls) + '</dd>'
    + '</dl>';
  if (r){
    body += '<div class="note" style="padding:8px 0 0">' + esc(r.n) + ' · ' + esc(r.b) + ' ' + esc(r.f) + '</div>';
  }
  /* v35 — 과목별 교재(주교재·참고교재·메모). 강의계획서에서 불러오고 직접 고칠 수 있다(이 기기 저장). */
  BOOK_CTX = c;
  body += bookSectionHTML(c);
  body += '<div style="display:flex;gap:7px;margin-top:16px">'
    + '<button class="btn ghost block" type="button" id="goRoomBtn" style="flex:1">호실 안내 보기</button>'
    + (c.added
      ? '<button class="btn danger block" type="button" id="dropBtn" style="flex:1">추가한 수업 삭제</button>'
      : (dropped
        ? '<button class="btn block" type="button" id="dropBtn" style="flex:1">드랍 취소</button>'
        : '<button class="btn danger block" type="button" id="dropBtn" style="flex:1">이 수업 드랍</button>'))
    + '</div>';
  openSheet('과목 정보', body);
  bookBindSection(c);

  $('#goRoomBtn').addEventListener('click', function(){ closeSheet(); openRoomSheet(c.room); });
  $('#dropBtn').addEventListener('click', function(){
    const e = myEdit();
    if (c.added){
      const uid = c.id.replace('add:', '');
      const next = e.add.filter(function(a, i){ return String(a.uid || i) !== uid; });
      saveEdit({ drop:e.drop, add:next });
    } else if (dropped){
      saveEdit({ drop:e.drop.filter(x => x !== c.id), add:e.add });
    } else {
      saveEdit({ drop:e.drop.concat([c.id]), add:e.add });
    }
    closeSheet(); renderAll();
  });
}

function openAddSheet(){
  const dayOpts = DAYS.map(function(d, i){ return '<option value="' + (i + 1) + '">' + d + '요일</option>'; }).join('');
  let pOpts = '';
  for (let p = 1; p <= 11; p++){ pOpts += '<option value="' + p + '">' + p + '교시 ' + PERIODS[p - 1][1] + '</option>'; }
  let pOpts2 = '';
  for (let p = 1; p <= 11; p++){ pOpts2 += '<option value="' + p + '"' + (p === 2 ? ' selected' : '') + '>' + p + '교시 ' + PERIODS[p - 1][1] + '</option>'; }
  const body = '<div class="form">'
    + '<div><label>과목명</label><input id="fName" type="text" placeholder="예: 대학영어" autocomplete="off"></div>'
    + '<div><label>교수 (선택)</label><input id="fProf" type="text" placeholder="예: 김교수" autocomplete="off"></div>'
    + '<div><label>강의실 (선택)</label><input id="fRoom" type="text" placeholder="예: A201" autocomplete="off"></div>'
    + '<div><label>요일</label><select id="fDay">' + dayOpts + '</select></div>'
    + '<div class="two"><div><label>시작 교시</label><select id="fStart">' + pOpts + '</select></div>'
    + '<div><label>끝 교시</label><select id="fEnd">' + pOpts2 + '</select></div></div>'
    + '<div class="fmsg" id="fMsg"></div>'
    + '<button class="btn block" type="button" id="fSave">내 시간표에 추가</button>'
    + '</div>';
  openSheet('수업 추가', body);
  $('#fSave').addEventListener('click', function(){
    const name = $('#fName').value.trim();
    const prof = $('#fProf').value.trim();
    const room = $('#fRoom').value.trim().toUpperCase();
    const day = +$('#fDay').value;
    const start = +$('#fStart').value;
    const end = +$('#fEnd').value;
    const msg = $('#fMsg');
    if (!name){ msg.textContent = '과목명을 입력해 주세요.'; return; }
    if (end < start){ msg.textContent = '끝 교시가 시작 교시보다 빠릅니다.'; return; }
    const clash = myBlocks().find(b => b.day === day && !(end < b.start || start > b.end));
    if (clash){ msg.textContent = '같은 시간에 ' + clash.name + '(' + periodLabel(clash) + ') 수업이 있습니다.'; return; }
    const e = myEdit();
    const uid = String(Date.now());
    saveEdit({ drop:e.drop, add:e.add.concat([{ uid:uid, name:name, prof:prof, room:room, day:day, start:start, end:end }]) });
    closeSheet(); state.ttEdit = true; renderAll();
  });
}

/* 개인 일정 추가·수정 — 국가근로·동아리·알바·개인 (이 기기 저장) */
function openPersSheet(id){
  const cur = id ? PERS.find(function(p){ return String(p.id) === String(id); }) : null;
  const kindOpts = PERS_KINDS.map(function(k){
    return '<option value="' + k + '"' + (cur && cur.kind === k ? ' selected' : '') + '>' + k + '</option>';
  }).join('');
  const dayOpts = DAYS.map(function(d, i){
    return '<option value="' + (i + 1) + '"' + (cur && +cur.day === i + 1 ? ' selected' : '') + '>' + d + '요일</option>';
  }).join('');
  let sOpts = '', eOpts = '';
  for (let p = 1; p <= 11; p++){
    sOpts += '<option value="' + p + '"' + (cur && +cur.start === p ? ' selected' : '') + '>' + p + '교시 ' + PERIODS[p - 1][1].slice(0, 5) + '</option>';
    eOpts += '<option value="' + p + '"' + ((cur ? +cur.end === p : p === 2) ? ' selected' : '') + '>' + p + '교시 ' + PERIODS[p - 1][2].slice(0, 5) + '</option>';
  }
  const body = '<div class="form">'
    + '<div><label>구분</label><select id="peKind">' + kindOpts + '</select></div>'
    + '<div><label>일정명</label><input id="peTitle" type="text" placeholder="예: 국가근로, 동아리 정기회의" autocomplete="off" value="' + (cur ? esc(cur.title) : '') + '"></div>'
    + '<div><label>요일</label><select id="peDay">' + dayOpts + '</select></div>'
    + '<div class="two"><div><label>시작 교시</label><select id="peStart">' + sOpts + '</select></div>'
    + '<div><label>끝 교시</label><select id="peEnd">' + eOpts + '</select></div></div>'
    + '<div><label>장소 (선택)</label><input id="peRoom" type="text" placeholder="예: 진주시지원단" autocomplete="off" value="' + (cur && cur.room ? esc(cur.room) : '') + '"></div>'
    + '<div><label>메모 (선택)</label><input id="peMemo" type="text" placeholder="예: 9시 출근" autocomplete="off" value="' + (cur && cur.memo ? esc(cur.memo) : '') + '"></div>'
    + '<div class="fmsg" id="peMsg"></div>'
    + '<button class="btn block" type="button" id="peSave">' + (cur ? '수정 저장' : '시간표에 추가') + '</button>'
    + (cur ? '<button class="btn danger block" type="button" id="peDel2" style="margin-top:7px">이 일정 삭제</button>' : '')
    + '</div>'
    + '<div class="note" style="padding:12px 0 0">수업과 다른 색으로 시간표 칸에 뜨고, 홈 [오늘 일정]에도 함께 나옵니다. 이 기기에만 저장됩니다.</div>';
  openSheet(cur ? '개인 일정 수정' : '개인 일정 추가', body);

  const save = function(){
    const kind = $('#peKind').value;
    const title = $('#peTitle').value.trim();
    const day = +$('#peDay').value;
    const start = +$('#peStart').value;
    const end = +$('#peEnd').value;
    const room = $('#peRoom').value.trim();
    const memo = $('#peMemo').value.trim();
    const msg = $('#peMsg');
    if (!title){ msg.textContent = '일정명을 입력해 주세요.'; return; }
    if (end < start){ msg.textContent = '끝 교시가 시작 교시보다 빠릅니다.'; return; }
    const clash = myBlocks().find(function(b){ return b.day === day && !(end < b.start || start > b.end); });
    if (clash){ msg.textContent = '같은 시간에 ' + clash.name + '(' + periodLabel(clash) + ') 수업이 있습니다.'; return; }
    const clash2 = PERS.find(function(p){
      return p && String(p.id) !== String(cur && cur.id) && +p.day === day && !(end < +p.start || start > +p.end);
    });
    if (clash2){ msg.textContent = '같은 시간에 이미 ' + clash2.title + ' 개인 일정이 있습니다.'; return; }
    if (cur){
      cur.kind = kind; cur.title = title; cur.day = day; cur.start = start; cur.end = end;
      cur.room = room; cur.memo = memo;
    } else {
      PERS.push({ id:'p' + Date.now(), kind:kind, title:title, day:day, start:start, end:end, room:room, memo:memo });
    }
    persSave(); closeSheet(); renderAll();
  };
  $('#peSave').addEventListener('click', save);
  const del = $('#peDel2');
  if (del) del.addEventListener('click', function(){
    if (!window.confirm('"' + cur.title + '" 개인 일정을 삭제할까요?')) return;
    PERS = PERS.filter(function(x){ return String(x.id) !== String(cur.id); });
    persSave(); closeSheet(); renderAll();
  });
}
