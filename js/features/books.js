/* js/features/books.js — 과목별 교재 */

/* ---------- ④ 과목별 교재 ---------- */
const BOOK_STORE = 'yc.books.v35';

let BOOKS = (function(){ try { return store.get(BOOK_STORE, {}) || {}; } catch (e){ return {}; } })();

let BOOK_CTX = null;

function booksSave(){ store.set(BOOK_STORE, BOOKS); }

function bookKey(name){ return String(name || '').replace(/\s+/g, ''); }

/* v36 — 실제 강의계획서 교재를 앱 기본 데이터로 넣어 둔다.
   사용자 #29761 "교재를 긁어와서 등록해서 계속 보면 좋겠어 지금은 가져와야 보는 구조임"
   2026-11-28 LMS(lms.yc.ac.kr) 강의계획서의 `교재 및 참고자료` 표를 2026-2학기 전 과목(9과목)에서
   그대로 읽어 옮겼다. 과목명은 앱 시간표 과목명과 같게 적었다.
   기기에 저장된 기록(yc.books.v35)이 있으면 그 값이 이 내장 값보다 우선한다. */
const BOOKS_READ_AT = '2026-11-28';

const BUILTIN_BOOKS = {
  '공업수학': { lmsId: 5946, professor: '박샛별', books: [
    { kind:'main', title:'공업 수학의 기초', author:'정길수', publisher:'북두', year:'2026' } ] },
  'PLC기초': { lmsId: 5983, professor: '강진구', books: [
    { kind:'main', title:'MELSEC Q PLC 기초', author:'사이버북스 PLC 연구회', publisher:'사이버 북스', year:'2025' } ] },
  '교류회로이론': { lmsId: 5999, professor: '이한욱', books: [
    { kind:'main', title:'회로이론제8판', author:'Thomas L. Floyd', publisher:'성진미디어', year:'' } ] },
  'C프로그래밍응용': { lmsId: 6008, professor: '구금서', books: [
    { kind:'main', title:'두근두근 C언어 with 쳇GPT 개정판', author:'천인국', publisher:'생능출판사', year:'2024' },
    { kind:'ref', title:'C Programming Language, 2/E', author:'Brian W. Kernighan, Ritchie', publisher:'Prentice-Hall', year:'2016' },
    { kind:'ref', title:'Warming-up C Programming, 2/E', author:'천정아', publisher:'연두에디션', year:'2023' } ] },
  'Python': { lmsId: 6022, professor: '윤종찬', pending: true, books: [
    { kind:'ref', title:'ChatGPT', author:'', publisher:'', year:'' } ],
    memo: '주교재는 강의계획서에 추후공지로 비어 있고, 참고교재 칸에 ChatGPT만 적혀 있습니다.' },
  '논리회로설계응용': { lmsId: 6050, professor: '사재원', books: [
    { kind:'main', title:'디지털논리회로', author:'임석구, 홍경호', publisher:'한빛아카데미', year:'2014' },
    { kind:'etc', title:'디지털논리회로실험', author:'임석구, 홍경호', publisher:'한빛아카데미', year:'2014' } ] },
  'AI개론': { lmsId: 6072, professor: '이쌍수', books: [
    { kind:'main', title:'처음 만나는 인공지능 개정3판', author:'김대수', publisher:'생능출판', year:'2023' } ],
    memo: '교재 구입처: 경상대 상록서점(055-762-9886) 외 (강의계획서 표기)' },
  '기초전자기학': { lmsId: 6120, professor: '임순식', books: [
    { kind:'main', title:'전기자기학', author:'강장규', publisher:'배울학', year:'2026' } ] },
  '시스템반도체기초': { lmsId: 6213, professor: '조영재', books: [
    { kind:'ref', title:'처음배우는반도체 기초부터 제대로 이해하기', author:'기쿠치 마사노리(유순재 번역)', publisher:'북스힐', year:'2022' } ],
    memo: '강의는 교수님이 따로 만든 PPT로 진행합니다(강의계획서 표기).' }
};

Object.keys(BUILTIN_BOOKS).forEach(function(k){
  const b = BUILTIN_BOOKS[k];
  b.src = 'syllabus';
  b.at = BOOKS_READ_AT;
  b.pending = !!b.pending;
  b.memo = b.memo || '';
  b.builtin = true;
  if (!Array.isArray(b.books)) b.books = [];
});

function builtinBook(name){
  const k = bookKey(name);
  if (BUILTIN_BOOKS[k]) return BUILTIN_BOOKS[k];
  const nk = bookNameKey(name);
  if (!nk) return null;
  const keys = Object.keys(BUILTIN_BOOKS);
  for (var i = 0; i < keys.length; i++){
    const bk = bookNameKey(keys[i]);
    if (bk && (bk === nk || bk.indexOf(nk) === 0 || nk.indexOf(bk) === 0)) return BUILTIN_BOOKS[keys[i]];
  }
  return null;
}

/* 기기에 사용자 기록이 있는가 — 책·메모·추후공지·불러온 시각 중 하나라도 있으면 그 과목은 사용자 값이 우선 */
function bookOwned(rec){
  return !!(rec && ((rec.books && rec.books.length) || rec.memo || rec.pending || rec.src));
}

function bookView(name){
  const own = BOOKS[bookKey(name)];
  if (bookOwned(own)) return { rec: own, builtin: false };
  const b = builtinBook(name);
  if (b) return { rec: b, builtin: true };
  return { rec: { books: [], memo: '', src: '', at: '', pending: false }, builtin: false };
}

function bookRec(name){
  const k = bookKey(name);
  /* v36 — 사용자 기록이 없으면 내장 교재를 복사해 시작한다(그 뒤 수정·삭제·메모는 이 사본에 남는다) */
  if (!bookOwned(BOOKS[k])){
    const b = builtinBook(name);
    BOOKS[k] = b
      ? { books: b.books.map(function(x){ return Object.assign({}, x); }), memo: b.memo || '', src: b.src || 'syllabus', at: b.at || '', pending: !!b.pending }
      : { books: [], memo: '', src: '', at: '', pending: false };
  }
  if (!Array.isArray(BOOKS[k].books)) BOOKS[k].books = [];
  return BOOKS[k];
}

function bookNameKey(s){
  return String(s || '').replace(/\[[^\]]*\]/g, '').replace(/\([^)]*\)/g, '')
    .replace(/[A-Z]\s*분반/g, '').replace(/\s+/g, '').toLowerCase();
}

function lmsCourseForName(name){
  const key = bookNameKey(name);
  if (!key) return null;
  const list = (ACAD.lms && ACAD.lms.courses) || [];
  let hit = list.filter(function(c){ return bookNameKey(c.shortName || c.name) === key; })[0];
  if (!hit){
    hit = list.filter(function(c){
      const k2 = bookNameKey(c.shortName || c.name);
      return k2 && (k2.indexOf(key) === 0 || key.indexOf(k2) === 0);
    })[0];
  }
  return hit || null;
}

function bookLine(b){
  const tail = [b.author, b.publisher, b.year].filter(Boolean).join(' · ');
  return '<b>' + esc(b.title || '제목 없음') + '</b>' + (tail ? ' <span class="sub">' + esc(tail) + '</span>' : '');
}

function bookSectionHTML(c){
  const view = bookView(c.name);
  const rec = view.rec;
  const main = rec.books.filter(function(b){ return b.kind !== 'ref' && b.kind !== 'etc'; });
  const ref = rec.books.filter(function(b){ return b.kind === 'ref' || b.kind === 'etc'; });
  let html = '<div class="note" style="padding:14px 0 0"><b>교재</b>'
    + (view.builtin ? ' <span class="tag open">앱 기본 내장</span>' : (rec.src === 'syllabus' ? ' <span class="tag open">강의계획서</span>' : ''))
    + (rec.at ? ' <span class="sub">' + esc(rec.at) + ' 기준</span>' : '') + '</div>';
  if (rec.pending) html += '<div class="note" style="padding:4px 0 0">강의계획서에 주교재가 <b>추후공지</b>로 비어 있어요. 직접 적어 두면 여기에 남습니다.</div>';
  if (!rec.books.length && !rec.pending){
    html += '<div class="note" style="padding:4px 0 0">아직 교재 정보가 없습니다. 강의계획서에서 불러오거나 직접 추가해 보세요.</div>';
  }
  main.concat(ref).forEach(function(b){
    const idx = rec.books.indexOf(b);
    html += '<div class="row" data-book="' + idx + '" style="align-items:flex-start;gap:8px;padding:7px 0">'
      + '<div style="min-width:0"><div class="sub" style="font-size:11px;font-weight:800;color:' + (b.kind === 'ref' || b.kind === 'etc' ? 'var(--v7sub)' : 'var(--v7amber)') + '">'
      + (b.kind === 'ref' ? '참고교재' : (b.kind === 'etc' ? '부교재' : '주교재')) + '</div><div style="font-size:12.5px;line-height:1.5;color:var(--v7ink)">' + bookLine(b) + '</div></div>'
      + '<button class="btn line sm" type="button" data-bedit="' + idx + '" style="flex:none">수정</button>'
      + '<button class="btn danger sm" type="button" data-bdel="' + idx + '" style="flex:none">삭제</button></div>';
  });
  if (rec.memo){
    html += '<div class="note" style="padding:6px 0 0;white-space:pre-wrap"><b>교재 메모</b><br>' + esc(rec.memo) + '</div>';
  }
  if (view.builtin){
    html += '<div class="note" style="padding:6px 0 0">LMS 강의계획서에서 읽어 앱에 담아 둔 값이라 로그인하지 않아도 보입니다. 고치거나 메모를 남기면 고른 값이 남아요.</div>';
  }
  html += '<div class="btnrow" style="padding-top:9px">'
    + '<button class="pill" type="button" id="bookAdd">+ 교재 추가</button>'
    + '<button class="pill" type="button" id="bookMemo">교재 메모</button>'
    + '<button class="pill dark" type="button" id="bookFetch">' + (rec.src === 'syllabus' ? '강의계획서 새로고침' : '강의계획서에서 불러오기') + '</button>'
    + '</div>';
  html += '<div class="note" id="bookMsg" style="padding:6px 0 0"></div>';
  return html;
}

function bookBindSection(c){
  const add = $('#bookAdd');
  if (add) add.addEventListener('click', function(){ openBookSheet(c, -1); });
  const memo = $('#bookMemo');
  if (memo) memo.addEventListener('click', function(){ openBookMemoSheet(c); });
  const fetchBtn = $('#bookFetch');
  if (fetchBtn) fetchBtn.addEventListener('click', function(){ bookFetchFromSyllabus(c); });
  $$('#sheetBody [data-bedit]').forEach(function(b){
    b.addEventListener('click', function(){ openBookSheet(c, +b.dataset.bedit); });
  });
  $$('#sheetBody [data-bdel]').forEach(function(b){
    b.addEventListener('click', function(){
      const rec = bookRec(c.name);
      const i = +b.dataset.bdel;
      const t = rec.books[i] ? rec.books[i].title : '';
      if (!window.confirm('"' + t + '" 교재를 지울까요?')) return;
      rec.books.splice(i, 1);
      rec.edited = true;                 /* v36 — 사용자가 지운 기록은 LMS 자동 수집이 덮어쓰지 않는다 */
      booksSave();
      openCourseSheet(c);
    });
  });
}

function openBookSheet(c, idx){
  const rec = bookRec(c.name);
  const cur = idx >= 0 ? rec.books[idx] : null;
  const body = '<div class="form">'
    + '<div><label>구분</label><select id="bkKind">'
    + '<option value="main"' + (!cur || cur.kind !== 'ref' ? ' selected' : '') + '>주교재</option>'
    + '<option value="ref"' + (cur && cur.kind === 'ref' ? ' selected' : '') + '>참고교재</option></select></div>'
    + '<div><label>교재명</label><input id="bkTitle" type="text" autocomplete="off" placeholder="예: 두근두근 C언어" value="' + esc(cur ? cur.title : '') + '"></div>'
    + '<div><label>저자 (선택)</label><input id="bkAuthor" type="text" autocomplete="off" placeholder="예: 천인국" value="' + esc(cur ? (cur.author || '') : '') + '"></div>'
    + '<div class="two"><div><label>출판사 (선택)</label><input id="bkPub" type="text" autocomplete="off" placeholder="예: 생능출판사" value="' + esc(cur ? (cur.publisher || '') : '') + '"></div>'
    + '<div><label>출판년도 (선택)</label><input id="bkYear" type="text" inputmode="numeric" autocomplete="off" placeholder="예: 2024" value="' + esc(cur ? (cur.year || '') : '') + '"></div></div>'
    + '<div class="fmsg" id="bkMsg"></div>'
    + '<button class="btn block" type="button" id="bkSave">' + (cur ? '교재 수정' : '교재 추가') + '</button>'
    + '</div>'
    + '<div class="note" style="padding:8px 0 0">교재는 이 기기에만 저장됩니다. 강의계획서에서 불러온 값도 고치면 고친 값이 남습니다.</div>';
  openSheet(cur ? '교재 수정' : '교재 추가', body);
  $('#bkSave').addEventListener('click', function(){
    const title = ($('#bkTitle').value || '').trim();
    const msg = $('#bkMsg');
    if (!title){ msg.textContent = '교재명을 입력해 주세요.'; return; }
    const item = {
      kind: $('#bkKind').value === 'ref' ? 'ref' : 'main',
      title: title,
      author: ($('#bkAuthor').value || '').trim(),
      publisher: ($('#bkPub').value || '').trim(),
      year: ($('#bkYear').value || '').trim(),
      manual: true
    };
    if (idx >= 0) rec.books[idx] = item; else rec.books.push(item);
    rec.pending = false;
    rec.edited = true;
    if (!rec.src) rec.src = 'manual';
    booksSave();
    openCourseSheet(c);
  });
}

function openBookMemoSheet(c){
  const rec = bookRec(c.name);
  const body = '<div class="form"><div><label>교재 메모</label>'
    + '<textarea id="bkMemo" rows="4" placeholder="예: 3주차부터 2장, 실습은 별도 자료" style="width:100%;font-family:inherit;font-size:13px;border:1px solid var(--v7line2);border-radius:9px;padding:10px 11px;background:var(--card);color:var(--v7ink)">' + esc(rec.memo || '') + '</textarea></div>'
    + '<button class="btn block" type="button" id="bkMemoSave">저장</button></div>';
  openSheet('교재 메모', body);
  $('#bkMemoSave').addEventListener('click', function(){
    rec.memo = ($('#bkMemo').value || '').trim();
    rec.edited = true;
    booksSave();
    openCourseSheet(c);
  });
}

async function lmsCoursesEnsure(){
  if (ACAD.lms && (ACAD.lms.courses || []).length) return true;
  const cr = acadEnsureCreds();
  if (!cr) return false;
  try {
    const d = await ycPost('/api/yc/lms/summary', { username: cr.username, password: cr.password, assignments: false });
    if (d && d.ok){
      ACAD.lms = d;
      ACAD.lmsAt = new Date().toLocaleString('ko-KR', { month:'2-digit', day:'2-digit', hour:'2-digit', minute:'2-digit' });
      acadSave();
      return true;
    }
  } catch (e){}
  return false;
}

/* v36 — LMS 불러오기 직후, 수강 과목 전 과목의 강의계획서 교재를 한 번에 모아 기기에 저장한다.
   (버튼을 따로 누르지 않아도 다음에 앱을 열면 교재가 들어 있게) 실패해도 LMS 요약·내장 교재는 그대로다. */
const BOOKS_AUTO = { busy:false, at:0, n:0 };

const BOOKS_AUTO_KEY = 'yc.books.auto';

function bookAutoDue(){
  try { return (Date.now() - Number(store.get(BOOKS_AUTO_KEY, 0) || 0)) > 6 * 60 * 60 * 1000; } catch (e){ return true; }
}

function bookAppCourseNames(){
  const out = {};
  const push = function(n){ if (n) out[bookNameKey(n)] = n; };
  Object.keys(TT_RAW).forEach(function(k){
    (TT_RAW[k] || []).forEach(function(line){ push(String(line).split('|')[1]); });
  });
  try {
    Object.keys(TRACK_TT).forEach(function(k){
      const t = TRACK_TT[k] || {};
      (t.blocks || []).forEach(function(line){ push(String(line).split('|')[2]); });
      (t.notime || []).forEach(function(line){ push(String(line).split('|')[0]); });
    });
  } catch (e){}
  return out;
}

/* LMS 강좌명('C프로그래밍응용 E분반') → 앱 시간표 과목명('C프로그래밍응용') */
function bookAppName(lc){
  const list = bookAppCourseNames();
  const cands = [lc && lc.shortName, lc && lc.name, lc && lc.courseName];
  for (var i = 0; i < cands.length; i++){
    const nk = bookNameKey(cands[i]);
    if (!nk) continue;
    if (list[nk]) return list[nk];
    const bk = Object.keys(BUILTIN_BOOKS).filter(function(k){ return bookNameKey(k) === nk; })[0];
    if (bk) return bk;
  }
  return (lc && (lc.shortName || lc.name)) || '';
}

async function booksAutoCollect(courses, creds){
  const list = (courses || []).filter(function(c){ return c && Number(c.id); }).slice(0, 10);
  const cr = creds || acadEnsureCreds();
  if (!list.length || !cr || BOOKS_AUTO.busy) return { ok:false, saved:0 };
  BOOKS_AUTO.busy = true;
  try {
    const d = await ycPost('/api/yc/lms/syllabus', { username: cr.username, password: cr.password, courseIds: list.map(function(c){ return Number(c.id); }) });
    if (!d || !d.ok) return { ok:false, saved:0 };
    let saved = 0;
    (d.courses || []).forEach(function(one){
      if (!one || one.ok === false) return;
      const lc = list.filter(function(c){ return String(c.id) === String(one.courseId); })[0] || {};
      const name = bookAppName(lc) || one.courseName || '';
      if (!name) return;
      const k = bookKey(name);
      const own = BOOKS[k];
      if (own && (own.edited || own.src === 'manual')) return;   /* 사용자가 고친 기록은 그대로 둔다 */
      BOOKS[k] = {
        books: (one.books || []).filter(function(b){ return !b.pending && b.title; }).map(function(b){
          return {
            kind: b.kind === 'ref' ? 'ref' : (b.kind === 'etc' ? 'etc' : 'main'),
            title: b.title, author: b.author || '', publisher: b.publisher || '', year: b.year || ''
          };
        }),
        memo: (own && own.memo) || '',
        src: 'syllabus',
        at: new Date().toLocaleString('ko-KR', { month:'2-digit', day:'2-digit', hour:'2-digit', minute:'2-digit' }),
        pending: !!one.pending
      };
      saved++;
    });
    if (saved) booksSave();
    BOOKS_AUTO.at = Date.now();
    BOOKS_AUTO.n = saved;
    try { store.set(BOOKS_AUTO_KEY, Date.now()); } catch (e){}
    return { ok:true, saved: saved };
  } catch (e){
    return { ok:false, saved:0 };
  } finally {
    BOOKS_AUTO.busy = false;
  }
}

async function bookFetchFromSyllabus(c){
  const msg = $('#bookMsg');
  const setMsg = function(t, bad){ if (msg){ msg.textContent = t; msg.style.color = bad ? 'var(--red-text)' : 'var(--green-text)'; } };
  const cr = acadEnsureCreds();
  if (!cr){ setMsg('학사 연동을 하면 강의계획서 교재를 바로 가져올 수 있어요.', true); return; }
  setMsg('강의계획서를 확인하는 중…');
  const ok = await lmsCoursesEnsure();
  const lc = ok ? lmsCourseForName(c.name) : null;
  if (!lc){
    setMsg('LMS 수강 과목에서 이 과목을 찾지 못했어요. LMS를 한 번 불러온 뒤 다시 시도해 주세요.', true);
    return;
  }
  try {
    const d = await ycPost('/api/yc/lms/syllabus', { username: cr.username, password: cr.password, courseIds: [Number(lc.id)] });
    if (!d || !d.ok){
      setMsg((d && d.message) || '강의계획서를 가져오지 못했어요.', true);
      return;
    }
    const one = (d.courses || [])[0] || {};
    const rec = bookRec(c.name);
    if (!one.ok){
      setMsg(one.message || '강의계획서에 교재 항목이 없습니다.', true);
      return;
    }
    rec.books = (one.books || []).filter(function(b){ return !b.pending && b.title; }).map(function(b){
      return { kind: b.kind === 'ref' ? 'ref' : 'main', title: b.title, author: b.author || '', publisher: b.publisher || '', year: b.year || '' };
    });
    rec.pending = !!one.pending;
    rec.src = 'syllabus';
    rec.at = new Date().toLocaleString('ko-KR', { month:'2-digit', day:'2-digit', hour:'2-digit', minute:'2-digit' });
    rec.edited = false;              /* 사용자가 직접 새로고침한 값이므로 이후 자동 수집도 갱신할 수 있다 */
    booksSave();
    openCourseSheet(c);
    const m2 = $('#bookMsg');
    if (m2){
      m2.textContent = one.pending ? '강의계획서에 교재가 추후공지로 비어 있어요. 직접 추가해 보세요.' : '강의계획서에서 교재 ' + rec.books.length + '권을 가져왔습니다.';
      m2.style.color = one.pending ? 'var(--v7amber)' : 'var(--green-text)';
    }
  } catch (e){
    setMsg('서버에 연결하지 못했어요. 잠시 뒤 다시 시도해 주세요.', true);
  }
}

function bookSummaryText(name){
  const rec = bookView(name).rec;
  if (!rec || !rec.books || !rec.books.length) return (rec && rec.pending) ? '추후공지' : '';
  const b = rec.books[0];
  return (b.kind === 'ref' ? '참고 ' : (b.kind === 'etc' ? '부교재 ' : '')) + (b.title || '');
}
