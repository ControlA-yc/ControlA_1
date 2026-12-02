/* js/features/programs/render.js — 비교과 화면(목록·상태·상세 시트 열기) */

/* ---------------- 비교과 ---------------- */
function progStatus(p){
  const now = new Date();
  const end = new Date(p.applyEnd.length <= 10 ? p.applyEnd + 'T23:59:59' : p.applyEnd);
  const start = new Date(p.applyStart.length <= 10 ? p.applyStart + 'T00:00:00' : p.applyStart);
  if (now > end) return '신청 마감';
  if (now < start) return '모집 예정';
  return '모집 중';
}

function openProgramSheet(p){
  const body = '<div style="font-size:16px;font-weight:800;color:var(--head);line-height:1.4;margin-bottom:8px">' + esc(p.title) + '</div>'
    + '<div class="sub" style="margin-bottom:12px">' + esc(p.org) + ' · ' + esc(p.place) + '</div>'
    + '<dl class="dl">'
    + '<dt>신청기간</dt><dd>' + fmtDate(p.applyStart) + ' ~ ' + fmtDate(p.applyEnd) + '</dd>'
    + (p.eduText ? '<dt>교육기간</dt><dd>' + esc(p.eduText) + '</dd>' : (p.eduStart ? '<dt>교육기간</dt><dd>' + fmtDate(p.eduStart) + ' ~ ' + fmtDate(p.eduEnd) + '</dd>' : ''))
    + '<dt>시간</dt><dd>' + esc(p.time || '공고 참고') + '</dd>'
    + '<dt>마일리지</dt><dd>' + (p.mileage ? p.mileage + '점' : '없음') + '</dd>'
    + '<dt>정원</dt><dd>' + esc(p.quota) + '</dd>'
    + '</dl>'
    + (p.note ? '<div class="note" style="padding:10px 0 0">' + esc(p.note) + '</div>' : '')
    + '<div style="margin-top:14px"><a class="btn block" href="https://ness.yc.ac.kr/" target="_blank" rel="noopener">뉴칼라인재에서 신청</a></div>';
  openSheet('비교과', body);
}

/* ---------- 비교과 · LMS ---------- */
function renderProgram(){
  if (!ACAD.creds){ ACAD.ness = ACAD.ness || null; }
  let html = '<div class="v7" style="padding-top:16px"><div class="v7-hello">비교과 · LMS</div></div>';
  html += '<div class="v7" style="padding-top:10px"><div class="seg" id="pgSeg">'
    + '<button type="button" data-seg="ness" class="' + (V7S.seg === 'ness' ? 'on' : '') + '">비교과</button>'
    + '<button type="button" data-seg="lms" class="' + (V7S.seg === 'lms' ? 'on' : '') + '">LMS · 과제</button>'
    + '</div></div>';

  V7_NESS = null;
  html += V7S.seg === 'lms' ? v7LmsPanel() : v7NessPanel();

  const el = $('#view-program');
  el.innerHTML = html;
  el.querySelectorAll('[data-seg]').forEach(function(b){ b.addEventListener('click', function(){ V7S.seg = b.dataset.seg; renderProgram(); }); });
  el.querySelectorAll('[data-go]').forEach(function(b){ b.addEventListener('click', function(){ go(b.dataset.go); }); });
  el.querySelectorAll('[data-ness]').forEach(function(b){ b.addEventListener('click', function(){
    const v = b.dataset.ness;
    if (V7S.nessView === v) return;                     /* 같은 탭을 다시 눌렀을 때는 아무것도 하지 않는다 */
    V7S.nessView = v;
    /* v11: 이미 받아 둔 목록이면 뉴칼라를 다시 부르지 않고 바로 그린다(탭 전환이 즉시) */
    if (nessList(v) || ACAD.busy === 'ness'){ renderProgram(); return; }
    acadNess(v === 'my' ? 'my' : 'all');
  }); });
  const nl = el.querySelector('#nessLoad'); if (nl) nl.addEventListener('click', function(){ acadNess(V7S.nessView === 'my' ? 'my' : 'all'); });
  const ll = el.querySelector('#llmsLoad'); if (ll) ll.addEventListener('click', acadLms);
  const rf = el.querySelector('#nessRefresh'); if (rf) rf.addEventListener('click', function(){ acadNess(V7S.nessView === 'my' ? 'my' : 'all'); });
  el.querySelectorAll('[data-apply]').forEach(function(b){
    b.addEventListener('click', function(){
      const p = V7_NESS && V7_NESS[+b.dataset.apply];
      if (p) openNessApply(p);
    });
  });
  el.querySelectorAll('[data-detail]').forEach(function(b){
    b.addEventListener('click', function(){
      const p = V7_NESS && V7_NESS[+b.dataset.detail];
      if (p) v7ProgramSheet(p);
    });
  });
  const lf = el.querySelector('#llmsRefresh'); if (lf) lf.addEventListener('click', acadLms);
  el.querySelectorAll('[data-lms-course]').forEach(function(row){
    const open = function(){ openLmsCourseSheet(row.dataset.lmsCourse); };
    row.addEventListener('click', open);
    row.addEventListener('keydown', function(ev){ if (ev.key === 'Enter' || ev.key === ' '){ ev.preventDefault(); open(); } });
  });
  /* v18 — E-3 마일리지 카드 */
  el.querySelectorAll('#mileageLoad').forEach(function(b){
    b.addEventListener('click', function(){
      const sel = el.querySelector('#mileageTerm');
      const term = (sel && sel.value) ? sel.value : (ACAD.mileage ? (ACAD.mileage.term || '') : '');
      acadNessOverview(term);
    });
  });
  /* v29 — 특별학점(봉사·특강) 카드. v41-13 — 특별학점에서 누른 것을 알려 결과·오류를 이 카드에 보여 준다 */
  el.querySelectorAll('#specialLoad').forEach(function(b){
    b.addEventListener('click', function(){ acadNessOverview(ACAD.mileage ? (ACAD.mileage.term || '') : '', 'special'); });
  });
  const sd = el.querySelector('#specialDiag');
  if (sd) sd.addEventListener('click', function(){ copyText(v41SpecialDiagText(), sd); });
  const va = el.querySelector('#v42VolApply');
  if (va) va.addEventListener('click', v42VolClick);
  const msel = el.querySelector('#mileageTerm');
  if (msel) msel.addEventListener('change', function(){ acadNessOverview(msel.value); });
  /* v41-17 — 사회봉사 신청 버튼으로 목록을 불러온 경우, 목록이 오면 신청 확인 시트를 바로 연다. */
  if (V42_VOL_WAIT){
    const vp = v42VolProgram();
    if (vp){ V42_VOL_WAIT = false; openNessApply(vp); }
    else if (!ACAD.busy) V42_VOL_WAIT = false;
  }
}
