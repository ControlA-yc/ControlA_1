/* js/features/timetable/track.js — 트랙반 안내·모집 일정·시간표 병합 */

/* ---------------- 트랙반 ----------------
   v41-5 — 모집 일정은 apply(공고 문구 그대로)와 함께 cycle(기준 기수)·applyFrom(접수 시작)·applyTo(전형 마지막 날)를
   데이터에 둔다. 화면의 마감 여부는 저장값이 아니라 오늘 날짜로 매번 계산하므로, 시간이 지나면 자동으로 '마감'이 된다. */
const TRACKS = [
  { id:'lgsp', name:'LG전자 스마트파크', corp:'LG전자', no:313, depts:'전기전자·스마트전기전자·기계·스마트기계',
    period:'2026.3 ~ 2026.12 (1년)', quota:'기계반·IT반 각 20명 (총 40명)',
    apply:['접수 2025.12.18 ~ 12.24','면접 2026.01.07 ~ 01.08','최종 발표 2026.01.09 또는 01.12'],
    cycle:'2026년 정기 모집 · 2025.12 접수', applyFrom:'2025-12-18', applyTo:'2026-01-12',
    cur:[{ sem:'1·2학기 공통', items:['LG전자 특화 과목 학기당 1과목 (생산/품질) — LG전자 실무 전문가 강의','도면 독해 및 활용, 금형 개론, 스마트팩토리, 캡스톤디자인','교양: 산업안전, 기업과 경영'] },
         { sem:'하계방학', items:['현장실습 (3학점)','LG전자 경영진·취업 특강, 공장 견학'] }],
    contact:'주임교수 김창근 055-751-2179 · 담당 손지민 055-751-2089',
    note:'안전/환경 자격증 보유자 우대. 생활가전 생산현장 인재 양성.' },
  { id:'lgsvc', name:'LG전자 서비스', corp:'LG전자', no:314, depts:'전기전자·스마트전기전자·기계·스마트기계',
    period:'주문식 교육 (여름방학 4주 현장실습)', quota:'—',
    apply:['지원자 모집 2026.05.06 ~ 05.31'],
    cycle:'2026년 정기 모집 · 2026.05 접수', applyFrom:'2026-05-06', applyTo:'2026-05-31',
    cur:[{ sem:'정규 교육', items:['LG전자 서비스 전문가 제품교육: 냉장고 · 세탁기 · 에어컨','의사소통과 문제해결 / 산업재해와 사전예방 / 서비스 경영'] },
         { sem:'여름방학', items:['기업체 현장실습 (4주)', '특강·현장견학·인성취업캠프'] }],
    contact:'주임교수 최여환 055-751-2177 · 담당 손지민 055-751-2089',
    note:'한국서비스 엔지니어 양성, 전국 지역 배치. 나머지 학점은 개인별 전공과목 이수.' },
  { id:'hem', name:'하이엠솔루텍', corp:'하이엠솔루텍', no:312, depts:'전기전자·스마트전기전자·기계·스마트기계',
    period:'2026년 2학기 트랙반 (정규 19학점 전담)', quota:'—',
    apply:['접수 2026.03.09 ~ 03.17','회사 설명회 03.12 13:30 (미래관 101호)','면접 2026.05 중','합격자 발표 2026.08.31'],
    cycle:'2026년 정기 모집 · 2026.03 접수', applyFrom:'2026-03-09', applyTo:'2026-08-31',
    cur:[{ sem:'정규 교육 (총 19학점)', items:['여름방학 현장실습 3학점 (유급)','고객응대 실무기초 3 · 산업재해와 사전예방 3','냉동공조기초 3 · 시스템에어컨 제어 3','시스템에어컨 제품실습 3 · 칠러 1'] }],
    contact:'주임교수 이상민 055-751-2188 · 담당 황소정 055-751-2083',
    note:"지원자격: 군필자 · '27년 2월 졸업예정자. 하이엠솔루텍 입사를 전제로 운영." },
  { id:'chem', name:'화공', corp:'LG화학', no:311, depts:'전기전자·스마트전기전자·기계·스마트기계',
    period:'1년 과정 · 2개반 30명 내외', quota:'IT공학부 15명 · 기계공학부 15명',
    apply:['접수 2026.01.12 ~ 01.22 14:00 (온라인)','면접 2026.01.27 ~ 01.28','최종발표 2026.01.29 10:00'],
    cycle:'2026년 정기 모집 · 2026.01 접수', applyFrom:'2026-01-12', applyTo:'2026-01-29',
    cur:[{ sem:'1학기 (12학점)', items:['석유화학개론 · 일반화학개론','산업안전일반 · 실무생산관리'] },
         { sem:'2학기 (9학점)', items:['공업화학기초 · 화공양론','산업보건환경'] }],
    contact:'주임교수 김용택 055-751-2186 · 담당 황효민 055-751-2086',
    note:'정유·석유화학·정밀화학 생산 현장 취업 목표. 위험물·산업안전 자격증 우대.' },
  { id:'mro', name:'첨단항공 MRO', corp:'KAI · KAEMS', no:308, depts:'전기전자·스마트전기전자·기계·스마트기계',
    period:'1년 과정', quota:'—',
    apply:['1차 추가모집 2026.01.26 ~ 02.03','합격자 발표 2026.02.05 (개별 문자)'],
    cycle:'2026년 정기 모집 · 2026.01 추가모집', applyFrom:'2026-01-26', applyTo:'2026-02-05',
    cur:[{ sem:'1학기', items:['항공우주와 드론의 이해 3','항공착륙장치 시스템 개론 3','항공 유압시스템 개론 3','항공 공조시스템 개론 3'] },
         { sem:'2학기', items:['AI-MRO 캡스톤 디자인 3','항공 판금재 수리 3','항공드론 기초 전기전자 3','항공드론 창의설계 3'] }],
    contact:'주임교수 김태한 055-751-2072 · 담당 김하영 055-751-2086',
    note:'A405 강의실이 첨단항공MRO 트랙 수업에 쓰입니다. 항공드론 마이크로 이수 장학금.' },
  { id:'airmfg', name:'첨단항공제조', corp:'항공우주 부품기업', no:310, depts:'전기전자·스마트전기전자·기계·스마트기계',
    period:'1학기/2학기 기초·응용 과정', quota:'—',
    apply:['2차 추가모집 2026.02.05 ~ 02.12 12:00','면접 02.12 13:00 · 합격발표 02.12 15:00'],
    cycle:'2026년 정기 모집 · 2026.02 추가모집', applyFrom:'2026-02-05', applyTo:'2026-02-12',
    cur:[{ sem:'1학기', items:['CATIA · 스마트항공모빌리티 개론','항공재료공학 · 생산관리실무'] },
         { sem:'2학기', items:['CATIA응용 · CAM응용','항공드론 시스템 구조 · 산업재해 및 사전예방','항공드론 창의설계 · AI융합 캡스톤디자인'] }],
    contact:'주임교수 박상태 055-751-2189 · 담당 김하영 055-751-2086',
    note:'KAI·한국세라믹기술원 전문가 강의, 항공산업기사 자격증 과정 운영.' },
  { id:'prod', name:'첨단생산기술', corp:'중견·중소 7개사 협약', no:309, depts:'전기전자·스마트전기전자·기계·스마트기계',
    period:'2학년 과정 (1·2학기 + 계절학기)', quota:'30명 · 트랙반 전원 장학금',
    apply:['1차 접수 2026.01.05 ~ 01.16','면접 추후 공지','최종발표 2026.01.30 예정'],
    cycle:'2026년 정기 모집 · 2026.01 접수', applyFrom:'2026-01-05', applyTo:'2026-01-30',
    cur:[{ sem:'1학기 (10학점)', items:['스마트 공장자동화 기초 3','스마트팩토리 전기기계설비 3','AI 캡스톤디자인 3','생산기술 진로 설계 1'] },
         { sem:'2학기 (9학점)', items:['로봇제어 및 실습 3','스마트공장자동화 응용 3','AI 융합 캡스톤디자인 3'] },
         { sem:'계절학기', items:['현장실습 3'] }],
    contact:'주임교수 정대성 055-751-2042 · 담당 손지민 055-751-2089',
    note:'협약업체: 신성델타·이엠텍·오성기전·삼현·행성사·태화기업·대영전자.' },
  { id:'lgas', name:'LGES 배터리 (캐나다)', corp:'LG에너지솔루션', no:307, depts:'전기전자·스마트전기전자·기계·스마트기계',
    period:'2·3학년 · 캐나다법인 해외 현장실습 90일', quota:'—',
    apply:['면접(온라인) 2026.01.29','합격자 발표 2026.01.30 ~ 01.31','비자용 건강검진 2026.02.02 ~ 02.06'],
    cycle:'2026년 정기 모집 · 2026.01 면접', applyFrom:'2026-01-29', applyTo:'2026-02-06',
    cur:[{ sem:'1학기 (15학점)', items:['배터리용어이해 3 · 이문화이해 2','리튬이차전지개론 2 · 리튬이차전지생산요소기술 2','PLC심화 3 · 생산및품질관리 4 · 센서활용 2'] },
         { sem:'2학기 (18학점)', items:['전극제조공정이해 2 · 전극제조설비실무 3','활성화제조공정이해 2 · 활성화제조설비실무 3','팩제조설비실무 3 · 조립제조공정이해 2 · 조립제조설비실무 3'] },
         { sem:'하계 계절학기', items:['배터리용어이해(3학점) · 2학기는 해외 현장실습'] }],
    contact:'주임교수 이쌍수 055-751-2078 · 담당 황소정 055-751-2083',
    note:'지원 자격 평점 3.0 이상, TOEIC 환산 800점 우대. PLC기초·응용을 모두 이수한 학생은 PLC심화 수강 불가.' },
  { id:'semi', name:'반도체', corp:'반도체 기업', no:306, depts:'전 학과',
    period:'1년 과정 (1학기 9학점 · 2학기 9학점)', quota:'25명 내외',
    apply:['접수 2026.01.12 ~ 01.16 (온라인)','면접(필요시) 2026.01.21 ~ 01.22','결과발표 2026.01.30'],
    cycle:'2026년 정기 모집 · 2026.01 접수', applyFrom:'2026-01-12', applyTo:'2026-01-30',
    cur:[{ sem:'1학기 (9학점)', items:['반도체 회로 기초','반도체 품질관리 기초','반도체 공정 기초'] },
         { sem:'2학기 (9학점)', items:['반도체 회로 응용','반도체 품질관리 응용','반도체 시스템 설계'] }],
    contact:'주임교수 조영재 055-751-2046 · 담당 김하영 055-751-2086',
    note:'반도체트랙반 전용강의실·취업동아리방 운영, 클린룸 유지관리자 등 자격증 과정.' },
  { id:'hvac', name:'HVAC (냉난방공조)', corp:'LG전자 협력기업', no:304, depts:'기계·스마트기계',
    period:"2026년 채용 연계 (모집 ~'26.06.12)", quota:'—',
    apply:['모집 ~ 2026.06.12','신청: 학교홈페이지 > 취업정보 > 트랙반 > HVAC트랙반'],
    cycle:'2026년 채용 연계 모집 · 2026.06 마감', applyFrom:'', applyTo:'2026-06-12',
    cur:[{ sem:'정규 교육', items:['필수: 냉동공조기초실무 3학점','연계: 3D CAD UG 3 · AutoCAD 3'] },
         { sem:'비정규', items:['현업 실무자 특강 · 산업체 현장 견학','공조냉동기능사/산업기사 과정'] }],
    contact:'주임교수 이승준 055-751-2063 · 담당 황소정 055-751-2083',
    note:'기계공학부(기계·스마트기계) 26년 졸업예정자·군필자 대상. 소정의 장학금 지급.' }
];

const TRACK_APPLY_HOW = [
  '지원 대상 학과·학년인지 확인합니다(아래 지원학과 참고).',
  '학교 홈페이지 → 취업정보 → 기업맞춤형트랙 게시판에서 해당 트랙 공고와 신청서를 확인합니다.',
  '모집 기간 안에 신청서·성적 등 요구 서류를 담당자에게 제출합니다.',
  '서류·면접 전형 후 합격자 발표는 개별 연락(문자·전화)으로 안내됩니다.',
  '일정·정원은 학기마다 바뀌므로 지원 전에 공고를 다시 확인하세요.'
];

/* ---------------- 트랙반 병합(v6) ----------------
   학과·반 시간표에 선택한 트랙반 시간표를 겹쳐서 한 주간 표로 보여 준다.
   선택값은 localStorage('yc_track_merge_v6')에 '트랙ID:분반'으로 저장된다. */
const TRACK_MERGE_LIST = (function(){
  const list = [];
  TRACKS.forEach(function(t){
    const d = TRACK_TT[t.id];
    if (!d || !d.blocks || !d.blocks.length) return;
    d.secs.forEach(function(s){ list.push({ key:t.id + ':' + s, id:t.id, sec:s, name:t.name }); });
  });
  return list;
})();

function trackMergeLabel(){
  const o = TRACK_MERGE_LIST.find(function(x){ return x.key === state.trackMerge; });
  return o ? o.name + ' ' + o.sec + '분반' : '';
}

function trackMergeBlocks(){
  if (!state.trackMerge) return [];
  const o = TRACK_MERGE_LIST.find(function(x){ return x.key === state.trackMerge; });
  if (!o) return [];
  const d = TRACK_TT[o.id];
  return d.blocks.filter(function(line){ return line.split('|')[0] === o.sec; }).map(function(line){
    const p = line.split('|'); const sp = p[1].split('-');
    return {
      day:+sp[0], start:+sp[1], end:+sp[2], span:(+sp[2] - +sp[1] + 1),
      name:p[2], prof:p[3] || '', room:p[4] || '', trk:true, added:false,
      trackId:o.id, trackSec:o.sec, trackName:o.name + ' ' + o.sec + '분반',
      id:'trk|' + o.id + '|' + o.sec + '|' + p[2]
    };
  });
}

function allBlocks(){
  return myBlocks().concat(trackMergeBlocks()).concat(persBlocks());
}

function isTrackCourse(id){ return String(id || '').indexOf('trk|') === 0; }

/* v41-5 — 모집 일정 상태: closed(전형 종료) · open(모집 중) · wait(모집 전) · unknown(일정 없음)
   applyTo 는 그 기수의 마지막 전형일(최종 발표·건강검진 포함)이라 이 날이 지나면 신청할 수 없다. */
function trackApplyState(t){
  const from = dateOnly(t && t.applyFrom);
  const to = dateOnly(t && t.applyTo);
  const today = todayStr();
  if (!to) return { state:'unknown', from:from, to:to, days:null };
  if (to < today) return { state:'closed', from:from, to:to, days:daysUntil(to) };
  if (from && from > today) return { state:'wait', from:from, to:to, days:daysUntil(from) };
  return { state:'open', from:from, to:to, days:daysUntil(to) };
}

function trackYmd(s){ const d = dateOnly(s); return d ? d.replace(/-/g, '.') : ''; }

function trackApplyStateText(t){
  const st = trackApplyState(t);
  const cy = t && t.cycle ? t.cycle : '정기 모집';
  if (st.state === 'closed'){
    return { state:st.state, badge:'마감', cls:'dd done',
      line:'지난 모집 일정(참고) — 새 공고가 나오면 갱신돼요',
      sub:cy + ' · 마지막 전형 ' + trackYmd(st.to) };
  }
  if (st.state === 'open'){
    return { state:st.state, badge:'모집 중', cls:'dd urgent',
      line:trackYmd(st.to) + '까지' + (st.days === 0 ? ' (오늘 마감)' : ' (D-' + st.days + ')'),
      sub:cy + (st.from ? ' · ' + trackYmd(st.from) + ' 시작' : '') };
  }
  if (st.state === 'wait'){
    return { state:st.state, badge:'모집 예정', cls:'dd',
      line:trackYmd(st.from) + ' 접수 시작' + (st.days === 0 ? ' (오늘)' : ' (D-' + st.days + ')'),
      sub:cy };
  }
  return { state:'unknown', badge:'일정 확인', cls:'dd',
    line:'모집 일정은 트랙 게시판 공고를 확인해 주세요', sub:cy };
}

/* 전체 트랙 요약 — '지난 일정이 다가오는 일정처럼' 보이지 않게 맨 위에서 한 줄로 알린다. */
function trackSummaryText(){
  const states = TRACKS.map(trackApplyState);
  const closed = states.filter(function(s){ return s.state === 'closed'; }).length;
  const open = states.filter(function(s){ return s.state === 'open' || s.state === 'wait'; }).length;
  if (!open && closed){
    const last = TRACKS.map(function(t){ return dateOnly(t.applyTo); }).filter(Boolean).sort().pop();
    return '지금은 ' + TRACKS.length + '개 트랙 모두 모집이 끝난 상태예요(가장 늦은 마감 ' + trackYmd(last) + '). 다음 기수 공고가 올라오면 이 화면도 갱신돼요.';
  }
  if (open) return '지금 모집 중·예정 ' + open + '개 · 마감 ' + closed + '개 — 트랙마다 상태를 확인해 주세요.';
  return '트랙 ' + TRACKS.length + '개의 모집 일정은 트랙 게시판 공고를 확인해 주세요.';
}

function renderTrack(){
  const t = TRACKS.find(x => x.id === state.trackId) || TRACKS[0];
  const d = TRACK_TT[t.id] || { secs:[], blocks:[], notime:[] };
  const secs = d.secs.length ? d.secs : [''];
  if (secs.indexOf(state.trackSec) < 0) state.trackSec = secs[0];
  const sec = state.trackSec;

  const all = d.blocks.map(function(line){
    const p = line.split('|'); const sp = p[1].split('-');
    return { sec:p[0], day:+sp[0], start:+sp[1], end:+sp[2], span:(+sp[2] - +sp[1] + 1),
             name:p[2], prof:p[3], room:p[4], added:false, id:'trk|' + p[2] + '|' + p[0] };
  });
  const shown = all.filter(function(e){ return e.sec === sec; });
  const maxP = Math.max(6, ...shown.map(function(e){ return e.end; }));

  let html = '<div class="tt-head"><div class="kicker">기업맞춤형 트랙반 · 2026-2학기 기준 · 마지막 확인 2026-11-27</div>'
    + '<h3>트랙반 안내</h3><div class="sub">트랙반은 2학년에 신청해 2·3학년(졸업학년)에 걸쳐 이수하는 과정이고, 주간 시간표는 개설강좌에 편성됩니다.</div></div>';

  html += '<div class="kwchips">'
    + TRACKS.map(x => '<button type="button" data-track="' + x.id + '" class="' + (x.id === t.id ? 'on' : '') + '">' + esc(ttSpaced(x.name)) + '</button>').join('')
    + '</div>';

  /* v41-5 — 지난 기수 일정을 다가오는 일정처럼 보이지 않게: 전체 요약 → 고른 트랙의 상태 배지 */
  const stx = trackApplyStateText(t);
  html += '<div class="trk-sum">' + esc(trackSummaryText()) + '</div>';

  html += '<div class="trk-head"><h3>' + esc(t.name) + '</h3><div class="org">' + esc(t.corp) + ' · 기업맞춤형 트랙반</div></div>';

  /* v41-5 — 모집 상태 자동 판별(마감 · 모집 중 · 모집 예정) */
  html += '<div class="trk-state">'
    + '<span class="' + stx.cls + '">' + esc(stx.badge) + '</span>'
    + '<div class="t">' + esc(stx.line) + '<div class="s">' + esc(stx.sub) + '</div></div></div>';

  /* v41-5 — 정기 모집 밖 추가·연장 공고 동선(공지 탭 · 뉴칼라인재) */
  html += '<div class="trk-ask"><div class="n">정기 모집 외 추가·연장 공고가 나올 수 있어요. 공지 탭과 뉴칼라인재를 함께 확인해 주세요.</div>'
    + '<div class="b"><button type="button" data-gonotice="취업">공지 탭 · 취업 공지</button>'
    + '<a href="https://ness.yc.ac.kr/" target="_blank" rel="noopener">뉴칼라인재</a></div></div>';

  /* 세부내용 */
  html += '<div class="trk-sec"><h4>세부내용</h4></div>'
    + '<div class="trk-meta">'
    + '<div class="mr"><b>지원학과</b><div>' + esc(t.depts) + '</div></div>'
    + '<div class="mr"><b>운영기간</b><div>' + esc(t.period) + '</div></div>'
    + '<div class="mr"><b>정원</b><div>' + esc(t.quota) + '</div></div>'
    + '<div class="mr"><b>문의처</b><div>' + esc(t.contact) + '</div></div>'
    + '</div>';

  /* 트랙반 시간표 */
  html += '<div class="trk-sec"><h4>트랙반 시간표</h4>'
    + '<div class="trk-src">2026-2학기 개설강좌목록(SSU1900E) ‘공통학과’ 트랙 전공 편성 · 2026-11-27 조회</div></div>';
  if (secs.length > 1){
    html += '<div class="kwchips secs">'
      + secs.map(s => '<button type="button" data-sec="' + esc(s) + '" class="' + (s === sec ? 'on' : '') + '">' + esc(s) + '분반</button>').join('')
      + '</div>';
  }
  if (!shown.length){
    html += '<div class="empty">주간 시간표가 편성되지 않은 트랙입니다.<br><span class="sub">'
      + (t.id === 'lgas' ? '캐나다 법인 해외 현장실습(90일)과 개별 협의 과목으로 운영됩니다.' : '현장실습·개별 협의 과목으로 운영됩니다.') + '</span></div>';
  } else {
    html += ttGridHTML(shown, maxP, false);
    html += '<div class="note">' + (secs.length > 1 ? '' : secs[0] + '분반 · ') + '요일·교시·강의실은 개설강좌 원본 그대로입니다.</div>';
  }

  /* 트랙 과목 목록 */
  if (shown.length){
    const byName = {};
    shown.forEach(function(e){ (byName[e.name] = byName[e.name] || []).push(e); });
    const list = Object.keys(byName).map(function(n){
      const bs = byName[n].sort((a, b) => a.day - b.day || a.start - b.start);
      return { name:n, bs:bs };
    }).sort((a, b) => a.bs[0].day - b.bs[0].day || a.bs[0].start - b.bs[0].start);
    html += '<div class="sect" style="padding-top:18px"><div class="sect-h"><h2>트랙 과목</h2><span class="sub">'
      + list.length + '과목 · ' + shown.length + '타임</span></div><div class="card">';
    list.forEach(function(c){
      html += '<div class="item"><div><div class="t">' + esc(ttSpaced(c.name)) + '</div><div class="m">'
        + c.bs.map(function(x){ return dayName(x.day) + ' ' + periodLabel(x) + ' ' + timeRange(x); }).join(' / ')
        + (c.bs[0].room ? ' · ' + esc(shortRoom(c.bs[0].room)) : '')
        + (c.bs[0].prof ? ' · ' + esc(c.bs[0].prof) : '') + '</div></div></div>';
    });
    html += '</div></div>';
  }

  /* 시간표 미편성 과목 */
  if (d.notime.length){
    html += '<div class="sect" style="padding-top:16px"><div class="sect-h"><h2>시간표 미편성 과목</h2><span class="sub">현장·개별 운영</span></div><div class="card">';
    d.notime.forEach(function(line){
      const p = line.split('|');
      html += '<div class="item"><div><div class="t">' + esc(p[0]) + '</div><div class="m">'
        + esc(p[1]) + '분반' + (p[2] ? ' · ' + esc(p[2]) : '') + ' · 요일·교시 미편성</div></div></div>';
    });
    html += '</div><div class="note">개설강좌에 요일·교시 없이 등록된 과목(해외·현장실습, 개별 협의)이라 주간 시간표에 표시되지 않습니다.</div></div>';
  }

  /* 정규 교육과정 */
  html += '<div class="trk-sec"><h4>정규 교육과정</h4></div><div style="padding:0 18px">';
  t.cur.forEach(function(c){
    html += '<div class="trk-sem"><b>' + esc(c.sem) + '</b><ul>' + c.items.map(i => '<li>' + esc(i) + '</li>').join('') + '</ul></div>';
  });
  html += '</div>';

  if (t.note){
    html += '<div class="trk-sec"><h4>특전 · 비고</h4></div><div style="padding:0 18px 4px"><div class="sub" style="font-size:12.5px;color:var(--v7ink)">' + esc(t.note) + '</div></div>';
  }

  /* 신청법 — v41-5: 모집 일정에 기수·마감 상태를 함께 붙이고, 마감이면 게시판(새 공고)을 앞세운다 */
  const closed = stx.state === 'closed';
  html += '<div class="trk-sec"><h4>신청 방법</h4></div>'
    + '<div class="trk-meta">'
    + '<div class="mr"><b>모집 일정</b><div>'
    + '<div class="trk-apply-h"><span class="' + stx.cls + '">' + esc(stx.badge) + '</span><span class="cy">' + esc(t.cycle || '정기 모집') + '</span></div>'
    + t.apply.map(a => esc(a)).join('<br>')
    + (closed ? '<div class="trk-apply-note">지난 모집 일정이라 지금은 신청할 수 없어요. 새 기수 공고는 트랙 게시판·공지에 올라옵니다.</div>' : '')
    + '</div></div>'
    + '</div>'
    + '<ol class="trk-how">' + TRACK_APPLY_HOW.map(s => '<li>' + esc(s) + '</li>').join('') + '</ol>'
    + '<div style="display:flex;gap:7px;padding:14px 18px 0">'
    + (closed
      ? '<a class="btn block" style="flex:1" href="https://www.yc.ac.kr/job/track.do" target="_blank" rel="noopener">트랙 게시판에서 새 공고 보기</a>'
        + '<a class="btn line block" style="flex:1" href="https://www.yc.ac.kr/job/track.do?mode=view&articleNo=' + t.no + '" target="_blank" rel="noopener">지난 공고 보기</a>'
      : '<a class="btn block" style="flex:1" href="https://www.yc.ac.kr/job/track.do?mode=view&articleNo=' + t.no + '" target="_blank" rel="noopener">트랙반 공고 바로가기</a>'
        + '<a class="btn line block" style="flex:1" href="https://www.yc.ac.kr/job/track.do" target="_blank" rel="noopener">트랙 게시판</a>')
    + '</div>'
    + '<div class="note">트랙반은 2학년에 신청해 2·3학년에 걸쳐 이수하는 과정이고, 위 시간표는 2026-2학기 개설강좌목록에 실제 편성된 분반입니다. 확정 전 일정·정원은 학기마다 바뀌므로 지원 전에 공고를 다시 확인하세요.</div>';

  const el = $('#view-track');
  el.innerHTML = html;
  el.querySelectorAll('[data-track]').forEach(function(b){
    b.addEventListener('click', function(){ state.trackId = b.dataset.track; state.trackSec = ''; renderTrack(); window.scrollTo({ top:0 }); });
  });
  el.querySelectorAll('[data-sec]').forEach(function(b){
    b.addEventListener('click', function(){ state.trackSec = b.dataset.sec; renderTrack(); });
  });
  /* v41-5 — 공지 탭(취업 공지)으로 이동 */
  el.querySelectorAll('[data-gonotice]').forEach(function(b){
    b.addEventListener('click', function(){
      state.noticeCat = b.dataset.gonotice || '취업';
      state.noticeQ = ''; state.noticeKw = false;
      go('notice');
    });
  });
}
