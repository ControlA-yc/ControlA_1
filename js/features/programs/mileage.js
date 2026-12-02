/* js/features/programs/mileage.js — 내 경력 마일리지 카드·학과/학년 순위 */

/* v18 — E-3: 내 마일리지 현황 카드(비교과 탭 맨 위). 값은 누를 때만 뉴칼라에서 가져온다(동시접속 1개). */
function v7MileageTile(label, value, sub){
  return '<div style="flex:1 1 calc(50% - 4px);min-width:0;border:1px solid var(--v7line);border-radius:10px;padding:9px 10px;background:var(--card)">'
    + '<div style="font-size:10.5px;font-weight:700;color:var(--v7sub)">' + esc(label) + '</div>'
    + '<div style="font-size:17px;font-weight:800;color:var(--v7ink);letter-spacing:-.02em;line-height:1.25">' + value
    + (sub ? ' <span style="font-size:11px;font-weight:700;color:var(--v7sub)">' + esc(sub) + '</span>' : '') + '</div></div>';
}

/* v41-17 — 사용자 #33194 "마일리지도 학과별이나 학년 순위 나오면 좋겠음".
   뉴칼라(ness.yc.ac.kr) 마일리지 현황·경력로드맵을 확인한 결과 순위·석차·백분위 값은 주지 않는다.
   주는 값은 학과최대·학년최대(같은 학기 최고점)뿐이라, 순위를 지어내지 않고 최고점 대비 위치만 보여 준다. */
function v42MileageCompare(m){
  const mine = (m && m.termScore != null) ? Number(m.termScore) : null;
  if (mine == null) return '';
  const bar = function(label, top){
    const t = (top == null || top === '' || !Number(top)) ? null : Number(top);
    if (t == null) return '';
    const pct = Math.max(0, Math.min(100, Math.round((mine / t) * 100)));
    const left = Math.max(0, t - mine);
    return '<div style="padding-top:9px">'
      + '<div style="display:flex;justify-content:space-between;align-items:baseline;gap:8px">'
      + '<div style="font-size:12px;font-weight:800;color:var(--v7ink)">' + esc(label) + ' 최고 ' + v20Num(t) + '점 대비</div>'
      + '<div style="font-size:12px;font-weight:800;color:var(--v7ink)">' + pct + '%</div></div>'
      + '<div style="height:6px;border-radius:999px;background:var(--v7line);margin-top:5px;overflow:hidden">'
      + '<div style="height:6px;border-radius:999px;width:' + pct + '%;background:' + (left === 0 ? 'var(--green-text)' : 'var(--v7amber)') + '"></div></div>'
      + '<div class="v7-note" style="padding:3px 0 0">' + (left === 0 ? '학과·학년 최고점과 같은 점수예요' : '최고점까지 ' + v20Num(left) + '점 남았어요') + '</div>'
      + '</div>';
  };
  const out = bar('학과', m.deptMax) + bar('학년', m.gradeMax);
  return out ? '<div style="padding-top:3px">' + out + '</div>' : '';
}

function v7MileageCard(){
  const m = ACAD.mileage;
  /* v30 — 빈 학기 값('')이 option으로 섞여 라이트에서 흰 빈 칸으로 보이던 문제: 빈 값은 걷어 내고,
     선택된 학기는 항상 목록 안에 있게 한다. */
  const terms = m ? (m.terms || []).map(function(t){ return String(t == null ? '' : t).trim(); }).filter(Boolean) : [];
  const curTerm = m ? (String(m.term || '').trim() || terms[0] || '') : '';
  let html = '<div class="v7-sec"><div class="v7-h"><h2>내 마일리지 현황 <span>뉴칼라 · 내 점수</span></h2></div>'
    + '<div class="v7-card" style="padding:14px 15px">';
  if (!ACAD.creds){
    html += '<div class="v7-note" style="padding:0">학사 연동 후 내 마일리지 현황을 볼 수 있어요. 누적·이번 학기·학과/학년 최대 점수를 뉴칼라에서 그대로 보여 줍니다.</div>'
      + '<div style="margin-top:11px"><button class="pill dark" type="button" data-go="academic">학사 연동하기</button></div>';
  } else if (!m){
    html += '<div class="v7-note" style="padding:0">누적 마일리지·이번 학기 점수·학과(학년) 최대 점수를 뉴칼라에서 가져옵니다. 뉴칼라는 계정당 동시접속 1개만 허용해 누를 때만 조회합니다.</div>'
      + '<div class="btnrow" style="padding-top:10px"><button class="pill dark" type="button" id="mileageLoad"' + (ACAD.busy ? ' disabled' : '') + '>'
      + (ACAD.busy === 'mileage' || ACAD.busy === 'overview' ? '불러오는 중…' : '마일리지 불러오기') + '</button></div>';
  } else {
    const num = function(v){ return v == null ? '–' : esc(String(v)); };
    html += '<div style="display:flex;gap:8px;flex-wrap:wrap">'
      + v7MileageTile('누적 마일리지', num(m.total), '점')
      + v7MileageTile((curTerm ? esc(curTerm) + ' 마일리지' : '이번 학기'), num(m.termScore), '점')
      + v7MileageTile('학과최대', num(m.deptMax), '점')
      + v7MileageTile('학년최대', num(m.gradeMax), '점')
      + '</div>'
      + v42MileageCompare(m);
    const got = (m.items || []).slice(0, 5);
    if (got.length){
      html += '<div style="padding-top:11px"><div style="font-size:11.5px;font-weight:800;color:var(--v7ink)">받은 항목 <span style="font-weight:700;color:var(--v7sub)">' + ((m.itemTotal || got.length)) + '개 중 점수 있는 ' + (m.itemShown || got.length) + '개</span></div>';
      got.forEach(function(it){
        html += '<div style="display:flex;justify-content:space-between;gap:8px;padding-top:5px;font-size:12px">'
          + '<span style="min-width:0;color:var(--v7ink)">' + esc(it.name || it.group || '') + (it.area ? ' <span style="color:var(--v7sub)">' + esc(it.area) + '</span>' : '') + '</span>'
          + '<b style="flex:none;font-weight:700;color:var(--v7ink)">' + esc(String(it.earned)) + '점</b></div>';
      });
    }
    html += '<div class="btnrow" style="padding-top:12px">'
      + (terms.length > 1
          ? '<select id="mileageTerm" aria-label="학기 선택" style="font-family:inherit;font-size:12.5px;font-weight:700;border:1px solid var(--v7line2);border-radius:9px;padding:8px 9px;background:var(--card);color:var(--v7ink)">'
            + terms.map(function(t){ return '<option value="' + esc(t) + '"' + (t === curTerm ? ' selected' : '') + '>' + esc(t) + '</option>'; }).join('')
            + '</select>'
          : '')
      + '<button class="pill" type="button" id="mileageLoad"' + (ACAD.busy ? ' disabled' : '') + '>' + ((ACAD.busy === 'mileage' || ACAD.busy === 'overview') ? '불러오는 중…' : '새로고침') + '</button>'
      + '<a class="pill ghost" href="https://ness.yc.ac.kr/Career/CareerTask/CareerTask.aspx" target="_blank" rel="noopener">뉴칼라에서 보기</a>'
      + '</div>'
      + '<div class="v7-note" style="padding-top:8px">' + (curTerm ? esc(curTerm) + ' 기준' : '조회 시점 기준')
      + (ACAD.mileageAt ? ' · ' + esc(ACAD.mileageAt) + ' 가져옴' : '')
      + (ACAD.mileageCached ? ' <span class="v30-cache">기기에 저장된 마지막 결과</span>' : '')
      + (m.termNotice ? '<br>' + esc(m.termNotice) : '') + (m.note ? '<br>' + esc(m.note) : '')
      + (m.total == null && (m.areas || []).length
          ? '<br>상단 점수(누적·이번 학기·학과최대·학년최대)를 뉴칼라가 주지 않았습니다. 새로고침을 눌러 다시 시도해 주세요.'
          : '')
      + '<br>새로고침은 마일리지와 특별학점을 한 번의 로그인으로 함께 다시 받아 옵니다.'
      + '<br>뉴칼라는 마일리지 순위를 제공하지 않아, 같은 학기의 학과·학년 <b>최고점과 내 점수</b>를 비교해 보여 드립니다.'
      + '</div>';
  }
  const mnote = ACAD.mileageNote || (ACAD.msg && ACAD.msgKind === 'mileage' ? { text: ACAD.msg, ok: ACAD.msgOk } : null);
  if (mnote){
    html += '<div class="v7-note" style="color:' + (mnote.ok ? 'var(--green-text)' : 'var(--red-text)') + '">' + esc(mnote.text) + '</div>';
  }
  html += '</div></div>';
  return html;
}
