/* js/features/programs/special-credit.js — 특별학점(사회봉사·진로특강) 카드와 바로 신청 */

/* v29 — 특별학점 카드: 사회봉사 24시간 · 진로탐색특강 7회 = 각 1학점(뉴칼라 역량포트폴리오) */
function v7SpecialBar(label, have, target, unit){
  const pct = target > 0 ? Math.max(0, Math.min(100, Math.round((have / target) * 100))) : 0;
  const done = have >= target;
  return '<div style="padding-top:10px">'
    + '<div style="display:flex;justify-content:space-between;align-items:baseline;gap:8px">'
    + '<div style="font-size:12.5px;font-weight:800;color:var(--v7ink)">' + esc(label) + '</div>'
    + '<div style="font-size:12.5px;font-weight:800;color:' + (done ? 'var(--green-text)' : 'var(--v7ink)') + '">'
    + esc(String(have)) + ' / ' + esc(String(target)) + esc(unit) + '</div></div>'
    + '<div style="height:6px;border-radius:999px;background:var(--v7line);margin-top:6px;overflow:hidden">'
    + '<div style="height:6px;border-radius:999px;width:' + pct + '%;background:' + (done ? 'var(--green-text)' : 'var(--v7amber)') + '"></div></div>'
    + '<div style="padding-top:5px">'
    + (done
        ? '<span style="display:inline-block;font-size:10.5px;font-weight:800;color:var(--green-text);border:1px solid currentColor;border-radius:4px;padding:1px 6px">1학점 인정 가능</span>'
        : '<span class="sub">' + esc(String(target)) + esc(unit) + ' 이상 1학점 인정 · 앞으로 ' + esc(String(Math.max(0, Math.round((target - have) * 10) / 10))) + esc(unit) + '</span>')
    + '</div></div>';
}

/* v41-13 — 봉사 값: 시간을 알면 진행 바, 횟수만 알면 횟수와 안내.
   뉴칼라 표에 '봉사횟수'만 있으면 24회를 24시간으로 바꿔 1학점 인정 배지를 달면 안 된다. */
function v7SpecialVolBlock(v){
  const target = Number(v.target) || 24;
  if (v.basis === 'count'){
    return '<div style="padding-top:10px">'
      + '<div style="display:flex;justify-content:space-between;align-items:baseline;gap:8px">'
      + '<div style="font-size:12.5px;font-weight:800;color:var(--v7ink)">사회봉사</div>'
      + '<div style="font-size:12.5px;font-weight:800;color:var(--v7ink)">' + esc(String(Number(v.visits) || 0)) + '회</div></div>'
      + '<div class="v7-note" style="padding-top:4px">뉴칼라 봉사내역에 시간 대신 <b>횟수</b>로 적혀 있어 24시간 기준(1학점)을 계산할 수 없어요. 뉴칼라에서 시간을 확인해 주세요.</div>'
      + '</div>';
  }
  if (v.basis === 'none' && !v.creditKnown){
    return '<div style="padding-top:10px">'
      + '<div style="display:flex;justify-content:space-between;align-items:baseline;gap:8px">'
      + '<div style="font-size:12.5px;font-weight:800;color:var(--v7ink)">사회봉사</div>'
      + '<div style="font-size:12.5px;font-weight:800;color:var(--v7ink)">시간 확인 필요</div></div>'
      + '<div class="v7-note" style="padding-top:4px">봉사 내역은 ' + esc(String(((v.items || []).length))) + '건인데 시간 칸을 찾지 못했어요. 뉴칼라에서 직접 확인해 주세요.</div>'
      + '</div>';
  }
  return v7SpecialBar('사회봉사', Number(v.hours) || 0, target, '시간');
}

function v7SpecialNoteHtml(text, ok){
  return '<div class="v7-note" style="color:' + (ok ? 'var(--green-text)' : 'var(--red-text)') + '">' + esc(text) + '</div>';
}

/* v41-13 — 값이 어긋날 때 사용자가 복사해 보낼 진단(이름·학번은 넣지 않는다). */
function v41SpecialDiagText(){
  const e = ACAD.specialErr || {};
  return [
    '허니봇 ' + APP_VER + ' · 특별학점 진단',
    '시각: ' + new Date().toLocaleString('ko-KR', { timeZone: 'Asia/Seoul' }),
    'error: ' + (e.error || '-'),
    'message: ' + (e.message || '-'),
    'retried: ' + (e.retried == null ? '-' : e.retried),
    'page: ' + (e.pageUrl || '-'),
    'diag: ' + JSON.stringify(e.diag || {}),
    '화면: ' + window.innerWidth + 'x' + window.innerHeight + ' · ' + (navigator.userAgent || '')
  ].join('\n');
}

/* v41-17 — 사용자 #33324 "신청하기 편하게 만들어주면 좋을듯".
   [특별학점] 사회봉사를 뉴칼라에서 찾아 앱에서 바로 신청(확인 시트)하고,
   인증서·활동내역 준비 → 학과 사무실 제출까지 한 카드에서 따라갈 수 있게 한다.
   마감·제출처는 전기전자공학과 공지(articleNo=32897) 기준. */
const V42_VOL_NOTICE = 'https://enter.yc.ac.kr/elec/notice.do?articleNo=32897&mode=view';

const V42_VOL_DUE = '2026-12-09';   /* 학과 공지: 봉사시간 인정·서류 제출 기한(신청 마감이 아니다) */

const V42_VOL_NESS = 'https://ness.yc.ac.kr/Career/CareerTask/ProgramList.aspx';

/* 2026-11-29 뉴칼라 실계정 확인: 2026-2 [특별학점] 사회봉사 참여대상은 '학년 : 2학년,3학년'
   (상세: ’27년 2월 졸업예정자 중 실적인정 기준 충족 재학생만). 1학년이 신청하면
   뉴칼라가 '참여대상이 아닙니다'로 막는다. 신청기간은 2026-08-18~12-23(상세 본문 ~12.22). */
const V42_VOL_SCOPE = '2026-2 [특별학점] 사회봉사 참여대상은 2·3학년(2027년 2월 졸업예정자)이에요. 1학년이 신청하면 뉴칼라가 ‘참여대상이 아닙니다’로 막습니다 — 봉사 24시간은 입학 후 ~ 졸업 전까지 채우면 1학점으로 인정돼요.';

function v42VolProgram(){
  if (ACAD.nessVol) return ACAD.nessVol;
  const list = (ACAD.ness && ACAD.ness.programs) || [];
  return list.filter(function(x){ return x && /사회봉사/.test(String(x.title || '')) && /특별학점/.test(String(x.title || '')); })[0]
    || list.filter(function(x){ return x && /사회봉사/.test(String(x.title || '')); })[0]
    || null;
}

let V42_VOL_WAIT = false;   /* 목록을 아직 못 받았을 때: 받은 뒤 바로 신청 시트를 연다 */

/* v41-18 — 예전에는 1페이지 목록에 [특별학점] 사회봉사가 없으면 아무 안내 없이 조용히 끝났다.
   이제는 누르는 즉시 버튼이 '불러오는 중…'으로 바뀌고, 키워드 '사회봉사'로 뉴칼라를 검색해
   그 프로그램을 찾아 신청 확인 시트를 연다. 못 찾거나 실패하면 카드 안에 이유와 링크를 남긴다. */
function v42VolNote(ok, text){ ACAD.volNote = text ? { ok: !!ok, text: String(text) } : null; }

function v42VolClick(){
  const p2 = v42VolProgram();
  if (p2){ openNessApply(p2); return; }
  if (!ACAD.creds){
    acadEnsureCredsOrPrompt();
    return;
  }
  if (ACAD.busy || ACAD.volBusy){
    v42VolNote(false, '지금 다른 조회가 끝나기를 기다리는 중이에요. 잠시 뒤 다시 눌러 주세요.');
    if (state.view === 'program') renderProgram(); else renderAcademic();
    return;
  }
  V42_VOL_WAIT = true;
  v42VolNote(true, '');
  ACAD.volBusy = true;
  if (state.view === 'program') renderProgram(); else renderAcademic();   /* 즉시 '불러오는 중…' */
  v42VolFind();
}

/* 학번·비밀번호가 없으면 학사 연동으로 보내고 카드에 이유를 남긴다(조용히 넘어가지 않는다). */
function acadEnsureCredsOrPrompt(){
  v42VolNote(false, '학번·비밀번호를 먼저 연결해 주세요. [학사 연동]에서 한 번만 저장하면 다음부터 바로 찾아요.');
  if (state.view === 'program') renderProgram(); else renderAcademic();
  go('academic');
}

/* 뉴칼라 비교과 목록을 키워드 '사회봉사'로 검색해 [특별학점] 사회봉사를 찾는다. */
async function v42VolFind(){
  const c = ACAD.creds;
  if (!c){ ACAD.volBusy = false; V42_VOL_WAIT = false; acadEnsureCredsOrPrompt(); return; }
  let d = null;
  try {
    d = await ycPost('/api/yc/ness/programs', {
      username: c.username, password: c.password, tab: 'all', keyword: '사회봉사', withMy: false, page: 1
    });
  } catch (e){
    d = { ok: false, error: 'fetch_error', message: String(e && e.message || e) };
  }
  ACAD.volBusy = false;
  if (!d || !d.ok){
    V42_VOL_WAIT = false;
    v42VolNote(false, '뉴칼라 목록을 불러오지 못했어요 · ' + acadErr(d || {}) + ' 뉴칼라인재에서 직접 확인해 주세요.');
    if (state.view === 'program') renderProgram(); else renderAcademic();
    return;
  }
  const list = Array.isArray(d.programs) ? d.programs : [];
  const hit = list.filter(function(x){ return x && /특별학점/.test(String(x.title || '')) && /사회봉사/.test(String(x.title || '')); })[0]
    || list.filter(function(x){ return x && /사회봉사/.test(String(x.title || '')); })[0]
    || null;
  if (!hit){
    V42_VOL_WAIT = false;
    v42VolNote(false, '뉴칼라에서 [특별학점] 사회봉사를 찾지 못했어요(검색 ' + list.length + '건'
      + (d.total ? ' / 전체 ' + d.total + '건' : '') + '). 뉴칼라인재에서 직접 확인해 주세요.');
    if (state.view === 'program') renderProgram(); else renderAcademic();
    return;
  }
  ACAD.nessVol = hit;
  v42VolNote(true, '뉴칼라에서 ' + (hit.status ? hit.status + ' · ' : '') + '[특별학점] 사회봉사를 찾았어요.');
  V42_VOL_WAIT = false;
  if (state.view === 'program') renderProgram(); else renderAcademic();
  openNessApply(hit);
}

function v42VolStep(n, text, extra){
  return '<div style="display:flex;gap:8px;padding-top:7px">'
    + '<b style="flex:none;width:18px;height:18px;border-radius:999px;background:var(--v7line);color:var(--v7ink);font-size:10.5px;font-weight:800;display:flex;align-items:center;justify-content:center">' + n + '</b>'
    + '<div style="flex:1;min-width:0;font-size:12px;line-height:1.5;color:var(--v7ink);word-break:keep-all">' + text + (extra || '') + '</div></div>';
}

function v42VolBlock(){
  const p2 = v42VolProgram();
  const done = p2 ? nessApplied(p2) : null;
  const open = p2 && !done && p2.canApply && (!p2.applyTo || daysUntil(p2.applyTo) >= 0);
  const left = daysUntil(V42_VOL_DUE);
  const dueTxt = '봉사시간·서류 제출 ' + fmtDate(V42_VOL_DUE) + (left < 0 ? ' (지남)' : (left === 0 ? ' · 오늘' : ' · D-' + left));
  const busy = !!ACAD.volBusy;
  const applyBtn = !p2
    ? '<button class="pill dark" type="button" id="v42VolApply"' + (busy ? ' disabled aria-busy="true"' : '') + '>'
        + (busy ? '불러오는 중…' : '사회봉사 신청 열기') + '</button>'
      + ' <a class="pill ghost" href="' + esc(V42_VOL_NESS) + '" target="_blank" rel="noopener">뉴칼라인재에서 보기</a>'
    : (done
        ? '<span class="pill done-pill">신청완료</span>'
        : '<button class="pill dark" type="button" id="v42VolApply">' + (open ? '앱에서 바로 신청' : '신청 확인') + '</button>'
          + (p2.detailUrl ? ' <a class="pill ghost" href="' + esc(p2.detailUrl) + '" target="_blank" rel="noopener">뉴칼라에서 보기</a>' : ''));
  const note = ACAD.volNote && ACAD.volNote.text
    ? '<div class="v7-note" style="padding:6px 0 0;color:' + (ACAD.volNote.ok ? 'var(--v7sub)' : 'var(--red-text)') + '">' + esc(ACAD.volNote.text) + '</div>'
    : '';
  return '<div style="margin-top:14px;border-top:1px solid var(--v7line);padding-top:12px">'
    + '<div style="display:flex;align-items:baseline;gap:8px;flex-wrap:wrap">'
    + '<div style="font-size:12.5px;font-weight:800;color:var(--v7ink)">[특별학점] 사회봉사 신청</div>'
    + '<div class="v7-note" style="padding:0;font-weight:700">' + esc(dueTxt) + '</div></div>'
    + note
    + v42VolStep(1, '<b>뉴칼라인재 · 역량개발 &gt; 비교과프로그램</b>에서 <b>[특별학점] 사회봉사</b>를 신청합니다.'
        + (p2 ? ' <span class="v7-note" style="display:inline;padding:0">신청기간 ' + esc(fmtDate(p2.applyFrom)) + '~' + esc(fmtDate(p2.applyTo)) + (p2.status ? ' · ' + esc(p2.status) : '') + '</span>' : '')
        + '<div class="btnrow" style="padding-top:7px">' + applyBtn + '</div>')
    + v42VolStep(2, '<b>1365자원봉사포털</b> 또는 <b>VMS</b>에서 24시간 이상 봉사 실적을 채우고 <b>실적인증서·활동내역</b>을 출력합니다.')
    + v42VolStep(3, '<b>사회봉사 수행평가표</b>를 작성해 전기전자공학과 사무실(본관 3층 L301)로 제출합니다.'
        + ' <a href="' + esc(V42_VOL_NOTICE) + '" target="_blank" rel="noopener" style="color:inherit;font-weight:800;text-decoration:underline">학과 공지·양식 보기</a>')
    + '<div class="v7-note" style="padding-top:8px">' + esc(V42_VOL_SCOPE) + '</div>'
    + '<div class="v7-note" style="padding-top:6px">마감일(' + esc(fmtDate(V42_VOL_DUE)) + ')과 제출처는 학과 공지 기준이고, 뉴칼라 신청기간은 프로그램 공고 기준입니다. 서류 양식·제출 방식이 바뀌면 공지가 우선입니다.</div>'
    + '</div>';
}

function v7SpecialCreditCard(){
  const s = ACAD.special;
  const busySp = ACAD.busy === 'special' || ACAD.busy === 'overview';
  const note = ACAD.specialNote || (ACAD.msg && ACAD.msgKind === 'special' ? { text: ACAD.msg, ok: ACAD.msgOk } : null);
  const nessLink = '<a class="pill ghost" href="https://ness.yc.ac.kr/Career/CareerTask/CareerRoadmap.aspx" target="_blank" rel="noopener">뉴칼라에서 보기</a>';
  const diag = ACAD.specialErr
    ? '<div class="btnrow" style="padding-top:8px"><button class="pill ghost" type="button" id="specialDiag">진단 정보 복사</button></div>'
      + '<div class="v7-note" style="padding-top:2px">값이 계속 안 맞으면 이 버튼으로 복사한 내용을 보내 주세요(이름·학번은 들어가지 않아요).</div>'
    : '';
  let html = '<div class="v7-sec" id="v41Special"><div class="v7-h"><h2>특별학점 현황 <span>봉사 · 진로탐색특강</span></h2></div>'
    + '<div class="v7-card" style="padding:14px 15px">';
  if (!ACAD.creds){
    html += '<div class="v7-note" style="padding:0">학사 연동 후 본인 사회봉사 시간과 진로탐색특강 수료 횟수를 뉴칼라 역량포트폴리오에서 그대로 가져와 보여 줍니다. 봉사 24시간·특강 7회를 넘기면 각 1학점으로 인정돼요.</div>'
      + '<div style="margin-top:11px"><button class="pill dark" type="button" data-go="academic">학사 연동하기</button></div>';
  } else if (!s){
    html += '<div class="v7-note" style="padding:0">사회봉사 24시간 이상 1학점, 진로탐색특강 7회 이상 1학점입니다. 뉴칼라는 계정당 동시접속 1개만 허용해 누를 때만 조회합니다.</div>'
      + '<div class="btnrow" style="padding-top:10px"><button class="pill dark" type="button" id="specialLoad"' + (ACAD.busy ? ' disabled' : '') + '>'
      + (busySp ? '불러오는 중…' : '특별학점 불러오기') + '</button>' + nessLink + '</div>'
      + (note ? v7SpecialNoteHtml(note.text, note.ok) : '')
      + diag
      + v42VolBlock();
  } else {
    const l = s.lecture || {};
    const v = s.volunteer || {};
    html += v7SpecialVolBlock(v)
      + v7SpecialBar('진로탐색특강', Number(l.count) || 0, Number(l.target) || 7, '회');
    if (v.found === false) html += '<div class="v7-note" style="padding-top:4px">뉴칼라 화면에서 봉사활동내역 표를 찾지 못했습니다.</div>';
    if (l.found === false) html += '<div class="v7-note" style="padding-top:4px">뉴칼라 화면에서 진로탐색특강 표를 찾지 못했습니다.</div>';
    if (v.totalNote) html += '<div class="v7-note" style="padding-top:4px">' + esc(v.totalNote) + '</div>';
    if (l.pending && Number(l.pending.count)){
      html += '<div class="v7-note" style="padding-top:4px">확인서·신청 상태 ' + esc(String(Number(l.pending.count))) + '건은 아직 인정 전이라 세지 않았어요.</div>';
    }
    const li = (l.items || []);
    if (li.length){
      html += '<div style="padding-top:12px"><div style="font-size:11.5px;font-weight:800;color:var(--v7ink)">수료 특강 <span style="font-weight:700;color:var(--v7sub)">' + li.length + '건</span></div>';
      li.slice(0, 6).forEach(function(it){
        html += '<div style="display:flex;justify-content:space-between;gap:8px;padding-top:5px;font-size:12px">'
          + '<span style="min-width:0;color:var(--v7ink)">' + esc(it.title || '') + (it.term ? ' <span style="color:var(--v7sub)">' + esc(it.term) + '</span>' : '') + '</span>'
          + '<b style="flex:none;font-weight:700;color:var(--v7sub)">' + esc(it.result || '수료') + '</b></div>';
      });
      if (li.length > 6) html += '<div class="v7-note" style="padding-top:4px">외 ' + (li.length - 6) + '건</div>';
      html += '</div>';
    }
    const vi = (v.items || []);
    html += '<div style="padding-top:12px"><div style="font-size:11.5px;font-weight:800;color:var(--v7ink)">봉사 내역 <span style="font-weight:700;color:var(--v7sub)">' + vi.length + '건</span></div>';
    if (!vi.length) html += '<div class="v7-note" style="padding-top:4px">등록된 봉사 내역이 없습니다.</div>';
    vi.slice(0, 6).forEach(function(it){
      const raw = String(it.countOrHours || '');
      const shown = raw && it.unit && !/시간|분|회/.test(raw) ? raw + it.unit : raw;
      html += '<div style="display:flex;justify-content:space-between;gap:8px;padding-top:5px;font-size:12px">'
        + '<span style="min-width:0;color:var(--v7ink)">' + esc(it.title || '') + (it.org ? ' <span style="color:var(--v7sub)">' + esc(it.org) + '</span>' : '') + '</span>'
        + '<b style="flex:none;font-weight:700">' + esc(shown) + '</b></div>';
    });
    if (vi.length > 6) html += '<div class="v7-note" style="padding-top:4px">외 ' + (vi.length - 6) + '건</div>';
    html += '</div>';
    html += '<div class="btnrow" style="padding-top:12px">'
      + '<button class="pill" type="button" id="specialLoad"' + (ACAD.busy ? ' disabled' : '') + '>' + (busySp ? '불러오는 중…' : '새로고침') + '</button>'
      + nessLink + '</div>'
      + '<div class="v7-note" style="padding-top:8px">' + (s.criteria ? esc(s.criteria) : '사회봉사 24시간 이상·진로탐색특강 7회 이상 각 1학점') + (ACAD.specialAt ? ' · ' + esc(ACAD.specialAt) + ' 가져옴' : '')
      + (ACAD.specialCached ? ' <span class="v30-cache">기기에 저장된 마지막 결과</span>' : '') + '</div>'
      + (note ? v7SpecialNoteHtml(note.text, note.ok) : '')
      + diag
      + v42VolBlock();
  }
  html += '</div></div>';
  return html;
}
