/* js/features/ask.js — 허니봇에게 물어보기(AI 질문 시트·인기 검색어·앱 안 정보 먼저) */

/* C-3 — AI 질문 시트 */
const ASK = { q: '', busy: false, answer: '', sources: [], model: null, cached: false, found: null, err: '' };

const ASK_CHIPS = ['기숙사·통학 버스 문의처?', '트랙반 지원 시기?', '성적 이의신청 일정?', '학식 시간?'];

function askSheetHTML(){
  let html = '<div class="v7-note" style="padding:0 0 10px">학교 공식 공지·안내에 있는 내용만 답합니다. AI 답변은 참고용이니 아래 출처를 꼭 확인해 주세요.</div>'
    + '<div class="v7-card" style="padding:13px 15px">'
    + '<div class="askform"><input id="askQ" type="search" placeholder="예: 기숙사 사무실 전화번호?" value="' + esc(ASK.q || '') + '" aria-label="허니봇에게 질문">'
    + '<button class="pill dark" type="button" id="askGo">' + (ASK.busy ? '찾는 중…' : '물어보기') + '</button></div>'
    + '<div style="padding:12px 0 0"><div style="font-size:11.5px;font-weight:800;letter-spacing:.02em;color:var(--v7sub)">인기 검색어 Top 5</div>'
    + '<div id="askPop" style="padding-top:6px">' + askPopHTML() + '</div></div>'
    + '<div class="kwchips" style="padding:10px 0 0;flex-wrap:wrap">'
    + ASK_CHIPS.map(function(c){ return '<button type="button" class="kw" data-askq="' + esc(c) + '">' + esc(c) + '</button>'; }).join('')
    + '</div></div>'
    + '<div id="askOut" style="padding-top:10px">' + askOutHTML() + '</div>';
  return html;
}

function askOutHTMLCore(){
  if (ASK.busy){
    return '<div class="v7-card"><div class="v7-empty">학교 공식 공지·안내에서 근거를 찾고 있습니다…</div></div>';
  }
  if (ASK.err){
    return '<div class="v7-card" style="padding:14px 15px"><div class="ask-k warn">답변을 받지 못했습니다</div>'
      + '<div class="v7-note" style="padding:0">' + esc(ASK.err) + '</div></div>';
  }
  if (ASK.found === null) return '';

  const src = ASK.sources || [];
  const srcHtml = src.length
    ? '<div class="v7-card" style="padding:4px 15px"><div class="ask-k" style="padding-top:10px">' + (ASK.found ? '출처 ' : '참고 링크 ') + src.length + '개</div>'
      + src.map(function(s, i){
          return '<a class="asrc" href="' + esc(s.url) + '" target="_blank" rel="noopener">'
            + '<span class="asrc-n">' + (i + 1) + '</span>'
            + '<span class="asrc-ct"><span class="asrc-t">' + esc(s.title) + '</span>'
            + '<span class="asrc-s">' + esc((s.kind === 'notice' ? '학교 공지' : '학교 공식 안내') + (s.checkedAt ? ' · ' + s.checkedAt : '')) + '</span>'
            + '<span class="asrc-q">' + esc(String(s.snippet || '').slice(0, 140)) + '</span></span></a>';
        }).join('')
      + '</div>'
    : '';

  const head = ASK.found
    ? '<div class="ask-k">' + (ASK.model ? 'AI 요약 · 출처 확인 필수' : '공식 자료 원문') + (ASK.cached ? ' · 저장된 답변' : '') + '</div>'
    : '<div class="ask-k warn">공식 안내에서 찾지 못했습니다</div>';

  /* v22 D-1 — 본문이 빈 대신 첨부만 있는 공지 */
  const missAtt = src.filter(function(s){ return s.bodyMissing; })[0];
  const attHtml = missAtt
    ? '<div style="padding-top:10px"><div class="v7-note" style="padding:0 0 6px">기간·방법은 첨부파일에 있어요</div>'
      + '<a class="pill" href="' + esc(missAtt.url) + '" target="_blank" rel="noopener">공지 열기</a></div>'
    : '';
  /* v22 D-4 — 운영 시간을 물었는데 근거에 시간이 없을 때 */
  const hoursQ = /몇\s*시|운영\s*시간|영업\s*시간|개관|폐관|마감\s*시간/.test(ASK.q || '');
  const srcHasTime = /\d{1,2}:\d{2}|\d{1,2}\s*시/.test(src.map(function(s){ return (s.title || '') + ' ' + (s.snippet || ''); }).join(' '));
  const hoursHtml = (hoursQ && !srcHasTime && ASK.found)
    ? '<div class="v7-note" style="padding:0 0 8px;color:var(--v7ink);font-weight:700">운영 시간은 공식 안내에 없어요</div>'
    : '';
  return '<div class="v7-card" style="padding:14px 15px">' + head + hoursHtml
    + '<div class="ask-a">' + esc(ASK.answer || '') + '</div>' + attHtml
    + '<div class="v7-note" style="padding-top:9px">' + (ASK.model
        ? 'Cloudflare Workers AI가 위 출처만 보고 만든 요약입니다. 날짜·전화번호는 출처에서 다시 확인하세요.'
        : '학교 공식 공지·안내에서 찾은 문장을 그대로 보여 줍니다.') + '</div>'
    + '</div>' + srcHtml
    + (ASK.found ? '' : '<div class="v7-note" style="padding:10px 2px 0">질문을 바꾸거나 담당 부서에 직접 문의해 주세요. 예: ' + esc(askFallbackContact(ASK.q)) + '</div>');
}

/* v22 D-3 — 못 찾았을 때는 질문 주제에 맞는 부서 번호만 안내한다(CONTACTS·OFFICIAL_DOCS 값) */
function askFallbackContact(q){
  const s = String(q || '');
  if (/휴학|복학|성적|학적|수강|졸업|증명|휴강|보강|학사/.test(s)) return '교무처 교무팀 055-751-2013·2014';
  if (/장학|국가근로|학자금|등록금/.test(s)) return '장학지원팀 055-751-2181~2';
  if (/기숙사|생활관|입사/.test(s)) return '학생생활관 055-751-2032';
  return '기숙사 055-751-2032 · 학과사무실 055-751-2050';
}

/* v22 A-1 — 내 시간표 답을 보여 준 경우: 서버 AI 요약은 감추고 공식 원문 출처만 접어 둔다 */
function askSourcesOnlyHTML(){
  if (ASK.busy || ASK.found === null) return '';
  if (ASK.err) return '<div class="v7-note" style="padding:8px 2px 0">' + esc(ASK.err) + '</div>';
  const src = ASK.sources || [];
  if (!src.length) return '';
  return '<details class="v7-card" style="padding:11px 15px;margin-top:10px"><summary style="cursor:pointer;font-size:12.5px;font-weight:700;color:var(--v7sub)">공식 원문 출처 ' + src.length + '개</summary>'
    + '<div style="padding-top:8px">'
    + src.map(function(s, i){
        return '<a class="asrc" href="' + esc(s.url) + '" target="_blank" rel="noopener">'
          + '<span class="asrc-n">' + (i + 1) + '</span>'
          + '<span class="asrc-ct"><span class="asrc-t">' + esc(s.title) + '</span>'
          + '<span class="asrc-s">' + esc((s.kind === 'notice' ? '학교 공지' : '학교 공식 안내') + (s.checkedAt ? ' · ' + s.checkedAt : '')) + '</span>'
          + '<span class="asrc-q">' + esc(String(s.snippet || '').slice(0, 140)) + '</span></span></a>';
      }).join('')
    + '</div><div class="v7-note" style="padding-top:6px">내 시간표를 먼저 보여 드렸어요. 서버 요약은 표시하지 않습니다.</div></details>';
}

function renderAskOut(){
  const out = $('#askOut');
  if (out) out.innerHTML = askOutHTML();
  v17AskBind();
  const go = $('#askGo');
  if (go) go.textContent = ASK.busy ? '찾는 중…' : '물어보기';
}

async function askRun(q){
  q = String(q || '').trim();
  if (!q || ASK.busy) return;
  ASK.q = q; ASK.busy = true; ASK.err = ''; ASK.answer = ''; ASK.sources = []; ASK.found = null; ASK.model = null;
  ASK.local = askLocalHits(q);      /* v17 — 앱 안 정보는 서버 답을 기다리지 않고 먼저 보여 준다 */
  renderAskOut();
  try {
    const res = await fetch(HONEY_API + '/api/ask', {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ q: q, device: askDeviceId() })
    });
    const d = await res.json().catch(function(){ return { ok: false, error: 'bad_response' }; });
    if (!d.ok){
      ASK.err = d.message || (d.error === 'rate_limited' ? '오늘 질문 한도를 넘었습니다. 내일 다시 이용해 주세요.' : '답변을 받지 못했습니다.');
    } else {
      ASK.answer = d.answer || '';
      ASK.sources = d.sources || [];
      ASK.model = d.model || null;
      ASK.found = d.found !== false;
      ASK.cached = !!d.cached;
    }
  } catch (e){
    ASK.err = '서버에 연결하지 못했습니다. 잠시 뒤 다시 시도해 주세요.';
  }
  ASK.busy = false;
  renderAskOut();
}

function openAskSheet(q){
  ASK.q = q || ''; ASK.busy = false; ASK.err = ''; ASK.answer = ''; ASK.sources = []; ASK.found = null; ASK.model = null; ASK.cached = false; ASK.local = [];
  openSheet('허니봇에게 물어보기', askSheetHTML());
  const go = $('#askGo');
  if (go) go.addEventListener('click', function(){ askRun(($('#askQ') || {}).value || ''); });
  const input = $('#askQ');
  if (input) input.addEventListener('keydown', function(ev){ if (ev.key === 'Enter'){ ev.preventDefault(); askRun(input.value); } });
  $$('#sheetBody [data-askq]').forEach(function(b){
    b.addEventListener('click', function(){
      const i2 = $('#askQ'); if (i2) i2.value = b.dataset.askq;
      askRun(b.dataset.askq);
    });
  });
  bindAskPop();
  askPopLoad();
  if (q) askRun(q);
}

/* v41-1 — 기기 식별값: 앱이 처음 한 번 만든 임의 ID를 localStorage 에 두고 질문과 함께 보낸다.
   서버는 이 값을 SHA-256 해시로만 쓰고 원문을 저장하지 않는다(같은 기기 중복 집계 방지용). */
function askDeviceId(){
  try{
    const k = 'yc.device.v1';
    let v = localStorage.getItem(k) || '';
    if (!/^d1[0-9a-f]{32}$/.test(v)){
      const a = new Uint8Array(16);
      if (self.crypto && self.crypto.getRandomValues) self.crypto.getRandomValues(a);
      else for (let i = 0; i < 16; i++) a[i] = Math.floor(Math.random() * 256);
      v = 'd1' + Array.prototype.map.call(a, function(b){ return ('0' + b.toString(16)).slice(-2); }).join('');
      localStorage.setItem(k, v);
    }
    return v;
  }catch(e){ return ''; }
}

/* v23 — 허니봇 인기 검색어 Top 5 (v41-1 — 서버가 서로 다른 3명 이상이 물은 질문만 내려준다) */
const ASK_POP = { items:null, busy:false, at:'' };

const ASK_POP_FALLBACK = ['기말고사 일정?', '기숙사 사무실 전화번호?', '학식 시간?', '트랙반 지원 시기?', '성적 이의신청 일정?'];

function askPopItems(){
  return (ASK_POP.items && ASK_POP.items.length) ? ASK_POP.items : ASK_POP_FALLBACK.map(function(q, i){ return { q:q, count:null, rank:i + 1 }; });
}

function askPopHTML(){
  const items = askPopItems();
  return '<div class="card" style="padding:2px 12px">'
    + items.slice(0, 5).map(function(x, i){
        return '<div data-askq="' + esc(x.q) + '" role="button" tabindex="0" style="display:flex;align-items:center;gap:9px;padding:9px 0;border-top:' + (i ? '1px solid var(--v7line)' : '0') + ';cursor:pointer">'
          + '<span style="min-width:20px;height:20px;border-radius:6px;background:' + (i < 3 ? 'var(--solid)' : 'var(--s3)') + ';color:' + (i < 3 ? '#fff' : 'var(--v7sub)') + ';font-size:11.5px;font-weight:800;display:inline-flex;align-items:center;justify-content:center">' + (i + 1) + '</span>'
          + '<span style="flex:1;min-width:0;font-size:13px;font-weight:600;word-break:keep-all">' + esc(x.q) + '</span>'
          + '<span style="color:var(--v7muted);font-size:14px">›</span></div>';
      }).join('')
    + '</div>'
    + '<div class="v7-note" style="padding-top:6px">' + (ASK_POP.items ? '요즘 학우들이 많이 물어본 질문이에요.' : '아직 서로 다른 3명 이상이 물어본 질문이 없어 기본 질문을 보여 드려요.') + '</div>';
}

function askPopLoad(){
  if (ASK_POP.busy || (ASK_POP.items && ASK_POP.items.length)) return;
  ASK_POP.busy = true;
  fetch(HONEY_API + '/api/ask/popular', { cache: 'no-store' })
    .then(function(r){ return r.json(); })
    .then(function(d){
      ASK_POP.busy = false;
      if (d && d.ok && d.items && d.items.length){ ASK_POP.items = d.items; ASK_POP.at = d.updatedAt || ''; }
      const box = document.getElementById('askPop');
      if (box) box.innerHTML = askPopHTML();
      bindAskPop();
    })
    .catch(function(){ ASK_POP.busy = false; });
}

function bindAskPop(){
  $$('#askPop [data-askq]').forEach(function(el){
    const go2 = function(){ const i2 = $('#askQ'); if (i2) i2.value = el.dataset.askq; askRun(el.dataset.askq); };
    el.addEventListener('click', go2);
    el.addEventListener('keydown', function(ev){ if (ev.key === 'Enter' || ev.key === ' '){ ev.preventDefault(); go2(); } });
  });
}

/* ---------- ④ 허니봇에게 물어보기: 앱 안 정보 먼저 ---------- */
function v17Norm(s){ return String(s || '').toLowerCase().replace(/\s+/g, ''); }

function askLocalHits(q){
  const raw = String(q || '').trim();
  const nq = v17Norm(raw);
  if (nq.length < 2) return [];
  const hits = [];
  const add = function(h){ if (hits.length < 5 && !hits.some(function(x){ return x.title === h.title; })) hits.push(h); };
  const src = typeof CONTACTS !== 'undefined' ? CONTACTS : null;
  /* 어느 부서에나 붙는 흔한 말은 검색어에서 뺀다(오탐 방지) */
  const STOP = ['교수', '교수님', '학교', '지원', '신청', '시기', '일정', '문의', '전화', '번호', '전화번호', '어디', '어디야', '언제',
                '시간', '몇시', '업무', '담당', '연락', '연락처', '방법', '알려', '알려줘', '사무', '사무실', '학과', '센터'];
  const words = raw.split(/[\s?·,./!]+/).map(v17Norm).filter(function(w){ return w.length >= 2 && STOP.indexOf(w) < 0; });
  const wordHit = function(text){
    const t = v17Norm(text);
    return words.some(function(w){ return t.indexOf(w) >= 0 || (w.length >= 3 && STOP.indexOf(w.slice(0, 2)) < 0 && t.indexOf(w.slice(0, 2)) >= 0); });
  };

  /* v22 — 내 시간표 과목: 질문에 과목명이 있으면 맨 위에 '내 시간표' 카드(공백·대소문자 무시) */
  const ttGroups = {};
  myBlocks().forEach(function(b){
    const nm = String(b.name || '').trim();
    if (!nm) return;
    const key = v17Norm(nm);
    if (key.length < 2 || nq.indexOf(key) < 0) return;
    const gkey = key + '|' + v17Norm(b.prof || '');
    if (!ttGroups[gkey]) ttGroups[gkey] = { name:nm, prof:b.prof || '', blocks:[] };
    ttGroups[gkey].blocks.push(b);
  });
  Object.keys(ttGroups).forEach(function(k){
    const g = ttGroups[k];
    g.blocks.sort(function(a, b){ return a.day - b.day || a.start - b.start; });
    const line = g.blocks.map(function(b){
      const r = roomOf(b.room);
      const room = b.room
        ? b.room + (r ? ' ' + String(r.b || '').replace(/\s*\(.*$/, '') + ' ' + shortRoom(r.n) : '')
        : '강의실 미표기';
      return dayName(b.day) + ' ' + periodLabel(b) + ' ' + timeRange(b) + ' · ' + room;
    }).join(' / ') + (g.prof ? ' · ' + g.prof : '');
    add({ kind:'내 시간표', title:g.name, line:line, src:'내 시간표(' + clsLabel() + ' · 2026-2학기)', tt:true });
  });

  /* 강의실 코드: L205, a305 … */
  (raw.toUpperCase().match(/\b[A-Z]{1,2}\d{3}\b/g) || []).forEach(function(code){
    const r = roomOf(code);
    if (r) add({ kind: '강의실', title: code + ' · ' + shortRoom(r.n), line: r.b + ' ' + r.f, src: '앱 호실 안내' });
  });
  /* 교시 시간: "4교시 몇 시" */
  (raw.match(/(\d{1,2})\s*교시/g) || []).forEach(function(m){
    const n = +m.replace(/\D/g, '');
    if (n >= 1 && n <= PERIODS.length) add({ kind: '교시', title: n + '교시', line: PERIODS[n - 1][1] + '~' + PERIODS[n - 1][2], src: '앱 시간표 교시표' });
  });
  if (src){
    /* 교수 이름 */
    (src.professors || []).forEach(function(p){
      if (p.n && nq.indexOf(v17Norm(p.n)) >= 0){
        add({ kind: '교수', title: p.n + ' ' + (p.pos || '') + ' · ' + (p.d || ''),
              line: [p.tel, p.mail].filter(Boolean).join(' · ') || '연락처 미공개', tel: p.tel || '', src: '앱 연락처(학교 홈페이지 ' + ((src.meta || {}).collected || '') + ' 수집)' });
      }
    });
    /* 부서·사업단 이름/별칭, 담당 업무 */
    (src.orgs || []).forEach(function(o){
      const names = [o.n].concat(o.alias || []).map(v17Norm).filter(Boolean);
      const byName = names.some(function(nm){ return nq.indexOf(nm) >= 0 || words.some(function(w){ return nm.indexOf(w) >= 0 && w.length >= 3; }); });
      const duty = (o.duties || []).find(function(d){ return wordHit(d.task); });
      if (byName || duty){
        add({ kind: '부서', title: o.n + (duty ? ' · ' + duty.task : ''), line: (duty ? duty.tel : o.primary) || '', tel: String((duty ? duty.tel : o.primary) || '').replace(/[^\d-~].*$/, ''),
              src: '앱 연락처(학교 홈페이지 ' + ((src.meta || {}).collected || '') + ' 수집)' });
      }
    });
    (src.offices || []).forEach(function(o){
      if (nq.indexOf(v17Norm(o.n).replace(/\(.*$/, '')) >= 0 || (/학과사무실|과사/.test(raw) && v17Norm(o.n).indexOf(v17Norm(clsLabel()).slice(0, 4)) === 0)){
        add({ kind: '학과', title: o.office, line: (o.phones || []).slice(0, 2).join(' · '), tel: String((o.phones || [])[0] || '').split(' ')[0], src: '앱 연락처' });
      }
    });
  }
  /* 트랙반: 회사·트랙 이름이 있으면 그 트랙, '트랙'만 있으면 트랙반 안내 화면으로 */
  const tHits = TRACKS.filter(function(t){ return nq.indexOf(v17Norm(t.corp)) >= 0 || nq.indexOf(v17Norm(t.name)) >= 0; });
  tHits.forEach(function(t){
    /* v41-5 — 지난 기수 모집 일정을 현재 일정처럼 보여 주지 않는다 */
    const tst = trackApplyStateText(t);
    const mark = tst.state === 'closed' ? '지난 모집(마감) · ' : (tst.state === 'open' ? '모집 중 · ' : (tst.state === 'wait' ? '모집 예정 · ' : ''));
    add({ kind: '트랙반', title: t.name, line: mark + (t.apply || []).slice(0, 1).join('') + (t.contact ? ' · ' + t.contact : ''), src: '앱 트랙반 안내(2026-2학기 기준)' });
  });
  if (/트랙/.test(raw) && !tHits.length){
    add({ kind: '트랙반', title: '기업맞춤형 트랙반 안내 보기', line: '트랙 ' + TRACKS.length + '개의 정원·모집 일정·실제 시간표', src: '앱 트랙반 안내(2026-2학기 기준)', act: 'track' });
  }
  if (/학식|식단|밥|조식|중식|석식/.test(raw)){
    add({ kind: '학식', title: '학식 화면 보기', line: '오늘 메뉴와 조식·중식·석식 운영 시간', src: '아워홈 밀케어(진주연암점)', act: 'meal' });
  }
  /* 교통·빈 강의실은 앱 안 화면으로 바로 보낸다 */
  if (/버스|통학|교통|진주역|터미널/.test(raw)){
    add({ kind: '교통', title: '버스 노선 · 진주시 버스정보', line: '진주역 131번 · 고속버스터미널 132·121·21·27번 · 진주시 버스정보 링크', src: '학교 찾아오시는 길(' + V17_BUS.checkedAt + ' 확인)', act: 'bus' });
  }
  if (/빈\s*(강의실|교실|방)|공부할\s*(곳|데)|자습/.test(raw)){
    add({ kind: '빈 강의실', title: '지금 비어 있는 강의실 보기', line: '지금 수업이 없는 강의실을 시간표로 찾아 드려요', src: '2026-2학기 개설강좌 시간표', act: 'free' });
  }
  /* 학사일정 */
  ACADEMIC.forEach(function(a){
    const key = v17Norm(a.t);
    if (nq.indexOf(key) >= 0 || (key.length >= 4 && words_has(nq, key))){
      add({ kind: '학사일정', title: a.t, line: String(a.d || '').replace(/-/g, '.'), src: '앱 학사일정(' + (a.src || '학사일정') + ' · ' + (a.checked || '') + ' 확인)' });
    }
  });
  /* 내 시험 D-day */
  if (/시험|기말|중간/.test(raw)){
    const up = v17ExamUpcoming();
    up.slice(0, 3).forEach(function(e){
      const n = daysUntil(e.date);
      add({ kind: '내 시험', title: e.name + ' ' + (n === 0 ? 'D-day' : 'D-' + n), line: v17ExamWhen(e),
        src: e.official ? '공지 ' + EXAM_2026_2.meta.no + ' 시험 시간표(' + EXAM_2026_2.meta.checked + ' 확인)' : '내가 넣은 시험 일정(이 기기)', act: 'exam' });
    });
    if (!up.length && /기말|시험/.test(raw)){
      const per = acadExamPeriod();
      add({ kind: '내 시험', title: '시험 날짜 넣고 D-day 보기',
        line: per ? '학교 기말고사 ' + acadRangeText(per.d) + ' · 과목별 날짜를 넣어 두세요' : '학교 기말고사 일정은 아직 앱에 없어요. 교수님 공지 날짜를 과목별로 넣어 두세요.',
        src: per ? '학사일정(' + per.checked + ' 확인)' : '이 기기에만 저장', act: 'exam' });
    }
  }
  return hits;
}

function words_has(nq, key){
  /* "성적 이의신청" ↔ "중간고사 성적열람 및 이의신청" 처럼 핵심어 4글자 이상이 겹치면 맞는 것으로 본다 */
  for (let i = 0; i + 4 <= key.length; i++){ if (nq.indexOf(key.slice(i, i + 4)) >= 0) return true; }
  return false;
}

function askLocalHTML(){
  const hits = ASK.local || [];
  if (!hits.length) return '';
  return '<div class="v7-card" style="padding:4px 15px;margin-bottom:10px" id="askLocal"><div class="ask-k" style="padding-top:10px">앱에 있는 정보 ' + hits.length + '개</div>'
    + hits.map(function(h, i){
        const tel = /^0\d{1,2}-\d{3,4}-\d{4}$/.test(h.tel || '') ? h.tel : '';
        const line = tel ? '<a href="tel:' + esc(tel) + '">' + esc(h.line) + '</a>' : esc(h.line);
        const inner = '<span class="asrc-n">' + (i + 1) + '</span>'
          + '<span class="asrc-ct"><span class="asrc-t">' + esc(h.kind) + ' · ' + esc(h.title) + (h.act ? ' ›' : '') + '</span>'
          + '<span class="asrc-q">' + line + '</span>'
          + '<span class="asrc-s">' + esc(h.src) + '</span></span>';
        return h.act
          ? '<button type="button" class="asrc" data-askact="' + esc(h.act) + '" style="width:100%;text-align:left;background:none;border:0;border-bottom:1px solid var(--v7line);font:inherit;cursor:pointer">' + inner + '</button>'
          : '<div class="asrc" style="cursor:default">' + inner + '</div>';
      }).join('')
    + '</div>';
}

/* v16 askOutHTML 을 askOutHTMLCore 로 이름을 바꾸고, 앞에 앱 안 정보를 붙인다 */
function askOutHTML(){
  const ttHit = (ASK.local || []).some(function(h){ return h.kind === '내 시간표'; });
  if (ttHit) return askLocalHTML() + askSourcesOnlyHTML();
  return askLocalHTML() + askOutHTMLCore();
}

function v17AskBind(){
  $$('#askOut [data-askact]').forEach(function(b){
    b.addEventListener('click', function(){
      const a = b.dataset.askact;
      if (a === 'bus') openBusInfo();
      else if (a === 'free') openFreeRooms();
      else if (a === 'exam') openExamSheet();
      else if (a === 'track' || a === 'meal'){ closeSheet(); go(a); }
    });
  });
}
