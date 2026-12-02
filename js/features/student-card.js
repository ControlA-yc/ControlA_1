/* js/features/student-card.js — 모바일 학생증(바코드) */

/* ---------- ② 모바일 학생증 ---------- */
/* 공식 앱(연암공과대학교 앱)의 모바일 학생증 화면을 확대해 읽은 결과,
   바코드는 Code 39 이고 값은 학번 그대로다(2026-11-27 공식 앱 화면 사진을 해독해 확인 — 학번은 코드에 넣지 않는다).
   v23 — 사용자 요청으로 QR 관련 안내 문구는 학생증 화면에서 모두 뺐다.
   v41-8 — 바코드는 다크모드에서도 흰 바탕(Quiet Zone 포함),
           미연동 안내는 실제 동작(학사 로그인 확인 뒤 바코드)에 맞춰 다시 썼다.
   v41-16 — [밝게 보기] 토글을 뺐다. 처음부터 바코드를 96px로 크게 띄우므로 기기 밝기 안내·흰 카드 전환이 필요 없다. */
var C39 = {
  '0':'nnnwwnwnn','1':'wnnwnnnnw','2':'nnwwnnnnw','3':'wnwwnnnnn','4':'nnnwwnnnw',
  '5':'wnnwwnnnn','6':'nnwwwnnnn','7':'nnnwnnwnw','8':'wnnwnnwnn','9':'nnwwnnwnn',
  'A':'wnnnnwnnw','B':'nnwnnwnnw','C':'wnwnnwnnn','D':'nnnnwwnnw','E':'wnnnwwnnn',
  'F':'nnwnwwnnn','G':'nnnnnwwnw','H':'wnnnnwwnn','I':'nnwnnwwnn','J':'nnnnwwwnn',
  'K':'wnnnnnnww','L':'nnwnnnnww','M':'wnwnnnnwn','N':'nnnnwnnww','O':'wnnnwnnwn',
  'P':'nnwnwnnwn','Q':'nnnnnnwww','R':'wnnnnnwwn','S':'nnwnnnwwn','T':'nnnnwnwwn',
  'U':'wwnnnnnnw','V':'nwwnnnnnw','W':'wwwnnnnnn','X':'nwnnwnnnw','Y':'wwnnwnnnn',
  'Z':'nwwnwnnnn','-':'nwnnnnwnw','.':'wwnnnnwnn',' ':'nwwnnnwnn','$':'nwnwnwnnn',
  '/':'nwnwnnnwn','+':'nwnnnwnwn','%':'nnnwnwnwn','*':'nwnnwnwnn'
};

function v20Code39(text){
  const s = String(text || '').toUpperCase().replace(/[^0-9A-Z\-. $/+%]/g, '');
  if (!s) return '';
  const chars = ('*' + s + '*').split('');
  const N = 1.7, W = 4.4, GAP = 1.7, H = 70;
  /* v41-8 — Code 39 좌우 여백(Quiet Zone) 12눈금. 판독기는 이 흰 여백을 보고 시작·끝 막대를 잡는다.
     viewBox 안에 넣어 두어 화면 폭이 달라져도 바코드와 같은 비율로 줄어든다. */
  const QUIET = N * 12;
  let x = QUIET;
  const bars = [];
  chars.forEach(function(ch, ci){
    const pat = C39[ch];
    if (!pat) return;
    for (let i = 0; i < 9; i++){
      const w = pat.charAt(i) === 'w' ? W : N;
      if (i % 2 === 0) bars.push('<rect x="' + x.toFixed(1) + '" y="0" width="' + w.toFixed(1) + '" height="' + H + '"/>');
      x += w;
    }
    if (ci < chars.length - 1) x += GAP;
  });
  x += QUIET;
  return '<svg viewBox="0 0 ' + x.toFixed(1) + ' ' + H + '" preserveAspectRatio="none" role="img" aria-label="학생증 바코드 Code 39 ' + esc(s) + '"'
    + ' fill="#000">' + bars.join('') + '</svg>';
}

var IDCARD_CLOCK = null;   /* v22 — 학생증 시트 시계 타이머 */

function idcardClockStart(){
  idcardClockStop();
  const paint = function(){
    const el = document.getElementById('idcardClock');
    if (!el){ idcardClockStop(); return; }
    const d = new Date();
    el.textContent = pad(d.getHours()) + ':' + pad(d.getMinutes()) + ':' + pad(d.getSeconds());
  };
  paint();
  IDCARD_CLOCK = setInterval(paint, 1000);
}

function idcardClockStop(){ if (IDCARD_CLOCK){ clearInterval(IDCARD_CLOCK); IDCARD_CLOCK = null; } }

function openStudentCard(){
  const c = ACAD.creds;
  /* v41-8 — 로그인이 확인된 학번이 기기에 남아 있으면 그 값도 학번으로 쓴다(저장 꺼짐·앱 재실행 뒤) */
  const user = String((c && c.username) || (ACAD.verified && ACAD.verified.username) || '');
  const id = /^\d{6,12}$/.test(user) ? user : '';
  const ver = (id && acadVerifiedOk()) ? ACAD.verified : null;   /* v22 — 로그인 확인된 계정만 바코드 */
  const remembered = String((ACAD.verified && ACAD.verified.username) || '');
  let html = '';
  if (!id){
    html += '<div class="v7-card" style="padding:14px"><div style="font-size:13.5px;font-weight:700">학번이 아직 없어요</div>'
      + '<div class="v7-note" style="padding-top:4px">학사 연동에서 학번·비밀번호로 한 번 로그인하면, 확인된 학번으로 여기에 학생증 바코드가 생깁니다. 학번은 이 기기에만 저장하고 허니봇 서버에는 남기지 않아요.</div>'
      + '<div class="row" style="padding-top:10px"><button class="pill dark" type="button" id="idcardGoAcad">학사 연동 열기</button></div></div>';
  } else if (!ver){
    html += '<div class="v7-card" style="padding:14px"><div style="font-size:13.5px;font-weight:700">학생증을 그리려면 로그인 확인이 필요해요</div>'
      + '<div class="v7-note" style="padding-top:4px">학사 연동에서 로그인 확인을 한 번 해 주세요. 확인된 학번으로만 바코드를 그립니다.'
      + (remembered === id ? ' 이 기기에서 마지막으로 확인한 학번(' + esc(id) + ')으로 다시 로그인하면 바코드가 나타납니다.' : '')
      + '</div>'
      + '<div class="row" style="padding-top:10px"><button class="pill dark" type="button" id="idcardGoAcad">학사 연동 열기</button></div></div>';
  } else {
    /* 학과·반은 학사 로그인 응답에 없어서, 앱에서 직접 고른 학과·반이 있을 때만 적는다 */
    const dept = v28ClassChosen() ? (deptName(state.dept) + ' ' + state.cls) : '';
    html += '<div class="v7-note" style="padding:0 0 10px">학번으로 그린 학생증 바코드입니다. 화면 밝기를 올리고 판독기에 대 주세요.</div>'
      + '<div class="idc-card" id="idcardCard">'
      + '<div class="idc-top"><span class="idc-brand">연암공과대학교</span>'
      + '<span class="idc-clock" id="idcardClock">--:--:--</span></div>'
      + (ver.name ? '<div class="idc-name">' + esc(ver.name) + '</div>' : '')
      + (dept ? '<div class="idc-dept">' + esc(dept) + '</div>' : '')
      + '<div class="idc-num">' + esc(id) + '</div>'
      + '<div class="idc-bc" id="idcardBarcode">' + v20Code39(id) + '</div>'
      + '<div class="idc-btns"><button class="pill" type="button" id="idcardCopy">학번 복사</button></div>'
      + '<div class="idc-note">공식 앱 학생증과 같은 값(학번)을 Code 39로 그립니다.</div>'
      + '<div class="idc-note warn">도서관 게이트 사용은 학교 확인 전이에요 — 안 읽히면 공식 앱 학생증을 써 주세요</div>'
      + '</div>';
  }
  openSheet('모바일 학생증', html);
  if (ver) idcardClockStart();   /* v22 — 초 단위 시각, 시트를 닫으면 멈춘다 */
  const ga = $('#idcardGoAcad');
  if (ga) ga.addEventListener('click', function(){ closeSheet(); go('academic'); });
  const cp = $('#idcardCopy');
  if (cp) cp.addEventListener('click', function(){ copyText(id, cp); });
}
