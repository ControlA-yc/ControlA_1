/* js/core/utils.js — 공통 도구($, esc, 날짜 계산, 공지 날짜 표기 등) */

/* ---------------- 유틸 ---------------- */
const $ = (s, r) => (r || document).querySelector(s);

const $$ = (s, r) => Array.from((r || document).querySelectorAll(s));

const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;' }[c]));

/* v36 — 긴 안내를 ' · '로 한 줄에 붙이지 않고 글머리 목록으로 내려 쓴다.
   items 는 문자열 배열(이스케이프해서 넣는다). 빈 배열이면 아무것도 그리지 않는다. */
function v36List(items, cls){
  const arr = (items || []).filter(function(t){ return t != null && String(t).trim() !== ''; });
  if (!arr.length) return '';
  return '<ul class="v36-ul' + (cls ? ' ' + cls : '') + '">'
    + arr.map(function(t){ return '<li>' + esc(t) + '</li>'; }).join('') + '</ul>';
}

const pad = (n) => String(n).padStart(2, '0');

const todayStr = () => { const d = new Date(); return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()); };

const dateOnly = (s) => String(s || '').slice(0, 10);

const toMin = (hhmm) => { const p = hhmm.split(':'); return (+p[0]) * 60 + (+p[1]); };

const dayName = (idx) => ['일','월','화','수','목','금','토'][idx];

const deptName = (id) => (DEPTS.find(d => d.id === id) || {}).name || '';

const clsLabel = () => deptName(state.dept).replace('공학과', '').replace('학과', '') + ' ' + state.cls;

/* v28 — 학과·반을 직접 고른 적이 있는지. 처음 연 브라우저(빈 localStorage)에서는
   state.dept|cls 가 초기 기본값(elec·1A)일 뿐이므로 '예시 시간표'로 표시한다. */
function v28ClassChosen(){
  try{
    if (localStorage.getItem('yc_dept') !== null || localStorage.getItem('yc_cls') !== null) return true;
  }catch(e){}
  return false;
}

function v28ClassSkipped(){
  try{ return !!store.get('yc_skip_class', false); }catch(e){ return false; }
}

/* 홈 카드에 '예시 시간표' 표시를 붙일지(건너뛰기를 눌렀으면 카드 배지는 빼고 머리에만 '예시') */
function v28ShowExampleBadge(){ return !v28ClassChosen() && !v28ClassSkipped(); }

function daysUntil(dateStr){
  const t = new Date(dateOnly(dateStr) + 'T00:00:00');
  const n = new Date(todayStr() + 'T00:00:00');
  return Math.round((t - n) / 86400000);
}

function ddayTag(dateStr){
  if (!dateStr) return '';
  const n = daysUntil(dateStr);
  if (n < 0) return '<span class="dd done">마감</span>';
  if (n === 0) return '<span class="dd urgent">D-day</span>';
  return '<span class="' + (n <= 3 ? 'dd urgent' : 'dd') + '">D-' + n + '</span>';
}

function fmtDate(s){
  const d = dateOnly(s); if (!d) return '-';
  const p = d.split('-');
  if (p[0] === '2027') return p[0].slice(2) + '.' + (+p[1]) + '.' + (+p[2]);
  return (+p[1]) + '.' + (+p[2]);
}

function ddayTag2(n, label){
  if (typeof n !== 'number') return '<span class="dd">' + esc(label) + '</span>';
  const cls = n <= 3 && n >= 0 ? 'dd urgent' : (n < 0 ? 'dd done' : 'dd');
  return '<span class="' + cls + '">' + esc(label) + '</span>';
}

/* v28 — 공지 날짜의 의미 구분.
   kind: 'apply' 신청 마감 · 'operation' 운영(교육) 종료 · 'unknown' 용도 불분명
   Worker 가 본문에서 뽑은 날짜에 deadlineKind 를 실어 보낸다. 값이 없으면 예전처럼 마감으로 본다. */
function noticeKind(n){
  const k = (n && (n.kind || n.deadlineKind)) || '';
  if (k === 'apply' || k === 'operation' || k === 'unknown') return k;
  return (n && n.end) ? 'apply' : '';
}

function noticeDdayText(n){
  if (typeof n.dday === 'number') return n.dday < 0 ? '마감' : (n.dday === 0 ? 'D-day' : 'D-' + n.dday);
  if (n.ddayLabel) return n.ddayLabel;
  if (n.end){ const k = daysUntil(n.end); return k < 0 ? '마감' : (k === 0 ? 'D-day' : 'D-' + k); }
  return '';
}

/* 목록·상세의 날짜 표기 — '신청 마감 12.1 · D-3' / '운영 종료 1.29' / '신청 마감 원문 확인' */
function noticeDeadlineHTML(n, opts){
  const o = opts || {};
  const kind = noticeKind(n);
  if (!kind) return '';
  if (kind === 'operation'){
    return '<span class="dd op"' + (o.title ? ' title="프로그램 운영(교육) 종료일입니다. 신청 마감일이 아닙니다."' : '') + '>운영 종료 ' + esc(fmtDate(n.end)) + '</span>';
  }
  if (kind === 'unknown'){
    const t = o.title ? ' title="날짜의 용도가 본문에서 분명하지 않습니다. 원문에서 확인하세요."' : '';
    if (o.url) return '<a class="dd unk" href="' + esc(o.url) + '" target="_blank" rel="noopener" aria-label="신청 마감은 원문에서 확인 — 학교 공지 원문 열기"' + t + '>신청 마감 원문 확인</a>';
    return '<span class="dd unk"' + t + '>신청 마감 원문 확인</span>';
  }
  const dd = noticeDdayText(n);
  const n2 = (typeof n.dday === 'number') ? n.dday : (n.end ? daysUntil(n.end) : null);
  const cls = 'dd' + (n2 != null && n2 < 0 ? ' done' : (n2 != null && n2 <= 3 ? ' urgent' : ''));
  return '<span class="' + cls + '">신청 마감 ' + esc(fmtDate(n.end)) + (dd ? ' · ' + esc(dd) : '') + '</span>';
}

/* 홈 공지 한 줄에 붙는 짧은 표기 — ' · 신청 마감 12.1' / ' · 운영 종료 1.29' */
function noticeDeadlineShort(n){
  const kind = noticeKind(n);
  if (!kind || !n.end) return '';
  if (kind === 'operation') return ' · 운영 종료 ' + fmtDate(n.end);
  if (kind === 'unknown') return ' · 신청 마감 원문 확인';
  return ' · 신청 마감 ' + fmtDate(n.end) + ' (' + noticeDdayText(n) + ')';
}

/* 신청 D-day 계산에 넣을 공지인지 — 운영 종료·용도 불분명은 뺀다 */
function noticeIsApply(n){ return noticeKind(n) === 'apply' && !!n.end; }
