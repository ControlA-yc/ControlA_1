/* js/features/onboarding.js — 서비스 이용 안내와 첫 방문 온보딩 */

/* ---------- v29 — 서비스 이용 안내(첫 실행 모달) ---------- */
/* 사용자 요청 #28727: 앱 시작 시 안내문. 확인하고 시작하기를 누른 기기에서는 다시 뜨지 않고,
   더보기 → 서비스 이용 안내에서 언제든 다시 볼 수 있다. */
/* v41-2 — 예전 4번째 문단("학번·비밀번호 등 … 입력하지 않도록 주의")은 학사 연동·학생증·LMS에서
   학번·비밀번호를 넣어야 쓰는 화면과 부딪혔다. "어디에도 넣지 마세요"가 아니라
   "[학사 연동] 화면에서만 넣어 주세요"로 바꿔, 넣을 곳과 넣지 말 곳을 함께 알려 준다. */
const SERVICE_NOTICE_KEY = 'yc.notice.v1';

const SERVICE_NOTICE = [
  'Ai 허니봇은 연암공과대학교 학생들의 편리한 학교생활을 위해 학생이 개인적으로 개발한 비공식 서비스입니다.',
  '본 서비스는 연암공과대학교에서 공식적으로 운영하는 서비스가 아니며, 제공되는 정보는 참고용입니다.',
  '정확한 학사정보 및 주요 공지사항은 학교 공식 홈페이지와 학사행정종합정보시스템을 통해 확인해 주시기 바랍니다.',
  '학교 계정(학번·비밀번호)은 [학사 연동] 화면에서만 넣어 주세요. 중계 서버는 비밀번호를 저장하거나 기록하지 않아요. 질문창 등 다른 곳에는 입력하지 마세요.'
];

function serviceNoticeSeen(){
  try { return localStorage.getItem(SERVICE_NOTICE_KEY) === '1'; } catch(e){ return true; }
}

function serviceNoticeMark(){
  try { localStorage.setItem(SERVICE_NOTICE_KEY, '1'); } catch(e){}
}

function openServiceNotice(reopen){
  let html = (reopen ? '' : obStepBar(1))
    + '<div class="v7-card" style="padding:15px 16px">'
    + '<div style="display:flex;align-items:center;gap:7px;padding-bottom:9px">'
    + '<span style="display:inline-block;font-size:10.5px;font-weight:800;color:var(--accent-text);border:1px solid currentColor;border-radius:4px;padding:1px 6px">비공식 서비스</span>'
    + '<span class="sub">학생 개인 제작 · 참고용</span></div>';
  SERVICE_NOTICE.forEach(function(t){
    html += '<p style="margin:0 0 10px;font-size:13px;line-height:1.65;color:var(--v7ink);word-break:keep-all">' + esc(t) + '</p>';
  });
  html += '</div>'
    + '<div class="btnrow" style="padding-top:12px">'
    + '<button class="pill dark" type="button" id="noticeOk" style="flex:1;height:44px;justify-content:center;font-size:14px">확인하고 시작하기</button></div>'
    + '<div class="v7-note" style="padding-top:8px">' + (reopen ? '더보기 → 서비스 이용 안내에서 언제든 다시 볼 수 있어요.' : '확인을 누르면 이 안내는 다시 뜨지 않고, <b>학번 로그인 → 학과·반</b> 순서로 이어집니다. 더보기에서 다시 볼 수 있어요.') + '</div>';
  openSheet('서비스 이용 안내', html);
  const b = $('#noticeOk');
  if (b) b.addEventListener('click', function(){
    serviceNoticeMark();
    /* v41-19 — 첫 방문이면 다음 단계(학번 로그인)로 잇는다. 더보기에서 다시 연 경우는 닫기만. */
    if (reopen){ closeSheet(); return; }
    openOnboardLogin();
  });
}

/* ---------- v41-19 — 첫 방문 온보딩 (1 서비스 안내 → 2 학번 로그인 → 3 학과·반·트랙반) ---------- */
/* 사용자 요청(#33748): "앱 처음 방문시 학번 비번 로그인하게 하고 학과랑 반을 선택하게 트랙반유무까지"
   · 첫 방문(!reopen)에서 '확인하고 시작하기'를 누르면 serviceNoticeMark() 뒤 로그인 → 학과·반·트랙반으로 이어진다.
     더보기 → 서비스 이용 안내로 다시 연 경우(reopen)는 예전처럼 닫기만 한다.
   · 학번·비밀번호는 학사 연동과 같은 규칙 — '이 기기에 저장'을 켰을 때만 이 기기에 남고(yc.acad.v1),
     확인은 허니봇 중계 서버(/api/yc/login-test)를 거치며 서버는 비밀번호를 저장·기록하지 않는다.
     로그인에 실패하면 메모리에도 남기지 않는다.
   · 이미 연동된 기기(yc.acad.v1)는 2단계를 건너뛰고 3단계로 간다. '나중에 하기'·'학식·공지만 볼게요'도 그대로 둔다. */
function obStepBar(step){
  const names = ['서비스 안내', '학번 로그인', '학과 · 반'];
  let h = '<div style="display:flex;gap:6px;padding:0 2px 12px">';
  for (let i = 1; i <= 3; i++){
    const on = i <= step;
    h += '<div style="flex:1 1 0;min-width:0">'
      + '<div style="height:3px;border-radius:2px;background:' + (on ? 'var(--solid)' : 'var(--v7line2)') + '"></div>'
      + '<div style="padding-top:5px;font-size:10.5px;font-weight:800;line-height:1.3;color:'
      + (i === step ? 'var(--accent-text)' : 'var(--v7sub)') + '">' + i + '/3 ' + names[i - 1] + '</div>'
      + '</div>';
  }
  return h + '</div>';
}

function obTrackOptions(sel, withNone){
  const pick = (sel == null ? state.trackMerge : sel);
  let h = withNone ? '<option value=""' + (pick ? '' : ' selected') + '>없음</option>' : '';
  TRACK_MERGE_LIST.forEach(function(o){
    h += '<option value="' + esc(o.key) + '"' + (pick === o.key ? ' selected' : '') + '>'
      + esc(o.name) + ' ' + esc(o.sec) + '분반</option>';
  });
  return h;
}

function openOnboardLogin(){
  if (ACAD.creds && ACAD.creds.username){ openOnboardClass(true); return; }
  const html = obStepBar(2)
    + '<div style="font-size:13px;line-height:1.62;color:var(--v7ink);word-break:keep-all;padding:0 2px 12px">'
    + '학번을 연결하면 홈에서 <b>오늘 수업 · 미제출 과제 · 학식 · 비교과</b>를 한 화면에서 봅니다.'
    + '<br>지금 하지 않아도 나중에 <b>더보기 → 학사 연동</b>에서 할 수 있어요.</div>'
    + '<div class="form">'
    + '<div><label for="obUser">학번</label><input id="obUser" type="text" inputmode="numeric" autocomplete="username" placeholder="예: 20261234"></div>'
    + '<div><label for="obPass">비밀번호</label><input id="obPass" type="password" autocomplete="current-password" placeholder="포털 · LMS 비밀번호"></div>'
    + '<div class="row" style="border:0;padding:4px 0 0">'
    + '<div><div style="font-size:13px;font-weight:700">이 기기에 저장</div>'
    + '<div class="sub">끄면 이번에만 쓰고 저장하지 않아요</div></div>'
    + '<div class="sw" id="obSaveSw" role="switch" aria-checked="false" tabindex="0"></div>'
    + '<input type="checkbox" id="obSave" style="display:none">'
    + '</div></div>'
    + '<div class="msgline" id="obMsg" role="status"></div>'
    + '<div class="btnrow" style="padding-top:12px">'
    + '<button class="pill dark" type="button" id="obLogin" style="flex:1;height:44px;justify-content:center;font-size:14px">로그인하고 계속</button>'
    + '<button class="pill" type="button" id="obSkip" style="flex:1;height:44px;justify-content:center;font-size:13px">나중에 하기</button>'
    + '</div>'
    + '<div class="v7-note">' + ACAD_PRIVACY + '</div>';
  openSheet('학번 로그인', html);
  const sw = $('#obSaveSw'), box = $('#obSave');
  const toggle = function(){
    if (!box) return;
    box.checked = !box.checked;
    if (sw){
      sw.classList.toggle('on', box.checked);
      sw.setAttribute('aria-checked', String(box.checked));
    }
  };
  if (sw){
    sw.addEventListener('click', toggle);
    sw.addEventListener('keydown', function(e){ if (e.key === 'Enter' || e.key === ' '){ e.preventDefault(); toggle(); } });
  }
  const lgn = $('#obLogin'); if (lgn) lgn.addEventListener('click', obLoginGo);
  const pv = $('#obPass');
  if (pv) pv.addEventListener('keydown', function(e){ if (e.key === 'Enter'){ e.preventDefault(); obLoginGo(); } });
  const sk = $('#obSkip'); if (sk) sk.addEventListener('click', function(){ closeSheet(); openOnboardClass(false); });
}

function obLoginGo(){
  const u = String(($('#obUser') || {}).value || '').trim();
  const p = String(($('#obPass') || {}).value || '');
  const btn = $('#obLogin'), msg = $('#obMsg'), box = $('#obSave');
  const say = function(t, ok){
    if (!msg) return;
    msg.className = 'msgline' + (ok ? ' ok' : '');
    msg.textContent = t;
  };
  if (!u || !p){
    say('학번과 비밀번호를 입력해 주세요.');
    const f = !u ? $('#obUser') : $('#obPass');
    if (f && f.focus) f.focus();
    return;
  }
  if (!/^\d{6,10}$/.test(u)){
    say('학번은 숫자로 입력해 주세요(예: 20261234).');
    if ($('#obUser') && $('#obUser').focus) $('#obUser').focus();
    return;
  }
  if (btn){ btn.disabled = true; btn.textContent = '로그인 확인 중…'; }
  say('학교 LMS에 로그인하고 있어요…', true);
  ycPost('/api/yc/login-test', { system:'lms', username:u, password:p }).then(function(d){
    if (d && d.ok){
      /* 로그인이 확인된 뒤에만 메모리에 올린다(실패한 비밀번호를 남기지 않는다) */
      ACAD.creds = { username:u, password:p };
      ACAD.saveCreds = !!(box && box.checked);
      acadVerifiedSet({ username:u, name:(d.user && d.user.name) || d.name || '' });
      openOnboardClass(false);
      renderHome();
      return;
    }
    say('LMS · ' + acadErr(d));
    if (btn){ btn.disabled = false; btn.textContent = '로그인하고 계속'; }
  }).catch(function(e){
    say('연결하지 못했습니다: ' + String((e && e.message) || e));
    if (btn){ btn.disabled = false; btn.textContent = '로그인하고 계속'; }
  });
}

function openOnboardClass(linked){
  const cur = DEPTS.find(function(d){ return d.id === state.dept; }) || DEPTS[0];
  const deptOpts = DEPTS.map(function(d){
    return '<option value="' + d.id + '"' + (state.dept === d.id ? ' selected' : '') + '>' + esc(d.name) + '</option>';
  }).join('');
  const clsOpts = cur.groups.map(function(g){
    return '<optgroup label="' + esc(g.g) + '">'
      + g.cls.map(function(c){
          return '<option value="' + c + '"' + (state.cls === c ? ' selected' : '') + '>' + esc(c) + '</option>';
        }).join('')
      + '</optgroup>';
  }).join('');
  let trkOn = !!state.trackMerge;
  const acct = ACAD.creds;
  const html = obStepBar(3)
    + (acct && acct.username ? '<div class="msgline ok" style="padding:0 2px 8px">' + (linked ? '이 기기에 저장된 ' : '') + '학번 ' + esc(acct.username) + ' · 로그인 확인됨</div>' : '')
    + '<div style="font-size:13px;line-height:1.62;color:var(--v7ink);word-break:keep-all;padding:0 2px 10px">'
    + '학과와 반을 고르면 <b>홈 · 시간표 · 빈 강의실 · 호실 안내</b>가 내 기준으로 바뀝니다.'
    + (v28ClassChosen() ? '' : '<br>지금까지 보이던 시간표는 예시(' + esc(clsLabel()) + ')였어요.')
    + '</div>'
    + '<div class="form">'
    + '<div><label for="obDept">학과</label><select id="obDept">' + deptOpts + '</select></div>'
    + '<div><label for="obCls">학년 · 반</label><select id="obCls">' + clsOpts + '</select></div>'
    + '<div><label>트랙반 유무</label>'
    + '<div class="seg-line" id="obTrkSeg" style="padding-top:0">'
    + '<button type="button" data-obtrk="0"' + (trkOn ? '' : ' class="on"') + '>없음</button>'
    + '<button type="button" data-obtrk="1"' + (trkOn ? ' class="on"' : '') + '>있음</button>'
    + '</div></div>'
    + '<div id="obTrkWrap"' + (trkOn ? '' : ' hidden') + '><label for="obTrk">트랙반</label><select id="obTrk">' + obTrackOptions(null, false) + '</select></div>'
    + '</div>'
    + '<div class="btnrow" style="padding-top:12px">'
    + '<button class="pill dark" type="button" id="obClassSave" style="flex:1;height:44px;justify-content:center;font-size:14px">이 학과·반으로 시작하기</button>'
    + '</div>'
    + '<div class="btnrow" style="padding-top:6px">'
    + '<button class="pill" type="button" id="obClassSkip" style="flex:1;height:40px;justify-content:center;font-size:13px">학식·공지만 볼게요 (나중에 고르기)</button>'
    + '</div>'
    + '<div class="v7-note">기업맞춤형 트랙반(삼성 · LG 등)에 배정됐다면 <b>있음</b>을 골라 반을 선택하세요. 트랙반 수업이 내 시간표에 겹쳐 보입니다. 없으면 <b>없음</b> 그대로 두세요.</div>';
  openSheet('학과 · 반 선택', html);
  const ds = $('#obDept'), cs = $('#obCls');
  if (ds && cs) ds.addEventListener('change', function(){
    const d = DEPTS.find(function(x){ return x.id === ds.value; }) || DEPTS[0];
    cs.innerHTML = d.groups.map(function(g){
      return '<optgroup label="' + esc(g.g) + '">'
        + g.cls.map(function(c){ return '<option value="' + c + '">' + esc(c) + '</option>'; }).join('')
        + '</optgroup>';
    }).join('');
  });
  const seg = $('#obTrkSeg');
  if (seg) seg.querySelectorAll('[data-obtrk]').forEach(function(b){
    b.addEventListener('click', function(){
      trkOn = b.dataset.obtrk === '1';
      seg.querySelectorAll('[data-obtrk]').forEach(function(x){ x.classList.toggle('on', x === b); });
      const wrap = $('#obTrkWrap'); if (wrap) wrap.hidden = !trkOn;
    });
  });
  const sv = $('#obClassSave');
  if (sv) sv.addEventListener('click', function(){ obClassFinish(ds, cs, trkOn); });
  const skp = $('#obClassSkip');
  if (skp) skp.addEventListener('click', function(){
    store.set('yc_skip_class', true);
    closeSheet(); syncChip(); renderHome();
  });
}

function obClassFinish(ds, cs, trkOn){
  const dept = (ds && ds.value) || state.dept;
  const cls = (cs && cs.value) || state.cls;
  const sel = $('#obTrk');
  const trk = (trkOn && sel) ? String(sel.value || '') : '';
  state.dept = dept; state.cls = cls; state.trackMerge = trk;
  store.set('yc_dept', state.dept);
  store.set('yc_cls', state.cls);
  store.set('yc_track_merge_v6', state.trackMerge);
  store.set('yc_skip_class', false);
  closeSheet(); syncChip(); renderAll();
}
