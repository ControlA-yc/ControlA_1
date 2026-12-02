/* js/features/certificates.js — 큐넷 자격증 일정 */

/* ---------- v23 ⑤ 큐넷 자격증 ---------- */
const CERT_STATE = { tab:'func' };

/* v24 — 사용자 "자격증도 표로 정리 / 회차별 날짜가 열이 맞지 않는다"
   원문 표기('1. 5.(화)~1. 8.(금)')를 열 폭에 맞게 '1.5(화)~1.8(금)'로 줄여
   회차·구분·접수·시험·발표 다섯 열이 세로로 반듯하게 서게 한다. */
function certDate(s){
  return String(s || '')
    .replace(/(\d+)\.\s*(\d+)\./g, '$1.$2')
    .replace(/\s*~\s*/g, '~')
    .replace(/\s+/g, ' ')
    .trim();
}

function certTableHTML(kind){
  const rows = kind === 'func' ? QNET.func2027 : QNET.ind2027;
  /* 발표 칸은 1차·2차 두 날짜를 두 줄로 나눠 열 폭 안에 넣는다 */
  const cell = function(v, split){
    let t = esc(certDate(v));
    if (split) t = t.replace(/\s*·\s*/g, '<br>');
    return '<td>' + t + '</td>';
  };
  let h = '<div class="cert-wrap"><table class="cert-tbl">'
    + '<colgroup><col class="c1"><col class="c2"><col class="c3"><col class="c4"><col class="c5"></colgroup>'
    + '<thead><tr><th scope="col">회차</th><th scope="col">구분</th><th scope="col">접수</th><th scope="col">시험</th><th scope="col">발표</th></tr></thead>'
    + '<tbody>'
    + rows.map(function(r){
        return '<tr data-certrow="' + kind + r.r + '">'
          + '<th class="r" rowspan="2" scope="rowgroup">' + r.r + '회</th>'
          + '<td class="k">필기</td>' + cell(r.apply) + cell(r.exam) + cell(r.pass, 1) + '</tr>'
          + '<tr class="k2"><td class="k">실기</td>' + cell(r.apply2) + cell(r.exam2) + cell(r.final, 1) + '</tr>';
      }).join('')
    + '</tbody></table></div>'
    + '<div class="cert-legend"><span><b>필기</b> 접수 → 시험 → 합격자 발표</span><span><b>실기</b> 접수 → 시험 → 최종 발표</span></div>';
  h += '<div class="v7-note" style="padding-top:6px">표의 날짜는 접수·시험이면 첫날~마지막 날, 발표면 1차·2차 발표일입니다(현지·중앙 채점에 따라 두 번 나뉘는 회차).</div>';
  if (kind === 'func') h += '<div class="v7-note" style="padding-top:4px">* 2회 필기 접수는 3. 18(목) 공단 창립기념일 제외.</div>';
  return h;
}

function certBodyHTML(){
  const t = CERT_STATE.tab;
  let h = '<div class="v7-note" style="padding:0 0 10px">큐넷 2027년도 국가기술자격검정 시행공고(' + esc(QNET.noticeNo) + ', ' + esc(QNET.noticeAt) + ') 원문에서 옮겼습니다. 확인 ' + esc(QNET.checkedAt) + '.</div>';
  /* 응시자격 */
  h += '<div class="sect-h" style="padding:0 0 6px"><h2>응시자격</h2><span class="sub">전기전자공학과 1학년 기준</span></div>'
    + '<div class="card" style="padding:2px 14px">'
    + '<dl class="dl" style="padding:6px 0">'
    + '<dt>기능사</dt><dd>' + esc(QNET.funcElig) + '</dd>'
    + '<dt>산업기사</dt><dd>아래 8가지 중 <b>하나</b>를 갖추면 됩니다.'
    + v36List([QNET.indElig[0], QNET.indElig[2]], 'tight')
    + '<details style="padding-top:6px"><summary style="cursor:pointer;font-size:12px;font-weight:700;color:var(--v7sub)">8가지 요건 모두 보기</summary>'
    + '<div style="padding-top:4px">' + QNET.indElig.map(function(x,i){ return (i+1) + ') ' + esc(x); }).join('<br>') + '</div></details></dd>'
    + '</dl>'
    + '<div class="v7-note" style="padding:2px 0 8px">' + esc(QNET.gradNote) + ' 기능사를 먼저 따고 실무 1년을 채우거나, 2학년을 마치고 졸업예정자가 되는 길이 있습니다. 관련학과 인정 여부는 큐넷 ‘응시자격 자가진단’에서 확인하세요.</div>'
    + '</div>';
  /* 2026 남은 일정 */
  h += '<div class="sect-h" style="padding:14px 0 6px"><h2>2026년 남은 발표</h2><span class="sub">큐넷 연간 일정</span></div>'
    + '<div class="card" style="padding:2px 14px">'
    + QNET.left2026.map(function(x){
        return '<div style="padding:8px 0;border-top:1px solid var(--v7line)">'
          + '<div style="font-size:12.5px;font-weight:700;line-height:1.4;word-break:keep-all">' + esc(x.t) + '</div>'
          + '<div class="sub" style="font-variant-numeric:tabular-nums">' + esc(x.d) + '</div></div>';
      }).join('')
    + '</div>';
  /* 2027 일정 */
  h += '<div class="sect-h" style="padding:14px 0 6px"><h2>2027년 시험일정</h2><span class="sub">' + (t === 'func' ? '기능사 4회' : '산업기사 3회') + '</span></div>'
    + '<div class="seg" style="margin-bottom:8px">'
    + '<button type="button" data-certtab="func" class="' + (t === 'func' ? 'on' : '') + '">기능사</button>'
    + '<button type="button" data-certtab="ind" class="' + (t === 'ind' ? 'on' : '') + '">산업기사</button>'
    + '</div>'
    + '<div id="certTable">' + certTableHTML(t) + '</div>'
    + '<div class="v7-note" style="padding-top:8px">' + esc(QNET.apply) + '</div>'
    + '<div class="v7-note" style="padding-top:4px">' + esc(QNET.outage) + '</div>'
    + '<div class="row" style="padding-top:10px;flex-wrap:wrap;gap:6px">'
    + '<a class="pill dark" href="' + esc(QNET.url) + '" target="_blank" rel="noopener">큐넷 공고 원문 ↗</a>'
    + '<a class="pill" href="' + esc(QNET.autoUrl) + '" target="_blank" rel="noopener">응시자격 자가진단 ↗</a></div>'
    + '<div class="v7-note" style="padding-top:8px">일정은 종목마다 시행 회차가 다릅니다(전기기능사·전기산업기사는 위 표의 회차 안에서 종목별 시행일을 확인). 원문 공고와 큐넷 회차별 안내가 우선합니다.</div>';
  return h;
}

function openCertSheet(){
  openSheet('자격증 · 큐넷', certBodyHTML());
  bindCert();
}

function bindCert(){
  $$('#sheetBody [data-certtab]').forEach(function(b){
    b.addEventListener('click', function(){
      CERT_STATE.tab = b.dataset.certtab;
      const body = $('#sheetBody');
      if (body) body.innerHTML = certBodyHTML();
      bindCert();
    });
  });
}
