/* js/features/contacts.js — 연락처(교수·학과사무실·부서)와 교수별 개설강좌 */

/* ============================================================
   연락처 (v6) — 교수님 45 · 학과사무실 6 · 사업단·부서 19
   데이터: refs/contacts_2026.json (학교 공식 홈페이지 수집, 2026-11-27)
   전화는 tel:, 이메일은 mailto:, 옆의 복사 버튼은 클립보드로 바로 복사한다.
   ============================================================ */
/* 교수별 2026-2학기 개설강좌(개설강좌목록 SSU1900E + 트랙반 편성에서 교수명으로 묶음)
   홈페이지에 담당과목이 없어 앱의 실제 시간표 데이터로 만든다. */
const PROF_COURSES = (function(){
  const map = {};
  const push = function(prof, course){
    if (!prof || !course) return;
    if (!map[prof]) map[prof] = [];
    if (map[prof].indexOf(course) < 0) map[prof].push(course);
  };
  Object.keys(TT_RAW).forEach(function(k){
    TT_RAW[k].forEach(function(line){ const p = line.split('|'); push(p[2], p[1]); });
  });
  Object.keys(TRACK_TT).forEach(function(k){
    (TRACK_TT[k].blocks || []).forEach(function(line){ const p = line.split('|'); push(p[3], p[2]); });
  });
  return map;
})();

function profCourses(name){ return PROF_COURSES[name] || []; }

function telDigits(s){
  const m = String(s || '').match(/0\d{1,2}-\d{3,4}-\d{4}/);
  return m ? m[0].replace(/[^0-9]/g, '') : String(s || '').replace(/[^0-9]/g, '');
}

function telHref(s){ return 'tel:' + telDigits(s); }

function mailHref(s){ return 'mailto:' + String(s || '').trim(); }

function ctActs(phone, mail){
  let h = '<div class="act">';
  if (phone) h += '<a class="mini amber" href="' + esc(telHref(phone)) + '">전화</a>';
  if (mail) h += '<a class="mini" href="' + esc(mailHref(mail)) + '">메일</a>';
  const cp = phone || mail || '';
  if (cp) h += '<button class="mini" type="button" data-copy="' + esc(cp) + '">복사</button>';
  return h + '</div>';
}

function ctDeptList(){
  const seen = [];
  CONTACTS.professors.forEach(function(p){ if (p.d && seen.indexOf(p.d) < 0) seen.push(p.d); });
  return seen;
}

function ctHit(text, q){
  if (!q) return true;
  return String(text || '').toLowerCase().indexOf(q.toLowerCase()) >= 0;
}

/* v35 — 검색창은 그대로 두고 '결과 목록'만 다시 그린다.
   예전에는 글자 하나마다 #ctQ 입력창 자체를 innerHTML 로 갈아 끼워, iOS 한글 IME 조합이 끊겨
   '김태수'가 'ㄱㅣㅁㅌㅐㄱㅅㅜ'로 남았다. 입력창 DOM 을 유지하면 조합이 이어진다. */
function ctRowsHTML(){
  const q = state.ctQ.trim();
  const tab = state.ctTab;
  let html = '';
  let rows = [];
  if (tab === 'prof'){
    rows = CONTACTS.professors.filter(function(p){
      if (state.ctDept !== '전체' && p.d !== state.ctDept) return false;
      return ctHit([p.n, p.d, p.pos, p.role, p.int, p.club, p.mail, p.mail2, p.tel, profCourses(p.n).join(' ')].join(' '), q);
    });
    html += '<div class="sect" style="padding-top:16px"><div class="sect-h"><h2>교수님</h2><span class="sub">' + rows.length + '명</span></div><div class="card">';
    if (!rows.length) html += '<div class="empty">조건에 맞는 교수님이 없습니다.</div>';
    rows.forEach(function(p, i){
      html += '<div class="ct" data-ct-prof="' + esc(p.n + '|' + p.d) + '">'
        + '<div class="who"><div class="nm">' + esc(p.n) + '<span class="pos">' + esc(p.pos || '') + (p.role ? ' · ' + esc(p.role) : '') + '</span></div>'
        + '<div class="ln">' + esc(p.d) + '</div>'
        + '<div class="ln">' + (p.tel ? '<b>' + esc(p.tel) + '</b>' : '전화 미공개') + (p.mail ? ' · ' + esc(p.mail) : '') + '</div>'
        + (profCourses(p.n).length ? '<div class="ln">과목 ' + esc(profCourses(p.n).slice(0, 3).join(' · ')) + (profCourses(p.n).length > 3 ? ' 외' : '') + '</div>' : '')
        + (p.int ? '<div class="ln">' + esc(p.int) + '</div>' : '')
        + '</div>' + ctActs(p.tel, p.mail) + '</div>';
    });
    html += '</div><div class="note">연구실 호실과 담당과목은 홈페이지에 공개되어 있지 않습니다. 보직·직급은 수집 시점 기준입니다.</div></div>';
  }

  if (tab === 'office'){
    rows = CONTACTS.offices.filter(function(o){
      return ctHit([o.n, o.office, o.bld, o.room, o.phones.join(' '), o.mail].join(' '), q);
    });
    html += '<div class="sect" style="padding-top:16px"><div class="sect-h"><h2>학과사무실</h2><span class="sub">' + rows.length + '곳</span></div><div class="card">';
    if (!rows.length) html += '<div class="empty">조건에 맞는 학과사무실이 없습니다.</div>';
    rows.forEach(function(o){
      const first = o.phones[0] || '';
      html += '<div class="ct" data-ct-office="' + esc(o.office || o.n) + '">'
        + '<div class="who"><div class="nm">' + esc(o.n) + '</div>'
        + '<div class="ln">' + (o.bld || o.room ? esc([o.bld, o.room].filter(Boolean).join(' ')) : '호실 미표기') + '</div>'
        + '<div class="ln">' + (first ? '<b>' + esc(first) + '</b>' : '전화 미표기') + (o.mail ? ' · ' + esc(o.mail) : '') + '</div>'
        + '</div>' + ctActs(first, o.mail) + '</div>';
    });
    html += '</div><div class="note">전화번호 옆 괄호는 담당 업무입니다. 기계·스마트기계·스마트SW 학과사무실은 홈페이지에 호실이 표기되어 있지 않습니다.</div></div>';
  }

  if (tab === 'org'){
    rows = CONTACTS.orgs.filter(function(o){
      return ctHit([o.n, o.alias.join(' '), o.cat, o.team, o.primary, o.phones.join(' '), o.mails.join(' '),
        o.duties.map(function(d){ return d.task; }).join(' '), o.staff.map(function(s){ return s.n + ' ' + s.duty; }).join(' ')].join(' '), q);
    });
    html += '<div class="sect" style="padding-top:16px"><div class="sect-h"><h2>사업단 · 행정 부서</h2><span class="sub">' + rows.length + '곳</span></div><div class="card">';
    if (!rows.length) html += '<div class="empty">조건에 맞는 부서가 없습니다.</div>';
    rows.forEach(function(o){
      const mail = (o.mails && o.mails[0]) || '';
      html += '<div class="ct" data-ct-org="' + esc(o.id) + '">'
        + '<div class="who"><div class="nm">' + esc(o.n) + '<span class="pos">' + esc(o.cat || '') + '</span></div>'
        + (o.team ? '<div class="ln">' + esc(o.team) + '</div>' : '')
        + '<div class="ln">' + (o.primary ? '<b>' + esc(o.primary) + '</b>' : '전화 미표기') + (mail ? ' · ' + esc(mail) : '') + '</div>'
        + '</div>' + ctActs(o.primary, mail) + '</div>';
    });
    html += '</div><div class="note">AID사업단은 공식 명칭이 <b>AID전환중점전문대학지원사업단</b>(055-751-2126)이고, AI·DX센터(055-751-2140~2146)는 다른 조직입니다. 둘 다 넣었습니다.</div></div>';
  }
  return html;
}

function ctRowsBind(scope){
  scope.querySelectorAll('[data-copy]').forEach(function(b){
    b.addEventListener('click', function(ev){ ev.stopPropagation(); copyText(b.dataset.copy, b); });
  });
  scope.querySelectorAll('[data-ct-prof]').forEach(function(row){
    row.addEventListener('click', function(ev){
      if (ev.target.closest('.act')) return;
      const parts = row.dataset.ctProf.split('|');
      const p = CONTACTS.professors.find(function(x){ return x.n === parts[0] && x.d === parts[1]; });
      if (p) openProfSheet(p);
    });
  });
  scope.querySelectorAll('[data-ct-office]').forEach(function(row){
    row.addEventListener('click', function(ev){
      if (ev.target.closest('.act')) return;
      const o = CONTACTS.offices.find(function(x){ return (x.office || x.n) === row.dataset.ctOffice; });
      if (o) openOfficeSheet(o);
    });
  });
  scope.querySelectorAll('[data-ct-org]').forEach(function(row){
    row.addEventListener('click', function(ev){
      if (ev.target.closest('.act')) return;
      const o = CONTACTS.orgs.find(function(x){ return x.id === row.dataset.ctOrg; });
      if (o) openOrgSheet(o);
    });
  });
}

function ctPaintRows(){
  const box = $('#ctRows');
  if (!box) return null;
  box.innerHTML = ctRowsHTML();
  ctRowsBind(box);
  return box;
}

function renderContacts(){
  const tab = state.ctTab;
  let shell = '<div class="tt-head" style="padding-top:24px"><div class="kicker">연락처</div><h3>교수님 · 학과사무실 · 사업단</h3>'
    + '<div class="sub">학교 공식 홈페이지에서 2026-11-27 수집한 값입니다. 전화·이메일을 누르면 바로 연결되고, 복사를 누르면 번호가 복사됩니다.</div></div>';

  /* 학교 대표 */
  shell += '<div class="sect" style="padding-top:16px"><div class="sect-h"><h2>학교</h2><span class="sub">대표</span></div>'
    + '<div class="card" style="padding-top:6px">'
    + '<div class="ct"><div class="who"><div class="nm">' + esc(CONTACTS.school.name) + '</div>'
    + '<div class="ln">' + esc(CONTACTS.school.addr) + '</div>'
    + '<div class="ln">대표 <b>' + esc(CONTACTS.school.tel) + '</b> · 교환 ' + esc(CONTACTS.school.sw) + '</div>'
    + '<div class="ln">경비실 ' + esc(CONTACTS.school.guard) + ' · 팩스 ' + esc(CONTACTS.school.fax) + '</div>'
    + '<div class="ln">' + esc(CONTACTS.school.hours) + '</div></div>'
    + ctActs(CONTACTS.school.tel, '') + '</div></div></div>';

  /* 탭 */
  shell += '<div class="tabs" style="margin-top:14px">'
    + [['prof', '교수님 ' + CONTACTS.professors.length], ['office', '학과사무실 ' + CONTACTS.offices.length], ['org', '사업단·부서 ' + CONTACTS.orgs.length]]
        .map(function(t){ return '<button type="button" data-cttab="' + t[0] + '" class="' + (tab === t[0] ? 'on' : '') + '">' + t[1] + '</button>'; }).join('')
    + '</div>';

  shell += '<div class="search"><input id="ctQ" type="search" autocomplete="off" placeholder="' + (tab === 'prof' ? '이름·학과·과목·관심분야 검색' : (tab === 'office' ? '학과·사무실 검색' : '사업단·부서·업무 검색')) + '" value="' + esc(state.ctQ) + '" aria-label="연락처 검색"></div>';

  if (tab === 'prof'){
    shell += '<div class="selector" style="padding-top:8px"><select id="ctDept" aria-label="학과 필터">'
      + ['전체'].concat(ctDeptList()).map(function(d){ return '<option value="' + esc(d) + '"' + (state.ctDept === d ? ' selected' : '') + '>' + (d === '전체' ? '학과 전체' : esc(d)) + '</option>'; }).join('')
      + '</select></div>';
  }

  shell += '<div id="ctRows"></div>';

  shell += '<div class="note" style="padding:16px 18px 6px">출처: ' + esc(CONTACTS.meta.source) + ' (' + esc(CONTACTS.meta.collected) + ' 수집). 값이 바뀌면 학교 홈페이지 전화번호 안내를 확인하세요.</div>';

  const el = $('#view-contacts');
  el.innerHTML = shell;

  el.querySelectorAll('[data-cttab]').forEach(function(b){ b.addEventListener('click', function(){ state.ctTab = b.dataset.cttab; state.ctQ = ''; renderContacts(); }); });
  const qi = el.querySelector('#ctQ');
  qi.addEventListener('compositionstart', function(){ state.ctComposing = true; });
  qi.addEventListener('compositionend', function(){ state.ctComposing = false; state.ctQ = qi.value; ctPaintRows(); });
  qi.addEventListener('input', function(ev){
    /* 조합 중에는 목록을 다시 그리지 않는다 — 조합 중 리페인트가 IME 를 방해하는 기기가 있다. */
    if (ev.isComposing || state.ctComposing) return;
    state.ctQ = qi.value;
    ctPaintRows();
  });
  const ds = el.querySelector('#ctDept');
  if (ds) ds.addEventListener('change', function(){ state.ctDept = ds.value; ctPaintRows(); });
  /* 학교 대표 카드의 복사 버튼 */
  ctRowsBind(el);
  ctPaintRows();
}

function ctLine(label, value){
  return value ? '<dt>' + esc(label) + '</dt><dd>' + esc(value) + '</dd>' : '';
}

function openProfSheet(p){
  let body = '<div style="font-size:17px;font-weight:800;color:var(--head)">' + esc(p.n) + '</div>'
    + '<div class="sub" style="margin:4px 0 12px">' + esc(p.d) + ' · ' + esc(p.pos || '') + (p.role ? ' · ' + esc(p.role) : '') + '</div>'
    + '<dl class="dl">'
    + ctLine('전화', p.tel)
    + ctLine('이메일', p.mail)
    + ctLine('보조 이메일', p.mail2)
    + ctLine('2026-2학기 과목', profCourses(p.n).join(' · '))
    + ctLine('관심분야', p.int)
    + ctLine('전공동아리', p.club)
    + ctLine('비고', p.note)
    + '</dl>'
    + (function(){
        const t = profSlots(p.n);
        if (!t.slots.length && !t.notime.length){
          return '<div class="sect-h" style="padding:16px 0 6px"><h2>이번 학기 강의 시간표</h2></div>'
            + '<div class="card"><div class="v7-empty">시간표 데이터 미등록<br><span class="sub">2026-2학기 개설강좌목록·트랙반 편성에 이 교수님 강의가 없습니다.</span></div></div>';
        }
        return '<div class="sect-h" style="padding:16px 0 6px"><h2>이번 학기 강의 시간표</h2><span class="sub">'
          + t.slots.length + '타임' + (t.notime.length ? ' · 미편성 ' + t.notime.length : '') + '</span></div><div class="card">'
          + t.slots.map(function(sl){ return slotRow(sl, false); }).join('')
          + '</div>'
          + (t.notime.length ? '<div class="note" style="padding-top:8px">요일·교시 없이 편성된 트랙 과목: '
            + t.notime.map(function(x){ return esc(ttSpaced(x.name)) + ' (' + esc(x.where) + ')'; }).join(' · ') + '</div>' : '')
          + '<div class="note" style="padding-top:6px">2026-2학기 개설강좌목록(SSU1900E)과 트랙반 편성에서 교수명으로 모은 값입니다. 보강·특강·현장실습은 들어 있지 않습니다.</div>';
      })()
    + '<div style="display:flex;gap:6px;margin-top:14px;flex-wrap:wrap">';
  if (p.tel) body += '<a class="btn sm" href="' + esc(telHref(p.tel)) + '">전화 걸기</a>';
  if (p.mail) body += '<a class="btn sm line" href="' + esc(mailHref(p.mail)) + '">메일 쓰기</a>';
  body += '</div>';
  openSheet('교수님', body);
}

function openOfficeSheet(o){
  let body = '<div style="font-size:16px;font-weight:800;color:var(--head)">' + esc(o.office || o.n) + '</div>'
    + '<div class="sub" style="margin:4px 0 12px">' + esc(o.n) + (o.bld || o.room ? ' · ' + esc([o.bld, o.room].filter(Boolean).join(' ')) : '') + '</div>';
  if (o.phones.length){
    body += '<div class="sect-h" style="padding:0 0 4px"><h2>전화</h2></div><div class="card">';
    o.phones.forEach(function(ph){
      body += '<div class="row"><div style="font-size:13px">' + esc(ph) + '</div><a class="btn sm line" href="' + esc(telHref(ph)) + '">전화</a></div>';
    });
    body += '</div>';
  }
  body += '<dl class="dl" style="margin-top:12px">'
    + ctLine('팩스', o.fax)
    + ctLine('이메일', o.mail)
    + ctLine('운영시간', o.hours)
    + ctLine('비고', o.note)
    + '</dl>';
  body += '<div style="display:flex;gap:6px;margin-top:14px;flex-wrap:wrap">';
  if (o.home) body += '<a class="btn sm line" href="' + esc(o.home) + '" target="_blank" rel="noopener">학과 홈페이지</a>';
  if (o.phones[0]) body += '<button class="btn sm line" type="button" id="ctCopyFirst">번호 복사</button>';
  body += '</div>';
  openSheet('학과사무실', body);
  const cp = $('#ctCopyFirst'); if (cp) cp.addEventListener('click', function(){ copyText(o.phones[0], cp); });
}

function openOrgSheet(o){
  let body = '<div style="font-size:16px;font-weight:800;color:var(--head);line-height:1.4">' + esc(o.n) + '</div>'
    + '<div class="sub" style="margin:4px 0 10px">' + esc(o.cat || '') + (o.team ? ' · ' + esc(o.team) : '') + '</div>';
  if (o.head && (o.head.n || o.head.tel)){
    body += '<div class="card"><div class="row"><div><div style="font-size:13px;font-weight:700">' + esc(o.head.t || '담당') + ' ' + esc(o.head.n || '')
      + '</div><div class="sub">' + esc(o.head.tel || '') + (o.head.mail ? ' · ' + esc(o.head.mail) : '') + '</div></div>'
      + (o.head.tel ? '<a class="btn sm line" href="' + esc(telHref(o.head.tel)) + '">전화</a>' : '') + '</div></div>';
  }
  if (o.duties && o.duties.length){
    body += '<div class="sect-h" style="padding:14px 0 4px"><h2>업무별 연락처</h2></div><div class="card">';
    o.duties.forEach(function(d){
      body += '<div class="row"><div><div style="font-size:12.5px;font-weight:600">' + esc(d.task) + '</div>'
        + '<div class="sub">' + esc(d.tel || '') + '</div></div>'
        + (d.tel ? '<a class="btn sm line" href="' + esc(telHref(d.tel)) + '">전화</a>' : '') + '</div>';
    });
    body += '</div>';
  }
  if (o.staff && o.staff.length){
    body += '<div class="sect-h" style="padding:14px 0 4px"><h2>구성원</h2></div><div class="card">';
    o.staff.forEach(function(s){
      body += '<div class="row"><div><div style="font-size:12.5px;font-weight:600">' + esc(s.n) + (s.pos ? ' <span class="sub">' + esc(s.pos) + '</span>' : '') + '</div>'
        + '<div class="sub">' + esc(s.duty || '') + (s.tel ? ' · ' + esc(s.tel) : '') + (s.mail ? ' · ' + esc(s.mail) : '') + '</div></div>'
        + (s.tel ? '<a class="btn sm line" href="' + esc(telHref(s.tel)) + '">전화</a>' : '') + '</div>';
    });
    body += '</div>';
  }
  body += '<dl class="dl" style="margin-top:12px">'
    + ctLine('위치', o.loc)
    + ctLine('대표 전화', o.primary)
    + ctLine('추가 전화', (o.phones || []).join(' / '))
    + ctLine('이메일', (o.mails || []).join(' / '))
    + ctLine('비고', o.note)
    + '</dl>';
  body += '<div style="display:flex;gap:6px;margin-top:14px;flex-wrap:wrap">';
  if (o.primary) body += '<a class="btn sm" href="' + esc(telHref(o.primary)) + '">전화 걸기</a>';
  if (o.mails && o.mails[0]) body += '<a class="btn sm line" href="' + esc(mailHref(o.mails[0])) + '">메일 쓰기</a>';
  body += '</div>';
  openSheet('사업단 · 부서', body);
}
