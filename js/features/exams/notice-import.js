/* js/features/exams/notice-import.js — 공지 시험 시간표 → 내 시험 D-day 가져오기 */

/* ==================================================================== */
/* v41-12 (2026-11-29) — 공지 시험 시간표 → 내 시험 D-day 자동 등록       */
/*   사용자 v41 요청 3순위 12번 "공지 시험일정 D-day 자동 등록"              */
/*   ① 공지 목록·상세에서 시험 시간표 공지(제목에 시험·고사 + 시간표)를 감지 */
/*   ② 상세에는 [내 시험 D-day에 가져오기], 목록 행에는 [가져오기] 버튼         */
/*   ③ [가져오기] → 공지 첨부(.pdf·.xlsx·.csv)를 Worker /api/notices/file 로   */
/*      받아 이 기기에서 읽고(pdf.js·xlsx 해석은 기존 v34 함수), 내 시간표      */
/*      과목과 맞춘 날짜·교시·강의실을 **미리보기**로 보여 준 뒤 고른 과목만    */
/*      등록한다. 직접 입력해 둔 날짜는 기본으로 그대로 둔다(덮어쓰기는 선택).   */
/*   ④ 내 시험 D-day 시트에서도 [학교 공지에서 시험 시간표 찾기]로 같은 길.     */
/*      공지가 아직 없으면 없는 일정을 지어내지 않고 그대로 안내한다.            */
/*   저장은 기존 키(yc_exam_v17)와 형식 그대로 -- 새 키를 만들지 않는다.         */
/* ==================================================================== */
const V4112 = { seq:0, no:'', title:'', date:'', detail:null, files:[], file:null, rows:[], overwrite:false, skipped:0, forceFile:false };

const V4112S = { seq:0, rows:[], state:'' };

/* 시험 시간표 공지인가 — 제목에 '시간표'와 시험(중간·기말·시험·고사)이 같이 있고, 수강신청 안내는 뺀다 */
function v4112ExamNotice(n){
  const t = String((n && n.title) || '').trim();
  if (!t) return false;
  if (!/시간표/.test(t)) return false;
  if (!/(중간|기말|시험|고사)/.test(t)) return false;
  if (/수강/.test(t)) return false;      /* '수강신청 및 시간표 확인방법 안내' 같은 공지 */
  return true;
}

/* 첨부파일 중 앱이 읽을 수 있는 형식 — pdf · 엑셀(xlsx·csv, 예전 xls는 시도) */
function v4112FileKind(f){
  const nm = String((f && (f.name || f.fileName)) || '').toLowerCase();
  const ty = String((f && f.type) || '').toLowerCase();
  if (/\.pdf$/.test(nm) || ty === 'pdf') return 'pdf';
  if (/\.xlsx$/.test(nm) || ty === 'xlsx') return 'sheet';
  if (/\.csv$/.test(nm) || ty === 'csv') return 'sheet';
  if (/\.xls$/.test(nm) || ty === 'xls') return 'xls';
  return '';
}

function v4112KindLabel(k){ return k === 'pdf' ? 'PDF' : (k === 'sheet' ? '엑셀' : (k === 'xls' ? '예전 엑셀' : '')); }

function v4112ErrMsg(code){
  const c = String(code || '');
  if (/file_big/.test(c)) return '첨부파일이 너무 커요(8MB까지 읽어요). 원문에서 직접 받아 [파일 선택]으로 올려 주세요.';
  if (/file_http_|file_empty/.test(c)) return '학교 서버에서 첨부파일을 받지 못했어요. 잠시 뒤 다시 시도하거나 원문에서 직접 받아 올려 주세요.';
  return v34ErrMsg(c) || ('파일을 읽지 못했어요: ' + c);
}

/* ---------- 가져오기 시트: 상태별 그리기 ---------- */
function v4112Paint(html){
  const box = $('#sheetBody');
  if (!box) return null;
  box.innerHTML = html;
  box.scrollTop = 0;
  return box;
}

function v4112Head(sub){
  return '<div class="v4112-note"><div class="v4112-h">' + esc(V4112.title || '시험 시간표 공지') + '</div>'
    + (V4112.date ? '<div class="v4112-s">공지 ' + esc(fmtDate(V4112.date)) + (V4112.no ? ' · 글번호 ' + esc(V4112.no) : '') + '</div>' : '')
    + (sub ? '<div class="v4112-p">' + sub + '</div>' : '') + '</div>';
}

function v4112PickHTML(extra){
  return '<div class="v7-card" style="padding:12px 14px;margin-top:10px">'
    + '<div style="font-size:13px;font-weight:800;color:var(--v7ink)">첨부파일 직접 불러오기</div>'
    + '<div class="v7-note" style="padding-top:3px">학교 사이트에서 시험 시간표 파일(.pdf·.xlsx·.csv)을 받아 두었다면 여기서 골라 주세요. 파일은 이 기기 안에서만 읽어요.</div>'
    + '<div class="row" style="padding-top:8px;gap:8px;flex-wrap:wrap">'
    + '<label class="pill" style="cursor:pointer;margin:0">파일 선택<input type="file" id="v4112File" accept=".pdf,application/pdf,.xlsx,.csv,text/csv,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" style="display:none"></label>'
    + (extra || '') + '</div>'
    + '<div class="v7-note" id="v4112FileMsg" style="padding-top:6px"></div></div>';
}

function v4112BindPick(){
  const fx = $('#v4112File');
  if (!fx) return;
  fx.addEventListener('change', function(){
    const f = fx.files && fx.files[0];
    if (!f) return;
    v4112ParseFile(f);
    fx.value = '';
  });
}

/* ---------- ① 공지 첨부 확인 ---------- */
async function v4112Load(){
  const seq = ++V4112.seq;
  V4112.detail = null; V4112.files = []; V4112.file = null; V4112.rows = []; V4112.overwrite = false; V4112.skipped = 0;
  /* v47 — 공지 33057 은 시간표 칸을 앱에 담아 두었다. 내 반 칸이 있으면 파일을 받지 않고 바로 보여 준다. */
  if (!V4112.forceFile && String(V4112.no) === EXAM_2026_2.meta.no && v47RowsFor(state.dept, state.cls).length){
    v4112PaintBuiltin();
    return;
  }
  v4112Paint(v4112Head('공지에 붙은 시험 시간표 파일을 확인하는 중…') + '<div class="nt-skel"><div class="l"></div><div class="l w90"></div><div class="b"></div></div>');
  if (!V4112.no){
    v4112Paint(v4112Head('공지 번호를 찾지 못했어요. 공지 목록에서 다시 열어 주세요.') + v4112PickHTML());
    v4112BindPick();
    return;
  }
  try {
    const res = await fetch(HONEY_API + '/api/notices/' + encodeURIComponent(V4112.no), { cache: 'no-store' });
    const j = await res.json();
    if (seq !== V4112.seq) return;
    V4112.detail = (j && j.ok && j.notice) || null;
  } catch (e){
    if (seq !== V4112.seq) return;
    V4112.detail = null;
  }
  if (seq !== V4112.seq) return;
  V4112.files = (((V4112.detail || {}).attachments) || []).filter(function(f){ return v4112FileKind(f); });
  if (!V4112.files.length){ v4112PaintNoFile(seq); return; }
  /* 읽을 수 있는 형식부터: PDF → 엑셀(.xlsx·.csv) → 예전 .xls */
  const order = { pdf:0, sheet:1, xls:2 };
  V4112.files = V4112.files.slice().sort(function(a, b){ return order[v4112FileKind(a)] - order[v4112FileKind(b)]; });
  v4112Try(0);
}

function v4112PaintNoFile(seq){
  const all = (((V4112.detail || {}).attachments) || []);
  const other = all.filter(function(f){ return !v4112FileKind(f); });
  v4112Paint(v4112Head('') + '<div class="v4112-note"><div class="v4112-h">' + (V4112.detail ? '읽을 수 있는 시험 시간표 파일이 없어요' : '공지 내용을 불러오지 못했어요') + '</div>'
    + '<div class="v4112-p">' + (V4112.detail
        ? (other.length ? '첨부 ' + other.length + '개(' + esc(other.map(function(f){ return String(f.type || 'file').toUpperCase(); }).join('·')) + ')는 앱이 읽는 형식(.pdf·.xlsx·.csv)이 아니에요. 원문에서 파일을 받아 아래에서 골라 주세요.' : '이 공지에는 첨부파일이 없어요. 시험 시간표는 학교 게시판 원문에서 확인해 주세요.')
        : '인터넷 연결이나 학교 서버 문제로 공지를 읽지 못했어요. 원문에서 첨부파일을 받아 아래에서 골라 주세요.') + '</div>'
    + '<div class="v4112-s">첨부파일을 읽어도 시험 일정은 이 기기에서만 저장됩니다.</div></div>'
    + v4112PickHTML('<a class="pill" href="' + esc(((V4112.detail || {}).url) || ('https://www.yc.ac.kr/www/yc-notice.do?mode=view&articleNo=' + V4112.no)) + '" target="_blank" rel="noopener">공지 원문 열기</a>'
      + '<button class="pill" type="button" id="v4112Retry">다시 시도</button>'));
  v4112BindPick();
  const rt = $('#v4112Retry');
  if (rt) rt.addEventListener('click', function(){ v4112Load(); });
}

/* ---------- ② 첨부파일 받아 읽기 ---------- */
async function v4112FetchFile(f){
  const url = String((f && f.url) || '');
  if (!url) throw new Error('file_empty');
  const res = await fetch(HONEY_API + '/api/notices/file?url=' + encodeURIComponent(url), { cache: 'no-store' });
  if (!res.ok) throw new Error('file_http_' + res.status);
  const blob = await res.blob();
  if (!blob.size) throw new Error('file_empty');
  if (blob.size > 8 * 1024 * 1024) throw new Error('file_big');
  const name = String(f.name || 'timetable');
  try { return new File([blob], name, { type: blob.type || '' }); } catch (e) {}
  blob.name = name;   /* File 생성자를 못 쓰는 브라우저 */
  return blob;
}

async function v4112Try(i){
  const f = V4112.files[i];
  if (!f){ v4112PaintNoFile(V4112.seq); return; }
  const seq = V4112.seq;
  v4112Paint(v4112Head('첨부파일 <b>' + esc(f.name || '') + '</b>을 읽는 중…') + '<div class="nt-skel"><div class="l w70"></div><div class="l"></div><div class="b"></div></div>');
  try {
    const file = await v4112FetchFile(f);
    if (seq !== V4112.seq) return;
    const res = await v34ExamFile(file, v17ExamSubjects(), (String(state.cls || '').match(/[A-Z]/) || [''])[0]);
    if (seq !== V4112.seq) return;
    const rows = v4112Rows(res.picked || []);
    if (!rows.length){ v4112PaintNoMatch(f, res, seq); return; }
    V4112.file = { name: f.name || '', index: i };
    V4112.rows = rows;
    v4112PaintPreview();
  } catch (e){
    if (seq !== V4112.seq) return;
    const code = String((e && e.message) || e);
    if (i + 1 < V4112.files.length){ v4112Try(i + 1); return; }
    v4112PaintReadFail(code);
  }
}

/* 직접 고른 파일도 같은 해석기로 */
async function v4112ParseFile(file){
  const seq = ++V4112.seq;
  const msg = $('#v4112FileMsg');
  if (msg) msg.textContent = '파일을 읽는 중…';
  try {
    const res = await v34ExamFile(file, v17ExamSubjects(), (String(state.cls || '').match(/[A-Z]/) || [''])[0]);
    if (seq !== V4112.seq) return;
    const rows = v4112Rows(res.picked || []);
    if (!rows.length){ v4112PaintNoMatch({ name: file.name, type: '' }, res, seq); return; }
    V4112.file = { name: file.name || '고른 파일', index: -1 };
    V4112.rows = rows;
    v4112PaintPreview();
  } catch (e){
    if (seq !== V4112.seq) return;
    if (msg) msg.textContent = v4112ErrMsg((e && e.message) || e);
  }
}

function v4112PaintNoMatch(f, res, seq){
  v4112Paint(v4112Head('') + '<div class="v4112-note"><div class="v4112-h">내 시간표 과목과 맞는 시험 일정을 찾지 못했어요</div>'
    + '<div class="v4112-p">' + esc(f && f.name || '첨부파일') + '에서 ' + (res && res.rows ? res.rows + '칸을 읽었지만 ' : '') + '내 시간표 과목 이름과 맞는 칸이 없었어요. 학과·반이 다른 시간표이거나, 과목명이 크게 줄어 보이는 파일일 수 있어요.</div>'
    + '<div class="v4112-s">아래에서 직접 입력하거나 다른 파일을 골라 주세요.</div></div>'
    + v4112PickHTML('<button class="pill" type="button" id="v4112Manual">내 시험 D-day에 직접 입력</button>'));
  v4112BindPick();
  const m = $('#v4112Manual');
  if (m) m.addEventListener('click', function(){ openExamSheet(); });
}

function v4112PaintReadFail(code){
  v4112Paint(v4112Head('') + '<div class="v4112-note"><div class="v4112-h">첨부파일을 읽지 못했어요</div>'
    + '<div class="v4112-p">' + esc(v4112ErrMsg(code)) + '</div></div>'
    + v4112PickHTML('<a class="pill" href="' + esc(((V4112.detail || {}).url) || ('https://www.yc.ac.kr/www/yc-notice.do?mode=view&articleNo=' + V4112.no)) + '" target="_blank" rel="noopener">공지 원문 열기</a>'
      + '<button class="pill" type="button" id="v4112Retry">다시 시도</button>'));
  v4112BindPick();
  const rt = $('#v4112Retry');
  if (rt) rt.addEventListener('click', function(){ v4112Load(); });
}

/* ---------- ③ 읽은 결과 ↔ 내 과목 ---------- */
function v4112Rows(picked){
  const subs = v17ExamSubjects();
  const map = v17ExamMap();
  const out = [];
  let skipped = 0;
  picked.forEach(function(p){
    if (!p || subs.indexOf(p.subject) < 0) return;
    if (out.some(function(r){ return r.subject === p.subject; })) return;
    const iso = p.date ? v34IsoDate(p.date) : '';
    const old = map[p.subject] || {};
    const hasOld = /^\d{4}-\d{2}-\d{2}$/.test(old.date || '');
    const future = !!iso && daysUntil(iso) >= 0;
    if (!future) skipped += 1;
    out.push({ subject: p.subject, date: iso, per: p.per || 0, perEnd: p.perEnd || p.per || 0, room: p.room || '',
               hit: p.hit || 3, oldDate: old.date || '', oldPer: old.per || 0, oldRoom: old.room || '',
               hasOld: hasOld, future: future, checked: !hasOld && future });
  });
  out.sort(function(a, b){ return (a.date || '9999').localeCompare(b.date || '9999') || a.per - b.per; });
  V4112.skipped = skipped;
  return out;
}

function v4112When(r){
  if (!r.date) return '날짜를 찾지 못함';
  return v17ExamWhen({ name: r.subject, date: r.date, per: r.per, room: r.room });
}

function v4112PaintPreview(){
  const noRoom = V4112.rows.length && V4112.rows.every(function(r){ return !r.room; });
  const withRoom = /강의실\s*제외/.test(V4112.title);
  const files = V4112.files.length > 1
    ? '<div class="v4112-seg" style="padding:0 0 10px">' + V4112.files.map(function(f, i){
        const on = V4112.file && V4112.file.index === i;
        return '<button type="button" data-v4112-try="' + i + '"' + (on ? ' class="on"' : '') + '>' + esc(v4112KindLabel(v4112FileKind(f)))
          + (on ? ' ✓' : '') + '</button>';
      }).join('') + '</div>'
    : '';
  const rowsHTML = V4112.rows.map(function(r, i){
    const badge = r.hit < 3 ? '<span class="k">이름 확인</span>' : (r.future ? '' : '<span class="k">' + (r.date ? '지난 날짜' : '날짜 없음') + '</span>');
    const oldLine = r.hasOld
      ? '<div class="w">직접 입력: <b>' + esc(v4112OldText(r)) + '</b> → ' + (r.checked ? '바꿈' : '그대로 둠') + '</div>'
      : '';
    return '<div class="v4112-row">'
      + '<input type="checkbox" data-v4112-row="' + i + '"' + (r.checked ? ' checked' : '') + (r.future ? '' : ' disabled')
      + ' aria-label="' + esc(r.subject) + ' 시험 일정 등록">'
      + '<div class="c"><div class="n">' + esc(r.subject) + '</div>'
      + '<div class="w">' + esc(v4112When(r)) + '</div>' + oldLine + '</div>'
      + badge + '</div>';
  }).join('');
  const onN = V4112.rows.filter(function(r){ return r.checked; }).length;
  v4112Paint(v4112Head('') + files
    + '<div class="v4112-src"><b>' + esc((V4112.file && V4112.file.name) || '첨부파일') + '</b> · 시험 일정 <b>'
    + V4112.rows.length + '과목</b> 확인 · 내 과목만 골랐어요'
    + (withRoom ? '<br>이 공지는 강의실이 빠진 시간표예요. 강의실은 최종 시간표 공지에서 채워집니다.' : '')
    + (noRoom ? '<br>파일에 강의실이 적혀 있지 않아 날짜·교시만 넣어요.' : '')
    + (V4112.skipped ? '<br>지난 날짜·날짜 없음 ' + V4112.skipped + '과목은 등록하지 않아요.' : '') + '</div>'
    + '<div class="v4112-seg"><button type="button" data-v4112-mode="empty" class="' + (V4112.overwrite ? '' : 'on') + '">빈 과목만 채우기</button>'
    + '<button type="button" data-v4112-mode="all" class="' + (V4112.overwrite ? 'on' : '') + '">직접 입력 값도 바꾸기</button></div>'
    + '<div class="v4112-list">' + rowsHTML + '</div>'
    + '<div class="row" style="padding-top:12px;gap:8px;flex-wrap:wrap"><button class="pill dark" type="button" id="v4112Save">선택한 ' + onN + '과목 등록</button>'
    + '<button class="pill" type="button" id="v4112Cancel">취소</button></div>'
    + '<div class="v7-note" id="v4112Msg" style="padding-top:8px">직접 입력해 둔 날짜는 기본으로 그대로 둡니다. 등록은 이 기기에만 저장되고 알림은 보내지 않아요.</div>'
    + v4112PickHTML());
  v4112BindPick();
  v4112BindPreview();
}

function v4112OldText(r){
  return (r.oldDate ? fmtDate(r.oldDate) : '날짜 없음') + (r.oldPer ? ' · ' + r.oldPer + '교시' : '') + (r.oldRoom ? ' · ' + r.oldRoom : '');
}

function v4112BindPreview(){
  $$('#sheetBody [data-v4112-try]').forEach(function(b){
    b.addEventListener('click', function(){ v4112Try(+b.dataset.v4112Try); });
  });
  $$('#sheetBody [data-v4112-row]').forEach(function(cb){
    cb.addEventListener('change', function(){
      const r = V4112.rows[+cb.dataset.v4112Row];
      if (r) r.checked = !!cb.checked;
      const save = $('#v4112Save');
      if (save) save.textContent = '선택한 ' + V4112.rows.filter(function(x){ return x.checked; }).length + '과목 등록';
      /* 직접 입력 값 줄의 '바꿈/그대로 둠'도 같이 고친다 */
      const row = cb.parentNode;
      const old = row && row.querySelector('.c .w:last-of-type');
      const rec = V4112.rows[+cb.dataset.v4112Row];
      if (old && rec && rec.hasOld && /직접 입력:/.test(old.textContent)){
        old.innerHTML = '직접 입력: <b>' + esc(v4112OldText(rec)) + '</b> → ' + (cb.checked ? '바꿈' : '그대로 둠');
      }
    });
  });
  $$('#sheetBody [data-v4112-mode]').forEach(function(b){
    b.addEventListener('click', function(){
      V4112.overwrite = b.dataset.v4112Mode === 'all';
      V4112.rows.forEach(function(r){ r.checked = r.future && (V4112.overwrite || !r.hasOld); });
      v4112PaintPreview();
    });
  });
  const save = $('#v4112Save');
  if (save) save.addEventListener('click', v4112Save);
  const cl = $('#v4112Cancel');
  if (cl) cl.addEventListener('click', function(){ openExamSheet(); });
}

/* ---------- ④ 등록(기존 키·형식 그대로) ---------- */
function v4112Save(){
  const rows = V4112.rows;
  const map = Object.assign({}, v17ExamMap());
  const added = [];
  rows.forEach(function(r){
    if (!r.checked || !/^\d{4}-\d{2}-\d{2}$/.test(r.date || '')) return;
    const rec = { date: r.date };
    if (r.per) rec.per = r.per;
    if (r.room) rec.room = r.room;
    map[r.subject] = rec;
    added.push(r);
  });
  if (!added.length){
    const msg = $('#v4112Msg');
    if (msg) msg.textContent = '등록할 과목을 하나 이상 골라 주세요.';
    return;
  }
  v17ExamSave(map);
  if (state.view === 'home') renderHome();
  const list = added.map(function(r){
    return '<div class="due-row" style="padding:5px 0"><div class="ct"><div class="t">' + esc(r.subject) + '</div>'
      + '<div class="s">' + esc(v4112When(r)) + '</div></div></div>';
  }).join('');
  const kept = rows.filter(function(r){ return !r.checked && r.hasOld; }).length;
  v4112Paint('<div class="v4112-ok"><div class="t">' + added.length + '과목을 내 시험 D-day에 넣었어요</div>'
    + '<div class="b">홈의 시험 D-day 카드와 더보기 › 내 시험 D-day에서 볼 수 있어요.'
    + (kept ? ' 직접 입력한 ' + kept + '과목은 그대로 뒀어요.' : '') + '</div></div>'
    + '<div class="v4112-list">' + list + '</div>'
    + '<div class="row" style="padding-top:12px;gap:8px;flex-wrap:wrap"><button class="pill dark" type="button" id="v4112Done">내 시험 D-day 보기</button>'
    + '<button class="pill" type="button" id="v4112Close">닫기</button></div>'
    + '<div class="v7-note" style="padding-top:8px">시험 일정은 이 기기에만 저장됩니다. 학교 공지가 바뀌면 다시 가져와 주세요.</div>');
  const done = $('#v4112Done');
  if (done) done.addEventListener('click', function(){ openExamSheet(); });
  const cls = $('#v4112Close');
  if (cls) cls.addEventListener('click', function(){
    closeSheet();
    if (typeof go === 'function' && state.view === 'notice') renderNotice();
  });
}

/* ---------- ⑤ 공지 상세·목록에서 열기 ---------- */
function v4112Open(n){
  V4112.no = String((n && (n.no || n.articleNo)) || '');
  V4112.title = String((n && n.title) || '');
  V4112.date = String((n && n.date) || '');
  V4112.forceFile = false;
  openSheet('시험 시간표 가져오기', '');
  v4112Load();
}

/* v47 — 공지 33057: 앱에 담아 둔 시간표로 바로 보여 준다(파일 내려받기·업로드 없이). */
function v4112PaintBuiltin(){
  const M = EXAM_2026_2.meta;
  v4112Paint('<div class="v4112-note"><div class="v4112-h">공지 ' + esc(M.no) + ' 시간표를 앱에 담아 두었어요</div>'
    + '<div class="v4112-p">첨부 .xls·.pdf 를 미리 읽어 두어서, 파일을 내려받지 않아도 내 반 시험 칸을 바로 보여 드려요. 아래 [내 시험 D-day에 넣기]를 누르면 홈 D-day 카드에 뜹니다.</div>'
    + '<div class="v4112-s">공지 ' + esc(M.org) + ' · ' + esc(fmtDate(M.date)) + ' · 시험 ' + esc(fmtDate(M.start)) + '~' + esc(fmtDate(M.end)) + '</div></div>'
    + v47CardHTML()
    + '<div class="row" style="padding-top:10px;gap:8px;flex-wrap:wrap">'
    + '<a class="pill" href="' + esc(M.url) + '" target="_blank" rel="noopener">공지 원문 열기</a>'
    + '<button class="pill" type="button" id="v4112LoadFile">첨부파일 직접 읽기</button></div>'
    + '<div class="v7-note" style="padding-top:8px">앱에 담아 둔 시간표와 첨부파일이 다르면 공지 원문이 기준입니다. 시험 일정은 이 기기에만 저장됩니다.</div>');
  v47BindCard($('#sheetBody'));
  const b = $('#v4112LoadFile');
  if (b) b.addEventListener('click', function(){ V4112.forceFile = true; v4112Load(); });
}

/* 공지 상세의 안내 카드(시험 시간표 공지일 때) */
function v4112DetailCard(n, d){
  const files = ((d && d.attachments) || []).filter(function(f){ return v4112FileKind(f); });
  const kinds = [];
  files.forEach(function(f){ const k = v4112KindLabel(v4112FileKind(f)); if (k && kinds.indexOf(k) < 0) kinds.push(k); });
  return '<div class="v4112-note" id="v4112Gate" data-v4112-no="' + esc((n && (n.no || n.articleNo)) || '') + '" data-v4112-title="' + esc((n && n.title) || '') + '" data-v4112-date="' + esc((n && n.date) || '') + '">'
    + '<div class="v4112-h">이 공지의 시험 시간표를 내 시험 D-day로</div>'
    + '<div class="v4112-p">' + (kinds.length
        ? '첨부된 ' + esc(kinds.join('·')) + ' 시간표를 내 시간표 과목과 맞춰 날짜·교시·강의실을 채워요. 저장 전에 미리보기로 확인합니다.'
        : '첨부파일을 읽어 내 시간표 과목과 맞는 날짜·교시·강의실을 채워요. 저장 전에 미리보기로 확인합니다.') + '</div>'
    + '<div class="row"><button class="pill dark" type="button" id="v4112Open">내 시험 D-day에 가져오기</button></div>'
    + '<div class="v4112-s">' + esc(kinds.length ? '시험 시간표 첨부' : '공지 첨부 확인') + ' · 저장 전에 미리보기 · 이 기기에만 저장</div></div>';
}

function v4112BindDetail(scope){
  const btn = scope && scope.querySelector ? scope.querySelector('#v4112Open') : $('#v4112Open');
  if (!btn) return;
  btn.addEventListener('click', function(){
    const gate = $('#v4112Gate');
    v4112Open({ no: gate ? gate.dataset.v4112No : '', title: gate ? gate.dataset.v4112Title : '', date: gate ? gate.dataset.v4112Date : '' });
  });
}

/* ---------- ⑥ 학교 공지에서 시험 시간표 찾기(내 시험 D-day 시트) ---------- */
async function v4112SearchOpen(){
  const seq = ++V4112S.seq;
  V4112S.rows = []; V4112S.state = 'loading';
  openSheet('학교 공지에서 시험 시간표 찾기', v4112SearchSkeleton());
  try {
    const res = await fetch(HONEY_API + '/api/notices?q=' + encodeURIComponent('시간표') + '&searchKey=article_title&limit=30', { cache: 'no-store' });
    const j = await res.json();
    if (seq !== V4112S.seq) return;
    if (!j || !j.ok || !Array.isArray(j.notices)) throw new Error('bad');
    V4112S.rows = j.notices.filter(v4112ExamNotice).sort(function(a, b){ return String(b.date || '').localeCompare(String(a.date || '')); });
    V4112S.state = 'ok';
  } catch (e){
    if (seq !== V4112S.seq) return;
    V4112S.state = 'error';
  }
  v4112SearchPaint();
}

function v4112SearchSkeleton(){
  return '<div class="v7-note" style="padding:0 0 10px">학교 게시판 제목에서 시험 시간표 공지를 찾는 중…</div>'
    + '<div class="nt-skel"><div class="l"></div><div class="l w90"></div><div class="b"></div></div>';
}

function v4112SearchPaint(){
  const box = $('#sheetBody');
  if (!box) return;
  let html = '';
  if (V4112S.state === 'loading'){ box.innerHTML = v4112SearchSkeleton(); return; }
  if (V4112S.state === 'error'){
    html = '<div class="v4112-note"><div class="v4112-h">공지를 불러오지 못했어요</div>'
      + '<div class="v4112-p">인터넷 연결이나 학교 게시판 응답을 확인하지 못했어요. 잠시 뒤 다시 시도하거나, 시험 시간표 파일을 직접 골라 주세요.</div></div>'
      + '<div class="row" style="padding-bottom:10px"><button class="pill" type="button" id="v4112SRetry">다시 시도</button></div>'
      + v4112PickHTML();
  } else if (!V4112S.rows.length){
    html = '<div class="v4112-note"><div class="v4112-h">등록된 시험 시간표 공지가 아직 없어요</div>'
      + '<div class="v4112-p">학교 게시판에서 시험 시간표 공지를 찾지 못했어요. 기말고사 시간표는 보통 시험 2~3주 전에 올라오고, 올라오면 공지 탭의 그 공지에서 <b>[내 시험 D-day에 가져오기]</b>를 누르면 바로 채워집니다.</div>'
      + '<div class="v4112-s">이미 파일을 받아 두었다면 아래에서 골라 주세요.</div></div>'
      + '<div class="row" style="padding-bottom:10px"><button class="pill" type="button" id="v4112SRetry">새로고침</button>'
      + '<button class="pill" type="button" id="v4112SNotice">공지 탭에서 보기</button></div>'
      + v4112PickHTML();
  } else {
    html = '<div class="v7-note" style="padding:0 0 10px">학교 게시판에서 찾은 시험 시간표 공지 <b>' + V4112S.rows.length + '건</b>입니다. 공지를 누르면 첨부파일을 읽어 미리보기로 보여 드려요.</div>'
      + '<div class="v4112-list">' + V4112S.rows.map(function(n, i){
          return '<button class="v4112-row" type="button" data-v4112-pick="' + i + '" style="width:100%;background:none;border:0;border-bottom:1px solid var(--v7line);font-family:inherit;text-align:left;cursor:pointer">'
            + '<div class="c"><div class="n">' + esc(n.title) + '</div>'
            + '<div class="w">' + esc(v4112SearchDate(n.date)) + ' · ' + esc(n.org || n.author || '학교') + (n.hasFile ? ' · 첨부' : '') + '</div></div>'
            + '<span class="k">가져오기</span></button>';
        }).join('') + '</div>'
      + '<div class="v7-note" style="padding-top:8px">기말고사 시간표는 보통 시험 2~3주 전에 올라옵니다. 강의실은 최종 시간표 공지에서 채워집니다.</div>'
      + v4112PickHTML();
  }
  box.innerHTML = html;
  box.scrollTop = 0;
  v4112BindPick();
  $$('#sheetBody [data-v4112-pick]').forEach(function(b){
    b.addEventListener('click', function(){
      const n = V4112S.rows[+b.dataset.v4112Pick];
      if (n) v4112Open(n);
    });
  });
  const rt = $('#v4112SRetry');
  if (rt) rt.addEventListener('click', function(){ v4112SearchOpen(); });
  const nt = $('#v4112SNotice');
  if (nt) nt.addEventListener('click', function(){ closeSheet(); go('notice'); });
}

function v4112SearchDate(s){
  const d = dateOnly(s);
  if (!d) return '';
  const p = d.split('-');
  return (Number(p[0]) === new Date().getFullYear()) ? fmtDate(s) : p[0] + '.' + (+p[1]) + '.' + (+p[2]);
}
