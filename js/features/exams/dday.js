/* js/features/exams/dday.js — 내 시험 D-day(직접 입력·홈 카드) */

/* ---------- ③ 내 시험 D-day (학생이 직접 입력, 이 기기에만 저장) ---------- */
const EXAM_KEY = 'yc_exam_v17';

function v17ExamMap(){ const all = store.get(EXAM_KEY, {}); return (all && all[editKey()]) || {}; }

function v17ExamSave(map){ const all = store.get(EXAM_KEY, {}) || {}; all[editKey()] = map; store.set(EXAM_KEY, all); }

function v17ExamSubjects(){
  const names = [];
  myBlocks().forEach(function(b){ if (b.name && names.indexOf(b.name) < 0) names.push(b.name); });
  Object.keys(v17ExamMap()).forEach(function(n){ if (names.indexOf(n) < 0) names.push(n); });
  return names;
}

/* v47 — 내 반 공지 시험 시간표(공지 33057)를 먼저 놓고, 기기에 직접 넣은 날짜를 합친다.
   공지 일정은 학과·반을 고른 뒤에만 내 것으로 본다(예시 반의 시험을 내 시험처럼 보이지 않게). */
function v17ExamUpcoming(){
  const map = v17ExamMap();
  const out = [];
  const seen = {};
  v47Mine().forEach(function(m){
    if (m.userKey) seen[m.userKey] = 1;
    out.push({ name: m.display, date: m.date, per: m.per, perEnd: m.perEnd || 0, room: m.room || '', prof: m.prof || '', official: true });
  });
  Object.keys(map).forEach(function(n){
    if (seen[n]) return;
    const e = map[n] || {};
    if (!/^\d{4}-\d{2}-\d{2}$/.test(e.date || '')) return;
    out.push({ name: n, date: e.date, per: +e.per || 0, perEnd: +e.perEnd || 0, room: e.room || '', official: false });
  });
  return out
    .filter(function(e){ return /^\d{4}-\d{2}-\d{2}$/.test(e.date || '') && daysUntil(e.date) >= 0; })
    .sort(function(a, b){ return a.date.localeCompare(b.date) || (a.per || 0) - (b.per || 0); });
}

function v17ExamSeason(d){ const m = (d || new Date()).getMonth() + 1; return [4, 5, 6, 10, 11, 12].indexOf(m) >= 0; }

function v17ExamWhen(e){
  return fmtDate(e.date) + '(' + dayName(new Date(e.date + 'T00:00:00').getDay()) + ')'
    + (e.per ? ' · ' + v47PerText(e.per, e.perEnd || e.per) : '')
    + (e.room ? ' · ' + e.room : '');
}

/* v48 (2026-12-01) — 홈 시험 D-day 카드를 날짜별 묶음으로
   사용자: 3과목만 크게 보이고 '외 6과목은 편집에서'로 접혀 있어 시험 기간 전체가 한눈에 안 들어왔다.
   → 카드 위 한 줄은 '기말고사 12.16~12.22' 배지 + 공지 번호만 두고(긴 출처 문구는 '내 시험 D-day'
     시트와 앱 정보 › 데이터 출처가 그대로 갖는다), 아래는 날짜 묶음마다 '12.16 (수) + D-15' 머리 한 번,
     그 밑에 '1교시 09:00 · PLC기초' 한 줄씩 — 내 반 시험을 전부 카드 안에서 보여 준다. */
function v48ExamPeriodText(){
  const a = acadExamPeriod();
  if (a) return String(a.t || '').replace(/\s+/g, '') + ' ' + acadRangeText(a.d);
  const M = EXAM_2026_2.meta;
  return '기말고사 ' + fmtDate(M.start) + '~' + fmtDate(M.end);
}

/* 배지 글자 — 공지 일정이 있거나 내 날짜가 학교 시험 기간 안이면 학교 기간을, 아니면 '내 시험 일정' */
function v48ExamHeadText(){
  const up = v17ExamUpcoming();
  if (!up.length) return v48ExamPeriodText();          /* 빈 상태 안내 카드: 학교 시험 기간만 */
  if (up.some(function(e){ return e.official; })) return v48ExamPeriodText();
  const a = acadExamPeriod();
  if (a){
    const p = String(a.d).split('~'), s = p[0], e = p[1] || p[0];
    if (up.some(function(x){ return x.date >= s && x.date <= e; })) return v48ExamPeriodText();
  }
  return '내 시험 일정';
}

/* 교시·시작 시각 한 칸 — '1교시 09:00' / '1~2교시 09:00' (끝 시각은 title·시트에) */
function v48PerShort(per, perEnd){
  const p = +per || 0;
  if (!p) return '교시 미정';
  const e = (perEnd && +perEnd > p) ? Math.min(+perEnd, PERIODS.length) : p;
  const t = (PERIODS[p - 1] || [])[1] || '';
  return (p === e ? p + '교시' : p + '~' + e + '교시') + (t ? ' ' + t : '');
}

/* 날짜별 묶음 — v17ExamUpcoming() 이 이미 날짜·교시 순으로 정렬되어 있다 */
function v48ExamGroups(){
  const out = [], at = {};
  v17ExamUpcoming().forEach(function(e){
    if (at[e.date] == null){ at[e.date] = out.length; out.push({ date: e.date, items: [] }); }
    out[at[e.date]].items.push(e);
  });
  return out;
}

/* 카드 위 한 줄 — 배지 + 출처(공지 번호) */
function v48ExamTopHTML(src){
  return '<div class="v48-top"><span class="v48-b">' + esc(v48ExamHeadText()) + '</span>'
    + (src ? '<span class="v48-src">' + esc(src) + '</span>' : '') + '</div>';
}

function v48ExamRowHTML(e){
  return '<div class="v48-r" data-exam="1" role="button" tabindex="0" title="' + esc(v17ExamWhen(e)) + '">'
    + '<span class="v48-p">' + esc(v48PerShort(e.per, e.perEnd)) + '</span>'
    + '<span class="v48-n">' + esc(e.name) + (e.kind ? '<i class="v48-k">' + esc(e.kind) + '</i>' : '')
    + (e.room ? '<span class="v48-room">' + esc(e.room) + '</span>' : '') + '</span></div>';
}

function v17ExamHomeHTML(){
  const up = v17ExamUpcoming();
  if (up.length){
    const official = up.some(function(e){ return e.official; });
    const rooms = up.some(function(e){ return !!e.room; });
    const mine = up.some(function(e){ return !e.official; });
    const src = official ? '공지 ' + EXAM_2026_2.meta.no + (rooms ? '' : ' · 강의실 추후') : '';
    return '<div class="v7-sec" id="homeExamCard">'
      + '<div class="v7-h"><h2>시험 D-day <span>' + up.length + '과목</span></h2>'
      + '<button class="more" type="button" id="homeExamEdit">편집</button></div>'
      + '<div class="v7-card">' + v48ExamTopHTML(src)
      + v48ExamGroups().map(function(g){
          const n = daysUntil(g.date);
          return '<div class="v48-g">'
            + '<div class="v48-gh"><b>' + esc(fmtDate(g.date)) + ' <span>(' + esc(dayName(new Date(g.date + 'T00:00:00').getDay())) + ')</span></b>'
            + '<span class="v48-dd' + (n <= 3 ? ' hot' : '') + '">' + (n === 0 ? 'D-day' : 'D-' + n) + '</span></div>'
            + g.items.map(v48ExamRowHTML).join('')
            + '</div>';
        }).join('')
      + (mine ? '<div class="v48-note">내가 넣은 일정은 그 날짜로 표시했어요.</div>' : '')
      + '</div></div>';
  }
  if (!v17ExamSeason() || store.get('yc_exam_card_hide', false) || !v17ExamSubjects().length) return '';
  return '<div class="v7-sec" id="homeExamCard"><div class="v7-card">' + v48ExamTopHTML('')
    + '<div style="padding:11px 14px 13px;display:flex;align-items:flex-start;gap:8px">'
    + '<div style="flex:1;min-width:0"><div style="font-size:13.5px;font-weight:700">시험 날짜를 넣으면 D-day로 보여 드려요</div>'
    + '<div class="v7-note" style="padding-top:3px">교수님이 알려 준 시험 날짜를 과목별로 넣어 두세요. 이 기기에만 저장됩니다.</div>'
    + '<div class="row" style="padding-top:8px"><button class="pill dark" type="button" id="homeExamEdit">시험 일정 넣기</button></div></div>'
    + '<button type="button" id="homeExamClose" aria-label="시험 D-day 안내 닫기" style="background:none;border:0;padding:2px 4px;font-size:19px;line-height:1;color:var(--v7sub);cursor:pointer">×</button>'
    + '</div></div></div>';
}

function v17ExamBind(el){
  const ed = el.querySelector('#homeExamEdit');
  if (ed) ed.addEventListener('click', function(){ openExamSheet(); });
  el.querySelectorAll('[data-exam]').forEach(function(r){
    r.addEventListener('click', function(){ openExamSheet(); });
    r.addEventListener('keydown', function(ev){
      if (ev.key === 'Enter' || ev.key === ' '){ ev.preventDefault(); openExamSheet(); }
    });
  });
  const cl = el.querySelector('#homeExamClose');
  if (cl) cl.addEventListener('click', function(ev){
    ev.stopPropagation();
    store.set('yc_exam_card_hide', true);
    const sec = el.querySelector('#homeExamCard');
    if (sec && sec.parentNode) sec.parentNode.removeChild(sec);
  });
}

function openExamSheet(){
  const map = v17ExamMap();
  const subs = v17ExamSubjects();
  let html = '<div class="v7-note" style="padding:0 0 10px">' + esc(clsLabel()) + ' 시간표 과목입니다. 시험 날짜는 교수님 공지로 확인하고 넣어 주세요. 이 기기에만 저장되고 알림은 보내지 않아요.</div>'
    + '<div class="v7-card" style="padding:11px 14px;margin-bottom:10px">' + acadExamLine()
    + '<div class="v7-note" style="padding-top:3px">과목별 날짜·교시·강의실은 아래에 직접 넣어 주세요.</div></div>'
    + v47CardHTML()
    + v47PickHintHTML()
    /* v41-12 — 공지로 한 번에: 기말·중간고사 시간표 공지의 첨부를 읽어 채운다 */
    + '<div class="v7-card" style="padding:12px 14px;margin-bottom:10px" id="examNoticeCard">'
    + '<div style="font-size:13.5px;font-weight:700">학교 공지에서 가져오기</div>'
    + '<div class="v7-note" style="padding-top:3px">기말·중간고사 시간표 공지가 올라오면 첨부파일에서 날짜·교시·강의실을 읽어 미리보기로 보여 드려요. 직접 입력한 날짜는 그대로 둡니다.</div>'
    + '<div class="row" style="padding-top:8px"><button class="pill dark" type="button" id="examNoticeBtn">학교 공지에서 시험 시간표 찾기</button></div></div>'
    + '<div class="v7-card" style="padding:12px 14px;margin-bottom:10px" id="examFileCard">'
    + '<div style="font-size:13.5px;font-weight:700">시험 시간표 파일로 채우기</div>'
    + '<div class="v7-note" style="padding-top:3px">학과·반별 시험 시간표(엑셀 .xlsx·.csv 또는 PDF .pdf)를 넣으면 내 시간표 과목과 맞춰 날짜·교시·강의실을 채웁니다. 파일에 날짜가 없으면 왼쪽 날짜 칸을 씁니다. 파일은 이 기기 안에서만 읽어요.</div>'
    + '<div class="row" style="padding-top:8px;gap:8px;flex-wrap:wrap">'
    + '<input type="date" id="examDate" aria-label="시험 날짜" style="height:34px;border:1px solid var(--v7line2);border-radius:8px;padding:0 8px;font:inherit;font-size:13px">'
    + '<label class="pill" style="cursor:pointer;margin:0">파일 선택<input type="file" id="examFile" accept=".pdf,application/pdf,.xlsx,.xls,.csv,text/csv,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" style="display:none"></label>'
    + '</div><div class="v7-note" id="examFileMsg" style="padding-top:6px"></div>'
    + '<div id="examFilePrev" aria-live="polite"></div></div>';
  if (!subs.length){
    html += '<div class="v7-card"><div class="v7-empty">시간표에 과목이 없습니다. 시간표 탭에서 반을 먼저 골라 주세요.</div></div>';
  } else {
    html += '<div class="v7-card" style="padding:4px 15px" id="examForm">'
      + subs.map(function(n, i){
          const e = map[n] || {};
          return '<div class="exam-row" data-exam-name="' + esc(n) + '" style="display:flex;flex-wrap:wrap;gap:6px;align-items:center;padding:10px 0;border-bottom:1px solid var(--v7line)">'
            + '<div style="flex:1 1 100%;font-size:13.5px;font-weight:700">' + esc(n) + '</div>'
            + '<input type="date" aria-label="' + esc(n) + ' 시험 날짜" data-exam-date="' + i + '" value="' + esc(e.date || '') + '" style="flex:1;min-width:0;height:34px;border:1px solid var(--v7line2);border-radius:8px;padding:0 8px;font:inherit;font-size:13px">'
            + '<input type="text" aria-label="' + esc(n) + ' 강의실" placeholder="강의실" data-exam-room="' + i + '" value="' + esc(e.room || '') + '" style="width:86px;height:34px;border:1px solid var(--v7line2);border-radius:8px;padding:0 8px;font:inherit;font-size:13px">'
            + '<select aria-label="' + esc(n) + ' 시험 교시" data-exam-per="' + i + '" style="height:34px;border:1px solid var(--v7line2);border-radius:8px;padding:0 6px;font:inherit;font-size:13px">'
            + '<option value="0">교시 선택 안 함</option>'
            + PERIODS.map(function(p, k){ return '<option value="' + (k + 1) + '"' + (+e.per === k + 1 ? ' selected' : '') + '>' + esc(p[0]) + '</option>'; }).join('')
            + '</select>'
            + '<button type="button" class="pill" data-exam-clear="' + i + '">지우기</button>'
            + '</div>';
        }).join('')
      + '</div>'
      + '<div class="row" style="padding-top:12px"><button class="pill dark" type="button" id="examSave">저장</button> <span class="v7-note" id="examMsg" style="padding:0 0 0 6px"></span></div>';
  }
  openSheet('내 시험 D-day', html);
  v47BindCard($('#sheetBody'));
  const nb = $('#examNoticeBtn');
  if (nb) nb.addEventListener('click', function(){ v4112SearchOpen(); });
  const fx = $('#examFile');
  if (fx) fx.addEventListener('change', async function(){
    const f = fx.files && fx.files[0];
    if (!f) return;
    const msg = $('#examFileMsg'), prev = $('#examFilePrev');
    if (prev) prev.innerHTML = '';
    if (msg) msg.textContent = '파일을 읽는 중…';
    try {
      const res = await v34ExamFile(f, subs, (String(state.cls || '').match(/[A-Z]/) || [''])[0]);
      const rows = res.rows || [];
      if (!rows){
        msg.textContent = '과목·날짜 열을 찾지 못했어요. 학과·반별 표(날짜·교시·과목)나 목록형(과목·교시) 파일을 넣어 주세요.';
        return;
      }
      v34FillExam(res.picked || [], msg, prev);
    } catch (e){
      const code = String(e && e.message || e);
      msg.textContent = v34ErrMsg(code) || ('파일을 읽지 못했어요: ' + code);
    }
    fx.value = '';   /* 같은 파일을 다시 골라도 다시 읽는다 */
  });
  $$('#sheetBody [data-exam-clear]').forEach(function(b){
    b.addEventListener('click', function(){
      const i = b.dataset.examClear;
      const d = $('#sheetBody [data-exam-date="' + i + '"]'); if (d) d.value = '';
      const p = $('#sheetBody [data-exam-per="' + i + '"]'); if (p) p.value = '0';
    });
  });
  const save = $('#examSave');
  if (save) save.addEventListener('click', function(){
    const next = {};
    subs.forEach(function(n, i){
      const d = ($('#sheetBody [data-exam-date="' + i + '"]') || {}).value || '';
      const p = +(($('#sheetBody [data-exam-per="' + i + '"]') || {}).value || 0);
      const room = (($('#sheetBody [data-exam-room="' + i + '"]') || {}).value || '').trim();
      if (/^\d{4}-\d{2}-\d{2}$/.test(d)) next[n] = p ? { date: d, per: p } : { date: d };
      if (next[n] && room) next[n].room = room;
    });
    v17ExamSave(next);
    const cnt = Object.keys(next).length;
    const msg = $('#examMsg'); if (msg) msg.textContent = cnt ? cnt + '과목 저장했어요.' : '모두 지웠어요.';
    if (state.view === 'home') renderHome();
  });
}
