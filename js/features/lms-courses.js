/* js/features/lms-courses.js — LMS 수강 과목 상세·자료실 파일 */

/* ============================================================
   v35 (2026-11-28) — 사용자 요청 4건
   ① 연락처·공지·호실 검색의 한글 자모 분리 수정(위 render* 함수에서 입력창 DOM 유지)
   ② LMS 수강 과목 → 과제 · 공지사항 · 자료실
   ③ 연암 출석 앱 자동 실행 보강(단축어 없음·PWA 에서도 안내)
   ④ 과목별 교재(강의계획서 주교재·참고교재 + 직접 추가·수정·삭제)
   ============================================================ */

/* ============================================================
   v36 (2026-11-28) — 사용자 요청 4건
   ① 과목별 교재 기본 내장(#29761) — LMS 강의계획서 9과목 교재를 앱에 담아
      로그인·불러오기 전에도 과목을 누르면 바로 보이게(기기 저장분이 있으면 그 값이 우선)
   ② LMS 자동 수집·캐시(#29804) — LMS 불러오기 직후 교재·강좌 상세를 뒤에서 받아
      기기에 저장하고, 과목을 누르면 캐시로 0초에 열고 10분이 지났거나 [새로고침]일 때만 갱신
   ③ 안내 글 정리(#29779) — 기숙사 생활안내 등 긴 나열을 글머리 목록으로, keep-all로 단어 중간 끊김 제거
   ④ 수강 과목 눌림 모션(#29815) — 목록 카드(.lms-c)가 통째로 눌리지 않고 누른 행만 반응
   ============================================================ */

/* ---------- ② LMS 수강 과목 상세 ---------- */
const LMS_COURSE = { key:'', data:null, busy:false, err:'', tab:'assign', at:'', cached:false, cacheAt:0, stale:false, fileErr:'', fileUrl:'' };

/* v36 — 한 번 받은 강좌 상세를 기기에 저장해 두고, 누르면 캐시로 바로 그리고 뒤에서 갱신한다.
   사용자 #29804 "자동으로 lms 에서 불러오면 좋겠음 불러오는 시간 너무 길다"
   저장은 기존 학사 캐시(yc.acad.cache.v1)에 'lmsc:<강좌번호>' 키로 들어간다(학번이 다르면 버린다). */
const LMSC_TTL = 10 * 60 * 1000;   /* 10분 */

function lmscKey(id){ return 'lmsc:' + Number(id); }

function lmscGet(id){ const h = acadCacheGet(lmscKey(id)); return (h && h.v) ? h : null; }

function lmscPut(id, data){ try { acadCachePut(lmscKey(id), data); } catch (e){} }

function lmscFresh(hit){ return !!(hit && hit.at && (Date.now() - Number(hit.at)) < LMSC_TTL); }

function lmscStamp(at){
  try { return new Date(Number(at) || Date.now()).toLocaleString('ko-KR', { month:'2-digit', day:'2-digit', hour:'2-digit', minute:'2-digit' }); } catch (e){ return ''; }
}

function lmsCourseById(id){
  const list = (ACAD.lms && ACAD.lms.courses) || [];
  for (let i = 0; i < list.length; i++){ if (String(list[i].id) === String(id)) return list[i]; }
  return null;
}

function lmsCourseSlots(c){
  return ((c && c.slots) || []).map(function(s){ return s.day + ' ' + s.start + '~' + s.end; }).join(' · ');
}

function lmsCourseCountsHTML(){
  const d = LMS_COURSE.data;
  if (!d || !d.counts) return '';
  const when = LMS_COURSE.at ? ' · ' + LMS_COURSE.at + (LMS_COURSE.cached ? ' 캐시' : ' 기준') : '';
  return '<div class="v7-note" style="padding-top:2px">과제 ' + (d.counts.assign || 0) + ' · 공지 ' + (d.counts.notice || 0)
    + ' · 자료 ' + (d.counts.file || 0) + when + (LMS_COURSE.busy ? ' · 새로 받는 중…' : '') + '</div>';
}

function lmsAssignRowHTML(a){
  const n = a.due ? daysUntil(dateOnly(a.due)) : null;
  const open = /^https?:/.test(a.url || '');
  return '<div class="lms-row"><div class="ct"><div class="t">' + esc(a.title || '과제') + '</div>'
    + '<div class="s">' + esc(a.week || '') + (a.dueText ? (a.week ? ' · ' : '') + esc(a.dueText) + ' 마감' : '')
    + (a.submitted === true ? ' · 제출 완료' : (a.submitted === false ? ' · 미제출' : '')) + '</div></div>'
    + (n != null ? ddayTag2(n, n < 0 ? '마감' : (n === 0 ? 'D-day' : 'D-' + n)) : '')
    + (open ? '<a class="pill" style="height:30px;padding:0 10px;font-size:11.5px" href="' + esc(a.url) + '" target="_blank" rel="noopener">열기</a>' : '')
    + '</div>';
}

function lmsNoticeRowHTML(n){
  const open = /^https?:/.test(n.url || '');
  return '<div class="lms-row"><div class="ct"><div class="t">' + esc(n.title || '공지') + '</div>'
    + '<div class="s">' + esc(n.board || '') + (n.date ? ' · ' + esc(n.date) : '') + (n.author ? ' · ' + esc(n.author) : '') + '</div></div>'
    + (open ? '<a class="pill" style="height:30px;padding:0 10px;font-size:11.5px" href="' + esc(n.url) + '" target="_blank" rel="noopener">열기</a>' : '')
    + '</div>';
}

function lmsFileRowHTML(f){
  const open = /^https?:/.test(f.url || '');
  let html = '<div class="lms-row"><div class="ct"><div class="t">' + esc(f.title || f.label || '자료') + '</div>'
    + '<div class="s">' + esc(f.label || '') + (f.week ? ' · ' + esc(f.week) : '')
    + (f.period ? ' · 시청 ' + esc(f.period) : '') + (f.duration ? ' · ' + esc(f.duration) : '')
    + (f.files && f.files.length ? ' · 파일 ' + f.files.length + '개' : '') + '</div></div>'
    + (lmsfDirect(f) ? lmsfBtnsHTML(f.url, false)
       : (open ? '<a class="pill" style="height:30px;padding:0 10px;font-size:11.5px" href="' + esc(f.url) + '" target="_blank" rel="noopener">' + (f.mod === 'folder' ? 'LMS' : '열기') + '</a>' : ''))
    + '</div>';
  if (f.files && f.files.length){
    html += '<div class="lmsf-subwrap">';
    f.files.forEach(function(x){
      const u = x.url || '';
      html += '<div class="lmsf-sub"><span class="n">' + esc(x.name || '파일') + '</span>'
        + (/^https:\/\/lms\.yc\.ac\.kr\//.test(u) ? lmsfBtnsHTML(u, true)
           : (u ? '<a class="pill" style="height:26px;padding:0 9px;font-size:11px" href="' + esc(u) + '" target="_blank" rel="noopener">열기</a>' : ''))
        + '</div>';
    });
    html += '</div>';
  }
  return html;
}

/* v37 — 자료실 파일을 Worker 로 받아 앱에서 바로 열거나 저장한다(#29970).
   LMS 로그인 화면이 대신 뜨던 [열기]를, 파일 바이트를 받아 PDF·이미지·글은 새 창에,
   PPTX·HWP·DOCX·ZIP 은 파일명을 붙여 내려받는 버튼으로 바꾼다. */
function lmsfDirect(f){
  return !!f && /^https:\/\/lms\.yc\.ac\.kr\//.test(f.url || '') && (f.mod === 'ubfile' || f.mod === 'resource');
}

function lmsfBtnsHTML(url, small){
  const h = small ? 26 : 30, fs = small ? 11 : 11.5;
  const a = ' class="pill" style="height:' + h + 'px;';
  return '<span class="lmsf-btns">'
    + '<button type="button"' + a + 'padding:0 9px;font-size:' + fs + 'px" data-lmsfile="' + esc(url) + '" data-lmsfile-mode="open">열기</button>'
    + '<button type="button"' + a + 'width:' + h + 'px;padding:0;font-size:' + (small ? 13 : 14) + 'px" data-lmsfile="' + esc(url) + '" data-lmsfile-mode="save" aria-label="파일 저장" title="파일 저장">↓</button>'
    + '</span>';
}

const LMSF = { cache:{}, viewExt:['pdf','png','jpg','jpeg','gif','webp','txt','md','hwp','hwpx'] };

function lmsfViewable(got){
  const t = String((got && got.type) || '').toLowerCase();
  const ext = (String((got && got.name) || '').match(/\.([a-z0-9]{1,6})$/i) || [])[1] || '';
  if (/^application\/pdf/.test(t) || /^image\//.test(t) || /^audio\//.test(t) || /^video\//.test(t)) return true;
  if (/^text\//.test(t) && !/\bcsv\b/.test(t)) return true;
  return ext === 'pdf' || ext === 'png' || ext === 'jpg' || ext === 'jpeg' || ext === 'gif' || ext === 'webp' || ext === 'txt' || ext === 'md';
}

function lmsfNameFromDisposition(disp){
  const s = String(disp || '');
  const star = s.match(/filename\*\s*=\s*([^;]+)/i);
  if (star){
    let v = star[1].trim().replace(/^["']|["']$/g, '');
    const m = v.match(/^[^']*'[^']*'(.*)$/);
    if (m) v = m[1];
    try { return decodeURIComponent(v); } catch (e){ return v; }
  }
  const plain = s.match(/filename\s*=\s*("([^"]*)"|([^;]+))/i);
  if (plain){
    let v = String(plain[2] != null ? plain[2] : (plain[3] || '')).trim();
    if (/%[0-9a-f]{2}/i.test(v)){ try { v = decodeURIComponent(v); } catch (e){} }
    return v;
  }
  return '';
}

function lmsfNameFromUrl(url){
  try { const last = String(url).split('?')[0].split('#')[0].split('/').pop() || ''; return decodeURIComponent(last); } catch (e){ return ''; }
}

function lmsfSave(blob, name, type){
  const objUrl = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = objUrl; a.download = name || 'lms-file'; a.rel = 'noopener';
  a.style.display = 'none';
  document.body.appendChild(a);
  a.click();
  try { a.remove(); } catch (e){}
  setTimeout(function(){ URL.revokeObjectURL(objUrl); }, 60000);
}

function lmsfOpen(blob, name){
  const objUrl = URL.createObjectURL(blob);
  let win = null;
  try { win = window.open(objUrl, '_blank'); } catch (e){ win = null; }
  if (!win){
    /* iOS PWA — window.open 이 막히면 빈 탭 링크를 눌러 준다(그래도 안 되면 저장). */
    const a = document.createElement('a');
    a.href = objUrl; a.target = '_blank'; a.rel = 'noopener'; a.style.display = 'none';
    document.body.appendChild(a); a.click();
    try { a.remove(); } catch (e){}
  }
  setTimeout(function(){ URL.revokeObjectURL(objUrl); }, 120000);
}

async function lmsfFetch(url, c){
  const res = await fetch(YC_API + '/api/yc/lms/file', {
    method:'POST', headers:{ 'Content-Type':'application/json' },
    body: JSON.stringify({ username: c.username, password: c.password, url: url })
  });
  if (!res.ok){
    let d = null;
    try { d = await res.json(); } catch (e){ d = null; }
    const msg = (d && d.message) || (res.status === 401 ? 'LMS 로그인이 풀렸습니다. 다시 시도해 주세요.' : '파일을 받지 못했어요(' + res.status + ').');
    const err = new Error(msg);
    err.code = (d && d.error) || '';
    throw err;
  }
  const blob = await res.blob();
  const name = lmsfNameFromDisposition(res.headers.get('Content-Disposition')) || lmsfNameFromUrl(url) || 'lms-file';
  return { blob: blob, name: name, type: blob.type || res.headers.get('Content-Type') || '' };
}

function lmsfRepaint(){
  try { lmsCoursePaint(lmsCourseById(LMS_COURSE.key) || { id: LMS_COURSE.key }); } catch (e){}
}

async function lmsFileHandle(url, mode, btn){
  if (!url) return;
  const c = acadEnsureCreds();
  if (!c){ LMS_COURSE.fileErr = '학사 연동(학번·비밀번호)을 먼저 해 주세요.'; lmsfRepaint(); return; }
  if (btn && btn.disabled) return;
  const label = btn ? btn.textContent : '';
  if (btn){
    btn.disabled = true;
    btn.textContent = mode === 'save' ? '…' : '받는 중…';
  }
  try {
    let got = LMSF.cache[url];
    if (!got){ got = await lmsfFetch(url, c); LMSF.cache[url] = got; }
    if (mode === 'save' || !lmsfViewable(got)) lmsfSave(got.blob, got.name, got.type);
    else lmsfOpen(got.blob, got.name);
    LMS_COURSE.fileErr = ''; LMS_COURSE.fileUrl = '';
    if (btn){
      btn.textContent = (mode === 'save' || !lmsfViewable(got)) ? '저장' : '열었어요';
      setTimeout(function(){ if (btn.isConnected){ btn.textContent = label; btn.disabled = false; } }, 1200);
    }
  } catch (e){
    LMS_COURSE.fileErr = (e && e.message) || '파일을 받지 못했어요.';
    LMS_COURSE.fileUrl = url;
    if (btn){ btn.textContent = label; btn.disabled = false; }
    lmsfRepaint();
  }
}

function lmsFileClick(ev){
  const btn = ev.target && ev.target.closest ? ev.target.closest('[data-lmsfile]') : null;
  if (!btn) return;
  ev.preventDefault(); ev.stopPropagation();
  lmsFileHandle(btn.getAttribute('data-lmsfile'), btn.getAttribute('data-lmsfile-mode') || 'open', btn);
}

function lmsfBind(box){
  if (!box || box.dataset.lmsfBound === '1') return;
  box.dataset.lmsfBound = '1';
  box.addEventListener('click', lmsFileClick);
}

function lmsCourseBodyHTML(){
  const d0 = LMS_COURSE.data;
  if (LMS_COURSE.busy && !d0) return '<div class="v7-card"><div class="v7-empty">LMS에서 이 강좌의 과제·공지·자료를 가져오는 중…</div></div>';
  if (LMS_COURSE.err && !d0){
    return '<div class="v7-card"><div class="v7-empty" style="color:var(--red-text)">' + esc(LMS_COURSE.err) + '</div>'
      + '<div class="btnrow" style="padding:0 14px 14px"><button class="pill dark" type="button" id="lmscRetry">다시 시도</button></div></div>';
  }
  const d = LMS_COURSE.data;
  if (!d){
    return '<div class="v7-card"><div class="v7-empty">아직 불러오지 않았어요.'
      + '<div style="margin-top:10px"><button class="pill dark" type="button" id="lmscRetry">LMS에서 불러오기</button></div></div></div>';
  }
  const warn = (LMS_COURSE.err || LMS_COURSE.stale)
    ? '<div class="v7-note" style="padding:0 0 8px">' + esc(LMS_COURSE.err || '최신 정보를 받지 못해 저장해 둔 내용을 보여 줘요.') + '</div>'
    : '';
  const tab = LMS_COURSE.tab;
  const fileMsg = (tab === 'file' && LMS_COURSE.fileErr)
    ? '<div class="v7-note lmsf-err" style="padding:0 0 8px">' + esc(LMS_COURSE.fileErr)
      + (LMS_COURSE.fileUrl ? ' <a href="' + esc(LMS_COURSE.fileUrl) + '" target="_blank" rel="noopener">LMS에서 열기</a>' : '') + '</div>'
    : '';
  const list = tab === 'assign' ? (d.assign || []) : (tab === 'notice' ? (d.notice || []) : (d.file || []));
  if (!list.length){
    const what = tab === 'assign' ? '과제' : (tab === 'notice' ? '공지사항' : '자료');
    return warn + fileMsg + '<div class="v7-card"><div class="v7-empty">이 강좌에는 아직 등록된 ' + what + '가 없습니다.</div></div>';
  }
  let html = warn + fileMsg + '<div class="v7-card" style="padding:0">';
  if (tab === 'assign'){
    const sorted = list.slice().sort(function(a, b){ return String(a.due || '9999').localeCompare(String(b.due || '9999')); });
    sorted.forEach(function(a){ html += lmsAssignRowHTML(a); });
  } else if (tab === 'notice'){
    list.forEach(function(n){ html += lmsNoticeRowHTML(n); });
  } else {
    list.forEach(function(f){ html += lmsFileRowHTML(f); });
  }
  return html + '</div>';
}

function lmsCourseSheetHTML(c){
  const name = (c && (c.shortName || c.name)) || '수강 과목';
  const slots = lmsCourseSlots(c);
  let html = '<div style="font-size:17px;font-weight:800;color:var(--v7ink);letter-spacing:-.01em">' + esc(ttSpaced(name)) + '</div>'
    + '<div class="sub" style="margin:4px 0 2px">' + esc((c && c.professor) || '교수 미표기') + (slots ? ' · ' + esc(slots) : '')
    + (c && c.kind ? ' · ' + esc(c.kind) : '') + '</div>';

  if (!ACAD.creds){
    return html + '<div class="v7-card" style="margin-top:12px"><div class="v7-empty">학사 연동을 하면 이 강좌의 <b>과제 · 공지사항 · 자료실</b>을 앱에서 바로 볼 수 있어요.'
      + '<div style="margin-top:10px"><button class="pill dark" type="button" data-go="academic">학사 연동하기</button></div></div></div>'
      + '<div class="v7-note">' + ACAD_PRIVACY + '</div>';
  }

  html += '<div style="display:flex;align-items:center;gap:8px;padding-top:2px"><div id="lmscCounts" style="flex:1;min-width:0">' + lmsCourseCountsHTML() + '</div>'
    + '<button class="pill" type="button" id="lmscRefresh" style="flex:none;height:26px;padding:0 9px;font-size:11px">새로고침</button></div>';
  html += '<div class="seg" id="lmscTabs" style="margin-top:10px">'
    + [['assign', '과제'], ['notice', '공지사항'], ['file', '자료실']].map(function(t){
        return '<button type="button" data-lmsc-tab="' + t[0] + '" style="flex:1;height:34px;font-size:12.5px;font-weight:700;border:0;border-radius:9px;background:' + (LMS_COURSE.tab === t[0] ? 'var(--card)' : 'transparent') + ';color:' + (LMS_COURSE.tab === t[0] ? 'var(--v7ink)' : 'var(--v7sub)') + '">' + t[1] + '</button>';
      }).join('')
    + '</div>';
  html += '<div id="lmscBody" style="padding-top:10px">' + lmsCourseBodyHTML() + '</div>';
  html += '<div class="v7-note" style="padding-top:10px">LMS(lms.yc.ac.kr)에서 그대로 가져옵니다. 과제 제출은 LMS에서 합니다. 자료실 파일은 앱에서 바로 열거나 저장할 수 있어요.</div>';
  return html;
}

function lmsCourseBindSheet(c){
  lmsfBind($('#lmscBody'));
  const tabs = $$('#lmscTabs [data-lmsc-tab]');
  tabs.forEach(function(b){
    b.addEventListener('click', function(){
      if (LMS_COURSE.tab === b.dataset.lmscTab) return;
      LMS_COURSE.tab = b.dataset.lmscTab;
      LMS_COURSE.fileErr = ''; LMS_COURSE.fileUrl = '';
      openLmsCourseSheet(c.id);
    });
  });
  const retry = $('#lmscRetry');
  if (retry) retry.addEventListener('click', function(){ lmsCourseLoad(c.id, true); });
  const rf = $('#lmscRefresh');
  if (rf) rf.addEventListener('click', function(){ LMS_COURSE.stale = !!LMS_COURSE.data; lmsCourseLoad(c.id, true); });
  $$('#sheetBody [data-go]').forEach(function(b){ b.addEventListener('click', function(){ closeSheet(); go(b.dataset.go); }); });
}

function lmsCoursePaint(c){
  const tabsBox = $('#lmscTabs');
  if (tabsBox){
    $$('#lmscTabs [data-lmsc-tab]').forEach(function(b){
      const on = LMS_COURSE.tab === b.dataset.lmscTab;
      b.style.background = on ? 'var(--card)' : 'transparent';
      b.style.color = on ? 'var(--v7ink)' : 'var(--v7sub)';
    });
  }
  const box = $('#lmscBody');
  if (box){ box.innerHTML = lmsCourseBodyHTML(); lmsfBind(box); }
  const retry = $('#lmscRetry');
  if (retry) retry.addEventListener('click', function(){ lmsCourseLoad(c.id, true); });
  const rf2 = $('#lmscRefresh');
  if (rf2) rf2.addEventListener('click', function(){ LMS_COURSE.stale = !!LMS_COURSE.data; lmsCourseLoad(c.id, true); });
  const counts = $('#lmscCounts');
  if (counts) counts.innerHTML = lmsCourseCountsHTML();
}

async function lmsCourseLoad(id, force){
  const c = acadEnsureCreds();
  if (!c) return;
  if (LMS_COURSE.busy) return;
  LMS_COURSE.busy = true; LMS_COURSE.err = '';
  const course = lmsCourseById(id) || { id: id, name: '' };
  lmsCoursePaint(course);
  try {
    const d = await ycPost('/api/yc/lms/course', { username: c.username, password: c.password, courseId: Number(id) });
    if (!d || !d.ok){
      if (d && d.error === 'login_expired') LMS_COURSE.err = 'LMS 로그인이 풀렸어요. 다시 시도해 주세요.';
      else if (d && d.message) LMS_COURSE.err = d.message;
      else LMS_COURSE.err = 'LMS에서 가져오지 못했어요.';
      if (!LMS_COURSE.data) LMS_COURSE.data = null;
    } else {
      LMS_COURSE.data = d;
      LMS_COURSE.cached = false; LMS_COURSE.stale = false;
      LMS_COURSE.at = new Date().toLocaleString('ko-KR', { month:'2-digit', day:'2-digit', hour:'2-digit', minute:'2-digit' });
      lmscPut(id, d);
      hbiTrack('hbi_lms_course', { id: Number(id) });
    }
  } catch (e){
    LMS_COURSE.err = '서버에 연결하지 못했어요. 잠시 뒤 다시 시도해 주세요.';
  }
  LMS_COURSE.busy = false;
  lmsCoursePaint(lmsCourseById(id) || { id: id });
}

/* v36 — 저장해 둔 강좌 상세를 메모리로 올린다(0초 open) */
function lmscLoad(id){
  const hit = lmscGet(id);
  if (!hit || !hit.v) return null;
  LMS_COURSE.data = hit.v;
  LMS_COURSE.cached = true;
  LMS_COURSE.cacheAt = Number(hit.at) || 0;
  LMS_COURSE.at = lmscStamp(hit.at);
  LMS_COURSE.stale = false;
  return hit;
}

/* v36 — 뒤에서 조용히 받아 둔다. 2과목씩 묶고 사이를 쉬어 LMS에 부담을 주지 않는다. */
const LMS_PREFETCH = { running:false, force:false, done:{} };

async function lmsPrefetchOne(id, c){
  if (!id || LMS_PREFETCH.done[id]) return false;
  try {
    const d = await ycPost('/api/yc/lms/course', { username: c.username, password: c.password, courseId: Number(id) });
    if (d && d.ok){ lmscPut(id, d); LMS_PREFETCH.done[id] = true; return true; }
  } catch (e){}
  return false;
}

async function lmsPrefetchCourses(ids, opts){
  const o = opts || {};
  const c = acadEnsureCreds();
  if (!c) return 0;
  const list = (ids || []).map(function(x){ return Number(x); }).filter(Boolean);
  if (!list.length) return 0;
  const todo = list.filter(function(id){
    if (LMS_PREFETCH.done[id]) return false;
    const hit = lmscGet(id);
    return o.all || !hit || !lmscFresh(hit);
  });
  if (!todo.length) return 0;
  if (LMS_PREFETCH.running){
    /* 이미 돌고 있으면 남은 것만 다음 차례에 맡긴다 */
    LMS_PREFETCH.queue = (LMS_PREFETCH.queue || []).concat(todo);
    return 0;
  }
  LMS_PREFETCH.running = true;
  let n = 0;
  try {
    for (let i = 0; i < todo.length; i += 2){
      const got = await Promise.all(todo.slice(i, i + 2).map(function(id){ return lmsPrefetchOne(id, c); }));
      n += got.filter(Boolean).length;
      if (i + 2 < todo.length) await new Promise(function(r){ setTimeout(r, 350); });
    }
  } catch (e){}
  LMS_PREFETCH.running = false;
  const q = LMS_PREFETCH.queue || [];
  LMS_PREFETCH.queue = [];
  if (q.length) setTimeout(function(){ lmsPrefetchCourses(q, o); }, 1200);
  return n;
}

function openLmsCourseSheet(id){
  const c = lmsCourseById(id) || { id: id };
  const key = String(id);
  if (LMS_COURSE.key !== key){ LMS_COURSE.key = key; LMS_COURSE.data = null; LMS_COURSE.err = ''; LMS_COURSE.tab = 'assign'; LMS_COURSE.at = ''; LMS_COURSE.cached = false; LMS_COURSE.stale = false; LMS_COURSE.fileErr = ''; LMS_COURSE.fileUrl = ''; }
  LMS_COURSE.busy = false;
  /* v36 — 기기에 받아 둔 내용이 있으면 먼저 바로 보여 준다 */
  const hit = lmscLoad(id);
  openSheet('수강 과목', lmsCourseSheetHTML(c));
  lmsCourseBindSheet(c);
  if (!ACAD.creds) return;
  if (!hit || !lmscFresh(hit)){
    /* 늦은 캐시·처음이면 뒤에서 새로 받는다. 화면은 이미 떠 있다. */
    if (hit) LMS_COURSE.stale = true;
    lmsCourseLoad(c.id, false);
  }
}
