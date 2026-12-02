/* js/features/rooms.js — 호실 안내(강의실·교수별 시간표)와 빈 강의실 찾기 */

/* ---------------- 호실 안내 (텍스트) ---------------- */
function roomList(){
  return Object.keys(ROOMS).map(function(code){ return Object.assign({ code:code }, ROOMS[code]); });
}

/* v23 — 호실을 쓰는 수업을 요일·교시·과목·담당교수까지 갖춘 행으로 만든다.
   자료는 2026-2학기 개설강좌목록(SSU1900E) TT_RAW + 트랙반 편성 TRACK_TT 그대로다. */
function roomSlots(code){
  const out = [];
  const add = function(o){ out.push(o); };
  Object.keys(TT_RAW).forEach(function(k){
    const dept = k.split(':')[0], cls = k.split(':')[1];
    TT_RAW[k].forEach(function(line){
      const p = line.split('|');
      if ((p[3] || '') !== code) return;
      const span = String(p[0]).split('-');
      add({ day:+span[0], start:+span[1], end:+span[2], name:p[1], prof:p[2] || '', room:p[3],
        where: deptName(dept).replace('공학과','').replace('학과','') + ' ' + cls });
    });
  });
  Object.keys(TRACK_TT).forEach(function(k){
    const t = TRACKS.find(function(x){ return x.id === k; }) || {};
    (TRACK_TT[k].blocks || []).forEach(function(line){
      const p = line.split('|');
      if ((p[4] || '') !== code) return;
      const span = String(p[1]).split('-');
      add({ day:+span[0], start:+span[1], end:+span[2], name:p[2], prof:p[3] || '', room:p[4],
        where: '트랙반 ' + (t.name || k) + ' ' + p[0] + '분반' });
    });
  });
  out.sort(function(a, b){ return a.day - b.day || a.start - b.start; });
  return out;
}

/* 교수별 이번 학기 강의 시간표 — 개설강좌 + 트랙반에서 교수명으로 모은다. */
function profSlots(name){
  if (!name) return { slots: [], notime: [] };
  const slots = [], notime = [];
  const deptOf = function(k){ const d = k.split(':')[0], c = k.split(':')[1]; return deptName(d).replace('공학과','').replace('학과','') + ' ' + c; };
  Object.keys(TT_RAW).forEach(function(k){
    TT_RAW[k].forEach(function(line){
      const p = line.split('|');
      if ((p[2] || '') !== name) return;
      const span = String(p[0]).split('-');
      slots.push({ day:+span[0], start:+span[1], end:+span[2], name:p[1], room:p[3] || '', where: deptOf(k) });
    });
  });
  Object.keys(TRACK_TT).forEach(function(k){
    const t = TRACKS.find(function(x){ return x.id === k; }) || {};
    (TRACK_TT[k].blocks || []).forEach(function(line){
      const p = line.split('|');
      if ((p[3] || '') !== name) return;
      const span = String(p[1]).split('-');
      slots.push({ day:+span[0], start:+span[1], end:+span[2], name:p[2], room:p[4] || '', where: '트랙반 ' + (t.name || k) + ' ' + p[0] + '분반' });
    });
    (TRACK_TT[k].notime || []).forEach(function(line){
      const p = line.split('|');
      if ((p[2] || '') !== name) return;
      notime.push({ name:p[0], where: '트랙반 ' + (t.name || k) + ' ' + p[1] + '분반' });
    });
  });
  slots.sort(function(a, b){ return a.day - b.day || a.start - b.start; });
  return { slots: slots, notime: notime };
}

function useOfRoom(code){
  return Array.from(new Set(roomSlots(code).map(function(x){
    return x.name + '·' + x.where;
  })));
}

function slotPeriodText(sl){ return dayName(sl.day) + ' ' + (sl.start === sl.end ? sl.start + '교시' : sl.start + '~' + sl.end + '교시'); }

function slotTimeText(sl){ return PERIODS[sl.start - 1][1] + '~' + PERIODS[sl.end - 1][2]; }

function slotRow(sl, withProf){
  return '<div data-slot="' + esc((sl.prof || '') + '|' + sl.name) + '" style="display:flex;gap:9px;align-items:flex-start;padding:9px 0;border-top:1px solid var(--v7line)">'
    + '<div style="min-width:74px"><div style="font-size:12px;font-weight:800;color:var(--head)">' + esc(slotPeriodText(sl)) + '</div>'
    + '<div style="font-size:11px;color:var(--v7sub);font-variant-numeric:tabular-nums">' + esc(slotTimeText(sl)) + '</div></div>'
    + '<div style="flex:1;min-width:0"><div style="font-size:13.5px;font-weight:700;word-break:keep-all">' + esc(ttSpaced(sl.name)) + '</div>'
    + '<div class="sub" style="word-break:keep-all">' + esc(sl.where || '') + (withProf ? (sl.prof ? ' · ' + esc(sl.prof) + ' 교수님' : ' · 교수 미표기') : '')
    + (sl.room ? ' · ' + esc(v7RoomText(sl.room)) : '') + '</div></div></div>';
}

function openRoomSheet(code){
  const r = roomOf(code);
  if (!r){
    openSheet(code || '호실', '<div class="empty">' + esc(code) + ' 호실은 아직 등록되어 있지 않습니다.<br><span class="sub">건물·층 정보는 학교 캠퍼스 안내를 확인하세요.</span></div>');
    return;
  }
  const slots = roomSlots(code);
  const profs = Array.from(new Set(slots.map(function(x){ return x.prof; }).filter(Boolean)));
  const body = '<dl class="dl">'
    + '<dt>건물</dt><dd>' + esc(r.b) + '</dd>'
    + '<dt>층</dt><dd>' + esc(r.f) + '</dd>'
    + '<dt>용도</dt><dd>' + esc(r.n) + '</dd>'
    + (slots.length ? '<dt>이번 학기</dt><dd>' + slots.length + '개 수업 · 교수 ' + profs.length + '명</dd>' : '')
    + '</dl>'
    + (slots.length
      ? '<div class="sect-h" style="padding:16px 0 6px"><h2>이 호실 시간표</h2><span class="sub">요일·교시·교수님</span></div><div class="card">'
        + slots.map(function(sl){ return slotRow(sl, true); }).join('') + '</div>'
        + '<div class="note" style="padding-top:8px">교수님 이름을 누르면 그 교수님의 이번 학기 전체 강의 시간표가 열립니다.</div>'
      : '<div class="note" style="padding:14px 0 0">2026-2학기 개설강좌에 이 호실을 쓰는 수업이 없습니다.</div>')
    + '<div class="note" style="padding:12px 0 0">' + esc(r.b) + ' ' + esc(r.f) + '에 있습니다.</div>';
  openSheet(code, body);
  $$('#sheetBody [data-slot]').forEach(function(node){
    node.addEventListener('click', function(){
      const name = node.dataset.slot.split('|')[0];
      if (!name) return;
      const p = CONTACTS.professors.find(function(x){ return x.n === name; });
      openProfSheet(p || { n:name, d:'', pos:'', tel:'', mail:'', int:'', club:'', note:'' });
    });
  });
}

function openBuildingSheet(bid){
  const b = BLD.find(x => x.bid === bid);
  if (!b) return;
  const rooms = roomList().filter(r => r.bid === bid);
  const floors = {};
  rooms.forEach(function(r){ const f = parseInt(r.f, 10); (floors[f] = floors[f] || []).push(r); });
  let body = '<p style="margin:0 0 12px;font-size:13px;line-height:1.65;color:var(--v7ink)">' + esc(b.desc) + '</p>'
    + '<dl class="dl" style="margin-bottom:12px"><dt>층수</dt><dd>' + b.fl + '층</dd>'
    + (bid === 'D3' ? '<dt>식당</dt><dd>1층 학생식당 · 조식 08:00 · 중식 11:30 · 석식 17:30 (금 석식 미운영)</dd>' : '')
    + (bid === 'D4' ? '<dt>편의점</dt><dd>1층 (GS25)</dd>' : '')
    + '</dl>';
  if (rooms.length){
    Object.keys(floors).sort((a, b2) => b2 - a).forEach(function(f){
      body += '<div class="row" style="flex-direction:column;gap:4px;align-items:stretch"><div style="font-size:11.5px;font-weight:800;color:var(--head)">' + f + '층</div>'
        + '<div class="sub">' + floors[f].map(function(r){ return r.code + ' ' + shortRoom(r.n); }).join(' · ') + '</div></div>';
    });
  } else {
    body += '<div class="note" style="padding:0 0 10px">이 건물의 층별 호실 정보는 등록되어 있지 않습니다.</div>';
  }
  openSheet(b.name, body);
}

/* v35 — 호실 검색도 입력창을 그대로 두고 결과 목록만 갱신한다(한글 IME 조합 유지). */
function campusRowsHTML(){
  const q = state.campusQ.trim();
  const BLD_OPTS = [['L','전자동(본관동)'],['A','강의동'],['MECH','기계실험동'],['I','산학협동관'],['S','특별강의동'],['DM','기계실습동(부속)']];
  let rows = roomList();
  if (state.campusBid !== 'all') rows = rows.filter(r => r.bid === state.campusBid);
  const qq = q.toUpperCase().replace(/\s+/g, '');
  if (qq) rows = rows.filter(r => r.code.toUpperCase().indexOf(qq) >= 0 || r.n.indexOf(q) >= 0 || r.b.indexOf(q) >= 0);
  rows.sort((a, b) => a.code.localeCompare(b.code));

  let html = '';
  if (qq || state.campusBid !== 'all'){
    const bname = state.campusBid === 'all' ? '' : ((BLD_OPTS.find(b => b[0] === state.campusBid) || [])[1] || '');
    html += '<div class="sect" style="padding-top:18px"><div class="sect-h"><h2>' + (qq ? '검색 결과 ' + rows.length + '건' : esc(bname) + ' 호실 ' + rows.length + '개') + '</h2></div><div class="card">';
    if (!rows.length){
      html += '<div class="empty">일치하는 호실이 없습니다.<br><span class="sub">L(전자동·기계실험동) · A(강의동) · I(산학협동관) · S(특별강의동) 코드로 검색해 보세요.</span></div>';
    }
    rows.slice(0, 20).forEach(function(r){
      html += '<div class="item" data-room="' + esc(r.code) + '">'
        + '<div><div class="t">' + esc(r.code) + ' · ' + esc(r.n) + '</div><div class="m">' + esc(r.b) + ' ' + esc(r.f) + '</div></div><div class="arr">›</div></div>';
    });
    html += '</div></div>';
  } else {
    html += '<div class="sect" style="padding-top:18px"><div class="sect-h"><h2>건물</h2><span class="sub">눌러서 층별 호실</span></div><div class="card">';
    BLD.forEach(function(b){
      const rooms = roomList().filter(r => r.bid === b.bid);
      html += '<div class="item" data-bld="' + b.bid + '">'
        + '<div><div class="t">' + esc(ttSpaced(b.name)) + '</div><div class="m">' + b.fl + '층 · ' + (rooms.length ? rooms.map(r => r.code).slice(0, 6).join(' · ') + (rooms.length > 6 ? ' 외' : '') : b.kind) + '</div></div><div class="arr">›</div></div>';
    });
    html += '</div></div>';

    html += '<div class="sect"><div class="sect-h"><h2>학과사무실 · 자주 찾는 곳</h2></div><div class="card">'
      + '<div class="item" data-room="L303"><div><div class="t">전기전자공학과 학과사무실</div><div class="m">전자동(본관동) 3층 · L303 · 055-751-2050</div></div><div class="arr">›</div></div>'
      + '<div class="item" data-room="L206"><div><div class="t">열유체실험실</div><div class="m">기계실험동 2층 · L206</div></div><div class="arr">›</div></div>'
      + '<div class="item" data-room="S194"><div><div class="t">원격강의실 4 (AI개론)</div><div class="m">특별강의동 1층 · S194</div></div><div class="arr">›</div></div>'
      + '</div></div>';
  }
  return html;
}

function campusRowsBind(scope){
  scope.querySelectorAll('[data-room]').forEach(function(b){ b.addEventListener('click', function(){ openRoomSheet(b.dataset.room); }); });
  scope.querySelectorAll('[data-bld]').forEach(function(b){ b.addEventListener('click', function(){ openBuildingSheet(b.dataset.bld); }); });
}

function campusPaintRows(){
  const box = $('#roomRows');
  if (!box) return null;
  box.innerHTML = campusRowsHTML();
  campusRowsBind(box);
  return box;
}

function renderCampus(){
  let html = '<div class="hero" style="padding-top:24px"><div class="kicker">호실 안내</div>'
    + '<div class="date-hero" style="padding-top:0"><div class="d" style="font-size:26px;letter-spacing:-.02em">건물 · 층 · 호실</div></div></div>'
    + '<div class="note" style="padding-top:6px">도면·사진 없이 건물명과 층수, 호실 용도로만 안내합니다.</div>';

  html += '<div class="search"><input id="roomQ" type="text" inputmode="text" autocomplete="off" placeholder="호실 검색 (예: L303, A405, L205)" value="' + esc(state.campusQ) + '" aria-label="호실 검색">'
    + '<button class="btn line sm" type="button" id="roomClear" style="height:40px">지움</button></div>';

  const BLD_OPTS = [['L','전자동(본관동)'],['A','강의동'],['MECH','기계실험동'],['I','산학협동관'],['S','특별강의동'],['DM','기계실습동(부속)']];
  html += '<div class="selector" style="padding-top:0"><select id="bldSel" aria-label="건물 필터">'
    + '<option value="all"' + (state.campusBid === 'all' ? ' selected' : '') + '>호실 건물 전체</option>'
    + BLD_OPTS.map(b => '<option value="' + b[0] + '"' + (state.campusBid === b[0] ? ' selected' : '') + '>' + b[1] + '</option>').join('')
    + '</select></div>';

  html += '<div id="roomRows"></div>';
  html += '<div class="note" style="padding-top:14px">호실 정보는 학교 캠퍼스 안내와 2026-2학기 개설강좌의 강의실 표기를 기준으로 정리했습니다.</div>';

  const el = $('#view-campus');
  el.innerHTML = html;

  const input = el.querySelector('#roomQ');
  input.addEventListener('compositionstart', function(){ state.campusComposing = true; });
  input.addEventListener('compositionend', function(){ state.campusComposing = false; state.campusQ = input.value; campusPaintRows(); });
  input.addEventListener('input', function(ev){
    if (ev.isComposing || state.campusComposing) return;
    state.campusQ = input.value;
    campusPaintRows();
  });
  el.querySelector('#roomClear').addEventListener('click', function(){
    state.campusQ = ''; input.value = ''; input.focus(); campusPaintRows();
  });
  el.querySelector('#bldSel').addEventListener('change', function(ev){ state.campusBid = ev.target.value; campusPaintRows(); });
  campusPaintRows();
}

/* ---------- 시작 시 연결 ---------- */
/* ============================================================
   v17 — 2차 피드백 시뮬레이션(v16 기준)에서 나온 요청 반영
   ① 빈 강의실 찾기   ② 교통·버스 안내   ③ 내 시험 D-day(직접 입력)
   ④ 허니봇에게 물어보기: 앱 안 정보(연락처·강의실·교시·트랙반·학사일정·내 시험)를 먼저 보여 준다
   모두 서버 없이 이 기기에서만 동작한다(시험 일정은 localStorage 'yc_exam_v17').
   ============================================================ */

/* ---------- ① 빈 강의실 찾기 ---------- */
const V17 = { freeDay: null, freePer: null, freeBld: 'all' };

let V17_USE = null;

/* 전 학과·전 반 개설강좌(TT_RAW)를 강의실 → 요일 → 교시 사용표로 모은다.
   'L109+D103'처럼 두 곳을 쓰는 수업은 둘 다 사용 중으로 본다. */
function v17RoomUse(){
  if (V17_USE) return V17_USE;
  const use = {};
  Object.keys(TT_RAW).forEach(function(k){
    (TT_RAW[k] || []).forEach(function(line){
      const b = parseBlock(line);
      if (!(b.day >= 1 && b.day <= 5) || !(b.start >= 1) || !(b.end >= b.start)) return;
      String(b.room || '').split('+').forEach(function(raw){
        const code = raw.trim();
        if (!code || /미정|온라인|원격/.test(code)) return;
        const d = (use[code] = use[code] || {});
        const s = (d[b.day] = d[b.day] || {});
        for (let p = b.start; p <= b.end; p++) s[p] = true;
      });
    });
  });
  V17_USE = use;
  return use;
}

function v17Building(code){
  const r = roomOf(code);
  if (r) return r.b;
  if (/^미래관/.test(code)) return '연암미래관';
  if (/^AI·DX/.test(code)) return 'AI·DX센터';
  return '기타';
}

/* 지금 기준 기본값: 평일 수업 시간이면 지금(또는 바로 다음) 교시, 아니면 다음 평일 1교시 */
function v17FreeDefault(now){
  const d = now || new Date();
  const dow = d.getDay();
  const min = d.getHours() * 60 + d.getMinutes();
  if (dow >= 1 && dow <= 5){
    for (let i = 0; i < PERIODS.length; i++){
      if (min < toMin(PERIODS[i][2])) return { day: dow, per: i + 1 };
    }
  }
  let nd = dow;
  for (let k = 1; k <= 7; k++){ nd = ((dow + k - 1) % 7) + 1; if (nd <= 5) break; }
  return { day: nd, per: 1 };
}

/* (요일, 교시)에 비어 있는 강의실 목록 — 수업이 한 번이라도 열리는 곳만 */
function v17FreeRooms(day, per){
  const use = v17RoomUse();
  const out = [];
  Object.keys(use).forEach(function(code){
    const slots = use[code][day] || {};
    if (slots[per]) return;
    let next = 0;
    for (let p = per + 1; p <= PERIODS.length; p++){ if (slots[p]){ next = p; break; } }
    let prev = 0;
    for (let p = per - 1; p >= 1; p--){ if (slots[p]){ prev = p; break; } }
    out.push({ code: code, bld: v17Building(code), room: roomOf(code), next: next, prev: prev,
               usedToday: Object.keys(slots).length });
  });
  out.sort(function(a, b){ return a.bld.localeCompare(b.bld, 'ko') || a.code.localeCompare(b.code); });
  return out;
}

function v17FreeUntil(r){
  if (!r.next) return '오늘 남은 수업 없음';
  return PERIODS[r.next - 1][1] + '(' + r.next + '교시)까지 비어 있음';
}

function v17FreeHTML(){
  const day = V17.freeDay, per = V17.freePer;
  const all = v17FreeRooms(day, per);
  const blds = [];
  all.forEach(function(r){ if (blds.indexOf(r.bld) < 0) blds.push(r.bld); });
  if (V17.freeBld !== 'all' && blds.indexOf(V17.freeBld) < 0) V17.freeBld = 'all';
  const list = V17.freeBld === 'all' ? all : all.filter(function(r){ return r.bld === V17.freeBld; });
  const DN = ['', '월', '화', '수', '목', '금'];
  let html = v411FreeExamHTML(day)
    + '<div class="v7-note" style="padding:0 0 10px">2026-2학기 개설강좌 시간표(전 학과 34개 반 + 전공심화 2개) 기준으로 수업이 없는 강의실입니다. 트랙반·보강·특강·시험은 반영되지 않아 실제와 다를 수 있고, 실습실은 잠겨 있을 수 있어요.</div>'
    + '<div class="seg" id="freeDaySeg" style="margin-bottom:8px">'
    + [1, 2, 3, 4, 5].map(function(d){ return '<button type="button" data-fday="' + d + '"' + (d === day ? ' class="on"' : '') + '>' + DN[d] + '</button>'; }).join('')
    + '</div>'
    + '<div class="selector" style="padding:0 0 8px"><select id="freePerSel" aria-label="교시">'
    + PERIODS.map(function(p, i){ return '<option value="' + (i + 1) + '"' + (i + 1 === per ? ' selected' : '') + '>' + esc(p[0] + ' · ' + p[1] + '~' + p[2]) + '</option>'; }).join('')
    + '</select></div>'
    + '<div class="seg-line" id="freeBldSeg" style="margin-bottom:10px">'
    + '<button type="button" data-fbld="all"' + (V17.freeBld === 'all' ? ' class="on"' : '') + '>전체 ' + all.length + '</button>'
    + blds.map(function(b){
        const n = all.filter(function(r){ return r.bld === b; }).length;
        return '<button type="button" data-fbld="' + esc(b) + '"' + (V17.freeBld === b ? ' class="on"' : '') + '>' + esc(b) + ' ' + n + '</button>';
      }).join('')
    + '</div>';
  html += '<div class="v7-h" style="padding:0 0 6px"><h2 style="font-size:14px">' + DN[day] + '요일 ' + per + '교시 빈 강의실 <span id="freeCount">' + list.length + '곳</span></h2></div>';
  if (!list.length){
    html += '<div class="v7-card"><div class="v7-empty">이 시간에는 비어 있는 강의실이 없어요. 다른 교시를 골라 보세요.</div></div>';
  } else {
    html += '<div class="v7-card" id="freeList"><div class="tl">'
      + list.map(function(r){
          const nm = r.room ? shortRoom(r.room.n) : '';
          return '<div class="tl-row" data-free="' + esc(r.code) + '"><div class="tm"><b>' + esc(r.code) + '</b></div>'
            + '<div class="ct"><div class="nm" style="font-size:13.5px">' + esc(nm || r.bld) + '</div>'
            + '<div class="rm">' + esc(r.bld + (r.room && r.room.f ? ' ' + r.room.f : '') + ' · ' + v17FreeUntil(r)) + '</div></div></div>';
        }).join('')
      + '</div></div>';
  }
  return html;
}

function openFreeRooms(){
  if (V17.freeDay == null){ const d0 = v17FreeDefault(); V17.freeDay = d0.day; V17.freePer = d0.per; }
  openSheet('빈 강의실 찾기', v17FreeHTML());
  v17FreeBind();
}

function v17FreeRerender(){
  const body = $('#sheetBody');
  if (!body) return;
  body.innerHTML = v17FreeHTML();
  v17FreeBind();
}

function v17FreeBind(){
  $$('#sheetBody [data-fday]').forEach(function(b){
    b.addEventListener('click', function(){ V17.freeDay = +b.dataset.fday; v17FreeRerender(); });
  });
  $$('#sheetBody [data-fbld]').forEach(function(b){
    b.addEventListener('click', function(){ V17.freeBld = b.dataset.fbld; v17FreeRerender(); });
  });
  const sel = $('#freePerSel');
  if (sel) sel.addEventListener('change', function(){ V17.freePer = +sel.value; v17FreeRerender(); });
}
