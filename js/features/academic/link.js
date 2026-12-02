/* js/features/academic/link.js — 학사 연동 호출: 로그인 확인·LMS·iCal·뉴칼라 마일리지 */

/* v22 — 모바일 학생증: 학사 연동에서 로그인이 확인된 계정만 바코드를 그린다 */
function acadVerifiedSet(d){
  const u = String((d && d.username) || (ACAD.creds && ACAD.creds.username) || '');
  if (!u) return;
  /* v41-8 — 응답에 이름이 없을 때는 같은 학번으로 앞서 받아 둔 이름을 남긴다
     (도서관·마일리지처럼 이름을 주지 않는 조회 뒤에 학생증 이름이 사라지던 문제) */
  const memorized = (ACAD.verified && ACAD.verified.username === u) ? (ACAD.verified.name || '') : '';
  const nm = (d && (d.name || d.studentName || (d.user && d.user.name))) || memorized || '';
  ACAD.verified = {
    username: u,
    name: String(nm || ''),
    at: new Date().toLocaleString('ko-KR', { month:'2-digit', day:'2-digit', hour:'2-digit', minute:'2-digit' })
  };
  if (!ACAD.verified.name) delete ACAD.verified.name;
  acadSave();
}

function acadVerifiedClear(){
  if (!ACAD.verified) return;
  ACAD.verified = null;
  acadSave();
}

function acadVerifiedOk(){
  return !!(ACAD.verified && ACAD.creds && ACAD.verified.username === ACAD.creds.username);
}

function acadEnsureCreds(){
  if (ACAD.creds && ACAD.creds.username) return ACAD.creds;
  const u = ($('#acadUser') || {}).value || '';
  const p = ($('#acadPass') || {}).value || '';
  if (!u.trim() || !p) return null;
  ACAD.creds = { username:u.trim(), password:p };
  const sw = $('#acadSave');
  if (sw) ACAD.saveCreds = !!sw.checked;
  acadSave();
  return ACAD.creds;
}

function acadErr(d){
  if (!d) return '응답이 없습니다.';
  const known = {
    invalid_credentials: '아이디 또는 비밀번호가 맞지 않습니다.',
    rate_limited: '요청이 너무 잦습니다. 잠시 후 다시 시도해 주세요.',
    login_required: '로그인이 필요합니다. 학번·비밀번호를 다시 확인해 주세요.',
    apply_closed: '지금은 신청 기간이 아니거나 신청 버튼이 없습니다.',
    apply_ended: '신청기간이 지났습니다.',
    apply_not_open: '아직 신청기간이 아닙니다.',
    apply_button_missing: '신청기간은 열려 있지만 뉴칼라가 신청 버튼을 주지 않았습니다. 뉴칼라에서 직접 확인해 주세요.',
    program_not_found: '프로그램 정보를 다시 받지 못했습니다. 목록을 새로고침한 뒤 다시 시도해 주세요.',
    session_lost: '뉴칼라 로그인 세션이 끊겼습니다(계정당 동시접속 1개). 잠시 뒤 다시 시도해 주세요.',
    csrf_blocked: '뉴칼라가 보안 검사로 요청을 막았습니다. 잠시 뒤 다시 시도해 주세요.',
    page_unknown: '뉴칼라가 마일리지 화면이 아닌 다른 페이지를 보냈습니다. 뉴칼라에서 마일리지 현황을 한 번 열어 본 뒤 다시 시도해 주세요.',
    page_unknown: '뉴칼라에서 프로그램 페이지를 받지 못했습니다. 잠시 뒤 다시 시도해 주세요.',
    already_applied: '이미 신청한 프로그램입니다. 취소·신청서는 뉴칼라에서 확인해 주세요.',
    phone_required: '휴대폰 번호 3칸이 모두 필요합니다.',
    missing_credentials: '학번과 비밀번호를 입력해 주세요.',
    cred_token_expired: '보안을 위해 저장한 로그인은 90일마다 다시 확인해요. 학번·비밀번호를 다시 입력해 주세요.',
    cred_token_invalid: '저장된 로그인 정보를 확인할 수 없어요. 학번·비밀번호를 다시 입력해 주세요.',
    cred_token_mismatch: '저장된 로그인 정보가 이 학번과 맞지 않아요. 학번·비밀번호를 다시 입력해 주세요.',
    student_id_required: '포털 아이디가 학번(숫자)이어야 성적·장학금을 조회할 수 있습니다. 학번으로 다시 시도해 주세요.',
    ncs_not_json: '학사행정이 조회 화면 대신 다른 페이지를 보냈습니다(세션 만료 가능). 잠시 뒤 다시 시도해 주세요.',
    ncs_sso_failed: '포털 로그인은 되었지만 학사행정 세션이 열리지 않았습니다. 포털에서 [학사행정시스템]을 한 번 열어 주세요.',
    bad_response: '학교 서버 응답을 읽지 못했습니다(JSON 아님). 잠시 후 다시 시도해 주세요.',
    bridge_failed: '서버가 학교 사이트 응답을 처리하지 못했습니다.',
    portal_page_changed: '포털 로그인 페이지 구조가 바뀌었습니다.',
    portal_sso_failed: '포털 로그인은 되었지만 연결 세션이 만들어지지 않았습니다.',
    ncs_sso_failed: '포털 로그인은 되었지만 학사행정(ncs) 세션이 확인되지 않았습니다.',
    dorm_session_lost: '학사행정 로그인 세션이 끊겼습니다. 잠시 뒤 다시 시도해 주세요.',
    dorm_page_changed: '학사행정 기숙사 화면 구조가 바뀌었습니다. 학사행정에서 직접 확인해 주세요.',
    dorm_parse_failed: '학사행정 응답을 읽지 못했습니다. 학사행정에서 직접 확인해 주세요.',
    dorm_http_error: '학사행정이 잠시 응답하지 않습니다. 잠시 뒤 다시 시도해 주세요.',
    dorm_lookup_failed: '기숙사 정보를 읽지 못했습니다. 학사행정에서 직접 확인해 주세요.',
    login_failed: '로그인하지 못했습니다.',
    unknown_system: '알 수 없는 시스템입니다.'
  };
  let base = d.message || known[d.error] || (d.error ? '오류: ' + d.error : '');
  if (!base){
    base = (d._status && d._status !== 200)
      ? '서버가 ' + d._status + ' 응답을 보냈습니다.'
      : '서버 응답을 해석하지 못했습니다(사유 없음).';
  }
  const det = [];
  if (d.steps && typeof d.steps === 'object'){
    Object.keys(d.steps).forEach(function(k){
      const v = d.steps[k];
      if (v && v !== 'ok') det.push(k + '=' + v);
    });
  }
  if (d.step && det.join(' ').indexOf(String(d.step)) < 0) det.push(String(d.step));
  return base + (det.length ? ' [' + det.join(' · ') + ']' : '');
}

async function acadRun(label, fn, msgKind){
  if (ACAD.busy) return;
  ACAD.busy = label; ACAD.msg = ''; ACAD.msgOk = false; ACAD.msgKind = msgKind || label;
  if (state.view === 'academic') renderAcademic();
  if (state.view === 'grades') renderGrades();
  if (state.view === 'program') renderProgram();   /* v41-13 — 비교과 화면의 버튼도 바로 '불러오는 중…'으로 */
  try {
    await fn();
  } catch (e){
    ACAD.msg = '연결하지 못했습니다: ' + String(e && e.message || e);
    ACAD.msgOk = false;
    if (label === 'lms') ACAD.lmsErr = ACAD.msg;
  }
  ACAD.busy = '';
  if (state.view === 'academic') renderAcademic();
  if (state.view === 'grades') renderGrades();
  if (state.view === 'program') renderProgram();
  renderHome();
}

/* 로그인 확인 — system: lms | portal | ness | mtais */
function acadTest(system){
  let c = null;
  if (system === 'mtais' && ACAD.mtais && ACAD.mtais.username && ACAD.mtais.password) c = ACAD.mtais;
  if (!c) c = acadEnsureCreds();
  if (!c){ ACAD.msg = '학번과 비밀번호를 입력해 주세요.'; ACAD.msgOk = false; renderAcademic(); return; }
  acadRun('test', async function(){
    const body = { system:system, username:c.username, password:c.password };
    const d = await ycPost('/api/yc/login-test', body);
    const name = { lms:'LMS', portal:'포털', ness:'뉴칼라', mtais:'학사행정' }[system] || system;
    if (d.ok){
      const who = (d.user && d.user.name) || d.name || '';
      acadVerifiedSet({ username: c.username, name: who });   /* v22 — 로그인 확인 기록 */
      ACAD.msg = name + ' 로그인 확인' + (who ? ' · ' + who : '') + (d.via ? ' (' + d.via + ')' : '');
      ACAD.msgOk = true;
    } else {
      acadVerifiedClear();
      ACAD.msg = name + ' · ' + acadErr(d);
      ACAD.msgOk = false;
    }
  });
}

/* LMS — 수강 과목·시간표·미제출 과제 */
function acadLms(){
  const c = acadEnsureCreds();
  if (!c){ ACAD.msg = '학번과 비밀번호를 입력해 주세요.'; ACAD.msgOk = false; ACAD.lmsErr = ACAD.msg; renderAcademic(); renderHome(); return; }
  acadRun('lms', async function(){
    const d = await ycPost('/api/yc/lms/summary', { username:c.username, password:c.password, assignments:true });
    if (!d.ok){ acadVerifiedClear(); ACAD.msg = 'LMS · ' + acadErr(d); ACAD.msgOk = false; ACAD.lmsErr = ACAD.msg; return; }
    acadVerifiedSet({ username: c.username, name: d.name || d.studentName });   /* v22 */
    ACAD.lms = d;
    ACAD.lmsErr = '';
    ACAD.lmsAt = new Date().toLocaleString('ko-KR', { month:'2-digit', day:'2-digit', hour:'2-digit', minute:'2-digit' });
    ACAD.msg = 'LMS에서 과목 ' + (d.counts && d.counts.courses || 0) + '개 · 미제출 과제 ' + (d.pending ? d.pending.length : 0) + '개를 가져왔습니다.';
    ACAD.msgOk = true;
    acadSave();
    acadCachePut('lms', d);   /* v30 — 다음에 앱을 열면 이 결과로 바로 그린다 */
    /* v36 — 수강 과목 전 과목의 강의계획서 교재를 자동으로 모아 둔다(기다리지 않고 뒤에서) */
    try { booksAutoCollect(d.courses, c).catch(function(){}); } catch (e){}
    /* v36 — 강좌 상세(과제·공지·자료실)도 미리 받아 두어 누르면 바로 열리게 */
    try { lmsPrefetchCourses((d.courses || []).map(function(x){ return x.id; })); } catch (e){}
    /* v16 — 마감 알림을 켜 두었으면 미제출 과제를 서버에 다시 동기화한다 */
    if (typeof hwSyncIfOn === 'function') setTimeout(hwSyncIfOn, 0);
  });
}

/* LMS 캘린더 iCal — 비밀번호 없이 마감만 */
function hbiTrack(name, props){
  try {
    if (window.HoneybotInstall && typeof window.HoneybotInstall.track === 'function') window.HoneybotInstall.track(name, props || {});
  } catch (e) {}
}

function acadIcalMasked(){
  return ACAD.ical ? 'https://lms.yc.ac.kr/calendar/export\u2026\u2022\u2022\u2022\u2022' : '';
}

function acadIcal(save){
  const input = $('#acadIcal');
  const typed = input ? String(input.value || '').trim() : '';
  if (typed) ACAD.ical = typed;          /* 저장된 주소는 화면에 다시 그리지 않는다(가림) — 새로 넣은 값만 받는다 */
  if (save){
    if (!ACAD.ical){ ACAD.msg = 'iCal 주소를 입력해 주세요.'; ACAD.msgOk = false; renderAcademic(); return; }
    ACAD.icalOpen = true;
    acadSave();
    hbiTrack('hbi_acad_ical_save', { has: true });
    ACAD.msg = 'iCal 주소를 이 기기에 저장했습니다.';
    ACAD.msgOk = true;
    renderAcademic(); return;
  }
  if (!ACAD.ical){ ACAD.msg = 'iCal 주소를 입력해 주세요.'; ACAD.msgOk = false; renderAcademic(); return; }
  if (typed) acadSave();
  acadRun('ical', async function(){
    const res = await fetch(YC_API + '/api/yc/lms/ical?url=' + encodeURIComponent(ACAD.ical));
    const d = await res.json().catch(function(){ return { ok:false, error:'bad_response' }; });
    if (!d.ok){ ACAD.msg = 'LMS 캘린더 · ' + (d.message || d.error || '불러오지 못했습니다.'); ACAD.msgOk = false; return; }
    ACAD.icalData = d;
    ACAD.icalAt = new Date().toLocaleString('ko-KR', { month:'2-digit', day:'2-digit', hour:'2-digit', minute:'2-digit' });
    ACAD.msg = 'iCal에서 일정 ' + (d.count || 0) + '건을 가져왔습니다(비밀번호 미사용).';
    ACAD.msgOk = true;
    acadSave();
  });
}

function acadIcalClear(){
  ACAD.ical = '';
  ACAD.icalData = null;
  ACAD.icalAt = '';
  acadSave();
  ACAD.msg = 'iCal 주소와 받아 둔 일정을 이 기기에서 지웠습니다.';
  ACAD.msgOk = true;
  renderAcademic();
}

/* 뉴칼라 비교과 — tab: my | all  (내 신청 내역을 같이 받아 카드에 '신청완료'를 표시한다) */
function acadNess(tab){
  const c = acadEnsureCreds();
  if (!c){
    ACAD.msg = '학번과 비밀번호를 먼저 저장해 주세요.'; ACAD.msgOk = false; ACAD.msgKind = 'ness';
    if (state.view === 'program') renderProgram(); else renderAcademic();
    return;
  }
  ACAD.nessTab = tab || 'all';
  acadRun('ness', async function(){
    const d = await ycPost('/api/yc/ness/programs', {
      username:c.username, password:c.password, tab:ACAD.nessTab, keyword:'', withMy:true, myPages:6
    });
    if (!d.ok){ acadVerifiedClear(); ACAD.msg = '뉴칼라 · ' + acadErr(d); ACAD.msgOk = false; return; }
    acadVerifiedSet({ username: c.username, name: d.name || d.studentName });   /* v22 */
    if (d.my && d.my.programs){
      ACAD.myApps = d.my.programs;
      ACAD.myAt = new Date().toLocaleString('ko-KR', { month:'2-digit', day:'2-digit', hour:'2-digit', minute:'2-digit' });
      if (ACAD.nessTab === 'my'){
        d.programs = d.my.programs.slice();
        d.count = d.programs.length;
        d.total = d.my.total || d.programs.length;
      }
    }
    /* '내 신청' 탭으로 받아 왔을 때는 d.programs 가 내 신청 목록뿐이라, 전체 목록은 따로 남겨 둔다. */
    if (ACAD.nessTab !== 'my' && Array.isArray(d.programs)) ACAD.nessAll = d.programs.slice();
    ACAD.ness = d;
    ACAD.nessCached = false;
    /* v30 — 목록과 내 신청 내역을 기기에 남겨 다음에 바로 그린다 */
    acadCachePut('ness', { tab: ACAD.nessTab, programs: d.programs || [], total: d.total || d.count || null, count: d.count || (d.programs || []).length, tabs: d.tabs || {}, my: ACAD.myApps || null });
    ACAD.msg = ACAD.nessTab === 'my'
      ? '내 신청 ' + ((d.my && d.my.total) || (d.programs || []).length) + '건을 가져왔습니다.'
      : '';
    ACAD.msgOk = true;
  });
}

/* v18 — E-3: 내 경력 마일리지 현황(뉴칼라 CareerTask.aspx) — 보기만 하고 신청·변경은 하지 않는다 */
function acadMileage(term){
  const c = acadEnsureCreds();
  ACAD.msgKind = 'mileage';
  if (!c){
    ACAD.msg = '학사 연동 후 내 마일리지 현황을 볼 수 있어요.';
    ACAD.msgOk = false;
    if (state.view === 'program') renderProgram(); else renderAcademic();
    return;
  }
  acadRun('mileage', async function(){
    const d = await ycPost('/api/yc/ness/mileage', {
      username:c.username, password:c.password, term: term || ''
    });
    if (!d.ok){ ACAD.msg = '마일리지 · ' + acadErr(d); ACAD.msgOk = false; return; }
    ACAD.mileage = acadMileageFix(d);
    ACAD.mileageTerm = ACAD.mileage.term || '';
    ACAD.mileageAt = new Date().toLocaleString('ko-KR', { month:'2-digit', day:'2-digit', hour:'2-digit', minute:'2-digit' });
    ACAD.mileageCached = false;
    acadCachePut('mileage', ACAD.mileage);   /* v30 — 다음 실행에서 0초 표시 */
    ACAD.msg = '마일리지 현황을 가져왔습니다' + (ACAD.mileage.total == null ? '.' : ' · 누적 ' + ACAD.mileage.total + '점.');
    ACAD.msgOk = true;
  });
}

/* v41-13 — 카드마다 자기 안내 줄을 갖는다. 예전에는 두 카드가 같은 ACAD.msg/msgKind 를 써서
   특별학점 버튼으로 생긴 오류가 마일리지 카드 조건(msgKind==='mileage')에도, 특별학점 카드 조건
   (msgKind==='special')에도 걸리지 않아 화면 어디에도 뜨지 않았다(busy 는 'overview').
   이제 acadNessOverview 가 결과를 카드별 note 로 나눠 담고, 버튼도 두 카드 모두 '불러오는 중…'이 된다. */
function acadSetNote(which, text, ok){
  const note = text ? { text: String(text), ok: !!ok } : null;
  if (which === 'special') ACAD.specialNote = note; else ACAD.mileageNote = note;
}

function acadSpecial(){
  const c = acadEnsureCreds();
  ACAD.msgKind = 'special';
  if (!c){
    ACAD.msg = '학사 연동 후 봉사시간·특강 횟수를 볼 수 있어요.';
    ACAD.msgOk = false;
    if (state.view === 'program') renderProgram(); else renderAcademic();
    return;
  }
  ACAD.specialNote = null; ACAD.specialErr = null;
  acadRun('special', async function(){
    const d = await ycPost('/api/yc/ness/special-credits', { username:c.username, password:c.password });
    if (!d.ok){
      ACAD.specialErr = d;
      ACAD.msg = '특별학점 · ' + acadErr(d); ACAD.msgOk = false;
      acadSetNote('special', ACAD.msg, false);
      return;
    }
    ACAD.special = d;
    ACAD.specialAt = new Date().toLocaleString('ko-KR', { month:'2-digit', day:'2-digit', hour:'2-digit', minute:'2-digit' });
    ACAD.specialCached = false;
    acadCachePut('special', d);   /* v30 */
    const l = d.lecture || {}; const v = d.volunteer || {};
    ACAD.msg = '봉사 ' + acadVolText(v) + ' · 특강 ' + (l.count || 0) + '회를 가져왔습니다.';
    ACAD.msgOk = true;
    acadSetNote('special', ACAD.msg, true);
  }, 'special');
}

/* 봉사 값을 화면 문구로 — 시간을 모르면(횟수만 있으면) '6회'로만 적는다. */
function acadVolText(v){
  v = v || {};
  if (v.basis === 'count') return (Number(v.visits) || 0) + '회';
  if (v.basis === 'none' && !v.creditKnown) return '시간 확인 필요';
  return (Number(v.hours) || 0) + '시간';
}

/* v30 — 마일리지 + 특별학점을 **한 번의 로그인**으로 함께 새로고침한다(Worker 1.19.0 /api/yc/ness/overview).
   뉴칼라 동시접속 1개 제한 때문에 두 카드를 따로 누르면 로그인을 두 번 하고 그 사이 세션이 끊기는 일도 있었다.
   v41-13 — src('mileage'|'special')로 **어느 카드에서 눌렀는지**를 받아 결과·오류를 그 카드 안에 보여 준다. */
function acadNessOverview(term, src){
  const c = acadEnsureCreds();
  const kind = src === 'special' ? 'special' : 'mileage';
  ACAD.msgKind = kind;
  ACAD.mileageNote = null; ACAD.specialNote = null;
  ACAD.specialErr = null;
  if (!c){
    ACAD.msg = '학사 연동 후 마일리지·특별학점을 볼 수 있어요.';
    ACAD.msgOk = false;
    acadSetNote('mileage', ACAD.msg, false);
    acadSetNote('special', ACAD.msg, false);
    if (state.view === 'program') renderProgram(); else renderAcademic();
    return;
  }
  acadRun('overview', async function(){
    const at = new Date().toLocaleString('ko-KR', { month:'2-digit', day:'2-digit', hour:'2-digit', minute:'2-digit' });
    const takeMileage = function(m){
      if (!m || !m.ok) return false;
      ACAD.mileage = acadMileageFix(m);
      ACAD.mileageTerm = ACAD.mileage.term || '';
      ACAD.mileageAt = at;
      ACAD.mileageCached = false;
      acadCachePut('mileage', ACAD.mileage);
      return true;
    };
    const takeSpecial = function(s){
      if (!s || !s.ok) return false;
      ACAD.special = s;
      ACAD.specialAt = at;
      ACAD.specialCached = false;
      acadCachePut('special', s);
      return true;
    };
    const noteErr = function(which, m){
      const text = (which === 'special' ? '특별학점 · ' : '마일리지 · ') + acadErr(m || {});
      acadSetNote(which, text, false);
      if (which === 'special') ACAD.specialErr = m || {};
    };
    let gotM = false, gotS = false;
    let first = null;
    try {
      first = await ycPost('/api/yc/ness/overview', { username:c.username, password:c.password, term: term || '' });
    } catch (e){ first = null; }
    if (first && (('mileage' in first) || ('special' in first))){
      gotM = takeMileage(first.mileage);
      gotS = takeSpecial(first.special);
      if (!gotM) noteErr('mileage', first.mileage || { message: '이번 응답에 마일리지가 없습니다.' });
      if (!gotS) noteErr('special', first.special || { message: '이번 응답에 특별학점이 없습니다.' });
    } else {
      /* 예전 Worker(1.18 이하)면 두 경로를 차례로 부른다(동작은 같고 로그인만 두 번). */
      let rm = null, rs = null;
      try { rm = await ycPost('/api/yc/ness/mileage', { username:c.username, password:c.password, term: term || '' }); }
      catch (e){ rm = { ok:false, message:'연결하지 못했습니다: ' + String((e && e.message) || e) }; }
      gotM = takeMileage(rm);
      if (!gotM) noteErr('mileage', rm);
      try { rs = await ycPost('/api/yc/ness/special-credits', { username:c.username, password:c.password }); }
      catch (e){ rs = { ok:false, message:'연결하지 못했습니다: ' + String((e && e.message) || e) }; }
      gotS = takeSpecial(rs);
      if (!gotS) noteErr('special', rs);
    }
    if (gotM){
      const mt = (ACAD.mileage && ACAD.mileage.total != null) ? ' 누적 ' + ACAD.mileage.total + '점' : '';
      acadSetNote('mileage', '마일리지' + mt + ' · 방금 갱신', true);
    }
    if (gotS){
      ACAD.specialErr = null;
      const sv = (ACAD.special && ACAD.special.volunteer) || {};
      const sl = (ACAD.special && ACAD.special.lecture) || {};
      acadSetNote('special', '특별학점 갱신 · 봉사 ' + acadVolText(sv) + ' · 특강 ' + (sl.count || 0) + '회', true);
    }
    ACAD.msg = '';
    ACAD.msgOk = gotM || gotS;
  }, kind);
}
