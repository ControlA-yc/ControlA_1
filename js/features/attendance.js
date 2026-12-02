/* js/features/attendance.js — 출석 앱 열기(안내 시트·설정·앱 링크) */

/* ---------------- 출석·설치 시트 ---------------- */
/* v41-3 — 아이폰 기본은 App Store(iosStore). 단축어(iosShortcut)·앱 링크는 설정에서 골랐을 때만 실행한다. */
const ATTEND = {
  android:'intent://#Intent;package=kr.ac.yc.attend;S.browser_fallback_url=https%3A%2F%2Fplay.google.com%2Fstore%2Fapps%2Fdetails%3Fid%3Dkr.ac.yc.attend;end',
  iosStore:'https://apps.apple.com/kr/app/id1524745383',
  iosShortcut:'shortcuts://run-shortcut?name=' + encodeURIComponent('연암출석'),
  /* v35 — 단축어 이름을 사용자가 바꿀 수 있다(기기에 저장) */
  iosShortcutName:function(name){ return 'shortcuts://run-shortcut?name=' + encodeURIComponent(String(name || '연암출석')); },
  play:'https://play.google.com/store/apps/details?id=kr.ac.yc.attend'
};

const ATT_R = { open:30, btn:10, close:45 };   /* 매뉴얼: 입실 수업 시작 30분 전~45분 후, 출석 버튼 10분 전 오픈 */

let ATT_TIMER = null, ATT_CTX = null;

function attStop(){ if (ATT_TIMER){ clearInterval(ATT_TIMER); ATT_TIMER = null; } }

function attHm(m){ m = ((m % 1440) + 1440) % 1440; return v7Pad(Math.floor(m / 60)) + ':' + v7Pad(m % 60); }

function attNowSec(){ const n = new Date(); return n.getHours() * 3600 + n.getMinutes() * 60 + n.getSeconds(); }

function attStartMin(b){ return toMin(PERIODS[b.start - 1][1]); }

function attFmt(sec){
  if (sec < 0) sec = 0;
  const h = Math.floor(sec / 3600), m = Math.floor((sec % 3600) / 60), s = sec % 60;
  return h ? h + '시간 ' + m + '분' : m + '분 ' + v7Pad(s) + '초';
}

function attSame(a, b){ return !!a && !!b && a.day === b.day && a.start === b.start && a.end === b.end && a.name === b.name; }

function attTodayBlocks(){
  const dow = new Date().getDay();
  if (dow < 1 || dow > 5) return [];
  return myBlocks().filter(b => b.day === dow).sort((a, b) => a.start - b.start || a.end - b.end);
}

function attNextDayBlock(){
  const dow = new Date().getDay();
  for (let k = 1; k <= 7; k++){
    const d = ((dow + k - 1) % 7) + 1;
    if (d > 5) continue;
    const list = myBlocks().filter(b => b.day === d).sort((a, b) => a.start - b.start);
    if (list.length) return { b: list[0], gap: k };
  }
  return null;
}

function attPick(block){
  const sec = attNowSec();
  const today = attTodayBlocks();
  if (block && block.day === new Date().getDay() && today.some(x => attSame(x, block))){
    return { b: block, today: today, mode: 'today' };
  }
  const live = today.filter(b => { const s = attStartMin(b) * 60; return sec >= s - ATT_R.open * 60 && sec <= s + ATT_R.close * 60; });
  if (live.length) return { b: live[0], today: today, mode: 'today' };
  const soon = today.filter(b => attStartMin(b) * 60 - ATT_R.open * 60 > sec);
  if (soon.length) return { b: soon[0], today: today, mode: 'today' };
  const nx = attNextDayBlock();
  if (nx) return { b: nx.b, today: today, mode: 'future', gap: nx.gap, todayDone: today.length > 0 };
  return { b: null, today: today, mode: 'none' };
}

function attDayLabel(ctx){ if (!ctx.gap) return ''; if (ctx.gap === 1) return '내일'; return (DAYS[ctx.b.day - 1] || '') + '요일'; }

function attKicker(ctx){
  if (!ctx.b) return '수업';
  if (ctx.mode === 'future') return '다음 수업';
  const sec = attNowSec(), s = attStartMin(ctx.b) * 60, e = toMin(PERIODS[ctx.b.end - 1][2]) * 60;
  if (sec < s) return '다음 수업';
  if (sec < e) return '지금 수업';
  return '지난 수업';
}

function attPaint(){
  const box = $('#attTimer'); if (!box) return;
  const ctx = ATT_CTX || {};
  const kEl = $('#attK'); if (kEl) kEl.textContent = attKicker(ctx);
  const lbl = $('#attLbl'), val = $('#attVal'), sub = $('#attSub');
  if (!lbl || !val || !sub) return;
  const b = ctx.b;
  if (!b){
    box.dataset.tone = 'off';
    lbl.textContent = '출석 안내';
    val.textContent = '수업 없음';
    sub.textContent = '시간표에 수업이 없어 입실 시간을 계산할 수 없습니다.';
    return;
  }
  const st = attStartMin(b) * 60, openS = st - ATT_R.open * 60, btnS = st - ATT_R.btn * 60, closeS = st + ATT_R.close * 60;
  if (ctx.mode === 'future'){
    box.dataset.tone = 'off';
    lbl.textContent = '입실 오픈';
    val.textContent = attDayLabel(ctx) + ' ' + attHm(attStartMin(b));
    sub.textContent = '입실은 수업 30분 전 ' + attHm(attStartMin(b) - ATT_R.open) + '부터 열립니다.'
      + (ctx.todayDone ? ' 오늘 수업 입실 시간은 모두 지났습니다.' : '');
    return;
  }
  const sec = attNowSec();
  if (sec < openS){
    box.dataset.tone = 'idle';
    lbl.textContent = '입실 오픈까지';
    val.textContent = attFmt(openS - sec);
    sub.textContent = '수업 30분 전 ' + attHm(attStartMin(b) - ATT_R.open) + '부터 강의실 QR 입실이 열립니다.';
  } else if (sec <= closeS){
    box.dataset.tone = (closeS - sec) > 600 ? 'ok' : 'warn';
    lbl.textContent = '입실 가능 · 마감까지';
    val.textContent = attFmt(closeS - sec);
    sub.textContent = sec < btnS
      ? '출석 버튼은 ' + attHm(attStartMin(b) - ATT_R.btn) + '(수업 10분 전)에 열립니다.'
      : '출석 버튼 열림 — 교수님 출석 시작 후 [출석하기]로 인증하세요.';
  } else {
    box.dataset.tone = 'off';
    lbl.textContent = '입실 마감';
    val.textContent = '수업 시작 45분 경과';
    sub.textContent = '이 수업은 앱에서 입실이 닫혔습니다. 출석현황 > 이의신청에서 확인할 수 있습니다.';
  }
}

/* v41-3 — 안내 문구도 기본 동작(아이폰 = App Store의 출석 앱 페이지)에 맞춘다.
   단축어·앱 링크는 설정에서 그 방법을 골랐을 때만 안내한다. */
function attAppHint(){
  if (isAndroid()) return 'Android는 출석 앱이 바로 열립니다. 앱에서 입실·본인인증까지 끝냅니다.';
  if (isIOS()){
    const cfg = attCfg();
    if (cfg.mode === 'shortcut') return 'iPhone은 단축어 ‘' + cfg.shortcut + '’을 실행합니다. 단축어가 없으면 아래에 안내가 뜨고, 실행 방법을 바꿀 수 있어요.';
    if (cfg.mode === 'scheme' && cfg.scheme) return 'iPhone은 저장한 앱 링크(' + cfg.scheme + ')로 엽니다. 안 열리면 아래에 App Store 안내가 뜹니다.';
    return 'iPhone은 App Store의 출석 앱 페이지를 엽니다. 앱이 이미 설치돼 있으면 [열기]를 누르면 실행됩니다. 단축어·앱 링크로 열려면 아래 [실행 방법 바꾸기]에서 고르세요.';
  }
  return '휴대폰에서 열면 출석 앱으로 연결됩니다.';
}

function attChipHtml(ctx){
  if (!ctx.b || !ctx.today || ctx.today.length < 2) return '';
  let html = '<div class="att-days">';
  ctx.today.forEach(function(x, i){
    html += '<button type="button" data-att-i="' + i + '"' + (attSame(x, ctx.b) ? ' class="on"' : '') + '>'
      + esc(PERIODS[x.start - 1][1].slice(0, 5)) + ' ' + esc(ttSpaced(x.name)) + '</button>';
  });
  return html + '</div>';
}

function openAttendSheet(block){
  ATT_CTX = attPick(block);
  const ctx = ATT_CTX, b = ctx.b;
  let html = '';
  if (b){
    html += '<div class="att-cls"><div class="k" id="attK">' + esc(attKicker(ctx)) + '</div>'
      + '<div class="t">' + esc(ttSpaced(b.name)) + '</div>'
      + '<div class="m">' + esc(timeRange(b)) + ' · ' + esc(v7RoomText(b.room)) + (b.prof ? ' · ' + esc(b.prof) + ' 교수님' : '') + '</div></div>';
  } else {
    html += '<div class="att-cls"><div class="k" id="attK">수업</div><div class="t">시간표에 수업이 없습니다</div>'
      + '<div class="m">시간표 탭에서 학과·반을 고르거나 내 시간표에 수업을 추가하세요.</div></div>';
  }
  html += '<div class="att-timer" id="attTimer" data-tone="idle"><div class="lbl" id="attLbl">지금 상태</div>'
    + '<div class="val" id="attVal">—</div><div class="sub" id="attSub"></div></div>';
  if (b){
    const st = attStartMin(b);
    html += '<div class="att-win"><span>입실 <b>' + attHm(st - ATT_R.open) + '~' + attHm(st + ATT_R.close) + '</b></span>'
      + '<span>출석 버튼 <b>' + attHm(st - ATT_R.btn) + '~</b></span></div>';
  }
  html += attChipHtml(ctx);
  html += '<ol class="att-steps">'
    + '<li><b>출석 앱</b> → 입실하기 → 강의실 QR 스캔</li>'
    + '<li>교수님 출석 시작 후 <b>[출석하기]</b></li>'
    + '<li>생체(지문·안면) 또는 <b>카카오톡 본인인증</b></li></ol>';
  ATT_FALLBACK_SHOWN = false;
  html += '<div class="att-apps"><button class="btn block" type="button" id="attendOpen">출석 앱 열기</button>'
    + '<div class="cap">' + esc(attAppHint()) + '</div></div>'
    + (isIOS() ? attendFallbackHTML() : '')
    + (isIOS() ? attendCfgHTML() : '')
    + '<div class="btnrow"><a class="btn sm line" href="' + ATTEND.iosStore + '" target="_blank" rel="noopener">App Store</a>'
    + '<a class="btn sm line" href="' + ATTEND.play + '" target="_blank" rel="noopener">Play 스토어</a></div>'
    + '<div class="note" style="padding:9px 0 0">출석 처리는 공식 앱에서만 됩니다. 허니봇은 입실·출석 시간과 앱 열기만 안내합니다.</div>';

  openSheet('출석 체크', html);
  const openBtn = $('#attendOpen'); if (openBtn) openBtn.addEventListener('click', openAttendApp);
  attendCfgBind();
  const today = ctx.today || [];
  $$('#sheetBody [data-att-i]').forEach(function(btn){
    btn.addEventListener('click', function(){
      const x = today[+btn.dataset.attI];
      if (x) openAttendSheet(x);
    });
  });
  attStop();
  attPaint();
  if (ctx.mode === 'today' && ctx.b) ATT_TIMER = setInterval(attPaint, 1000);
}

function openInstallGuide(){
  /* v14: 설치 도우미 시트(아이폰 3단계 · 안드로이드 설치 배너 · 앱 안 브라우저 탈출 안내)를 항상 띄운다. */
  if (window.HoneybotInstall && typeof window.HoneybotInstall.showInstallGuide === 'function'){
    window.HoneybotInstall.showInstallGuide({ force:true });
    return;
  }
  openInstallSheet();
}

function openInstallSheet(){
  const body = '<ol style="margin:0 0 14px;padding-left:18px;font-size:13px;line-height:1.8;color:var(--v7ink)">'
    + '<li>아이폰 <b>Safari</b>로 이 페이지를 엽니다.</li>'
    + '<li>하단 <b>공유</b> 버튼을 누릅니다.</li>'
    + '<li><b>홈 화면에 추가</b>를 선택하고 이름을 확인한 뒤 추가합니다.</li>'
    + '<li>홈 화면의 <b>Ai 허니봇</b> 아이콘으로 앱처럼 엽니다(푸시 알림도 이때 동작).</li>'
    + '</ol>'
    + '<div class="note" style="padding:0">Android Chrome은 우측 상단 메뉴 → ‘앱 설치’ 또는 ‘홈 화면에 추가’를 사용합니다.</div>';
  openSheet('홈 화면에 추가', body);
}

/* ---------- ③ 연암 출석 앱 열기 ---------- */
/* v41-3 — 실행 방법은 '사용자가 설정에서 고른 값'만 따른다.
   · store(기본): ATTEND.iosStore — App Store의 출석 앱 페이지(설치돼 있으면 [열기])
   · shortcut: 단축어 실행 (사용자가 단축어를 골랐을 때만)
   · scheme: 사용자가 직접 넣은 앱 링크
   저장 키는 그대로(yc_attend_url · yc_attend_shortcut)에 yc_attend_mode 하나만 더한다. */
/* v44 — 앱 링크는 '스킴:' 모양(예: ycattend://open, https://…)만 받는다.
   javascript:·data:·vbscript:·blob:·file:·about: 처럼 이 페이지 안에서 코드를 돌리거나 내용을 바꾸는 주소는 버린다.
   설정 백업 복원으로 들어온 값·예전에 저장된 값도 attCfg 가 읽을 때 같은 검사를 거친다. */
function attSchemeSafe(u){
  const s = String(u == null ? '' : u).trim();
  if (!s || s.length > 500) return '';
  if (/[\u0000-\u001f\u007f]/.test(s)) return '';
  const m = /^([a-z][a-z0-9+.-]*):/i.exec(s);
  if (!m) return '';
  const sc = m[1].toLowerCase();
  if (['javascript', 'data', 'vbscript', 'blob', 'file', 'about', 'filesystem'].indexOf(sc) >= 0) return '';
  return s;
}

function attCfg(){
  const scheme = attSchemeSafe(store.get('yc_attend_url', ''));
  const savedShortcut = String(store.get('yc_attend_shortcut', '') || '');
  const savedMode = String(store.get('yc_attend_mode', '') || '');
  let mode;
  if (savedMode === 'store' || savedMode === 'shortcut' || savedMode === 'scheme') mode = savedMode;
  /* 예전 저장값 호환 — 앱 링크를 넣어 두었으면 scheme, 단축어 이름을 저장해 두었으면 shortcut, 둘 다 없으면 App Store. */
  else mode = scheme ? 'scheme' : (savedShortcut ? 'shortcut' : 'store');
  if (mode === 'scheme' && !scheme) mode = 'store';
  return { mode: mode, scheme: scheme, shortcut: savedShortcut || '연암출석', savedShortcut: savedShortcut };
}

function attendTargetUrl(){
  if (isAndroid()) return ATTEND.android;
  if (isIOS()){
    const cfg = attCfg();
    if (cfg.mode === 'shortcut') return ATTEND.iosShortcutName(cfg.shortcut);
    if (cfg.mode === 'scheme') return cfg.scheme;
    return ATTEND.iosStore;
  }
  return ATTEND.play;
}

let ATT_OPEN_TIMER = null, ATT_LEFT = false, ATT_FALLBACK_SHOWN = false;

function attFallbackShow(url){
  const box = $('#attFallback');
  if (!box || ATT_FALLBACK_SHOWN) return;
  ATT_FALLBACK_SHOWN = true;
  box.innerHTML = attendFallbackBody();   /* 지금 설정(단축어·앱 링크·App Store)에 맞는 안내를 그때 그린다 */
  box.hidden = false;
  box.dataset.url = url || '';
  const jump = $('#attCfgJump');
  if (jump) jump.addEventListener('click', attCfgJump);
  try { box.scrollIntoView({ block:'nearest' }); } catch (e){}
}

function attendOpenData(){
  return { ios: isIOS(), android: isAndroid(), url: attendTargetUrl(), cfg: attCfg(), store: ATTEND.iosStore };
}

function openAttendApp(){
  const url = attendTargetUrl();
  ATT_LEFT = false;
  ATT_FALLBACK_SHOWN = false;
  const onLeave = function(){ ATT_LEFT = true; };
  try { document.addEventListener('visibilitychange', onLeave, { once:true }); } catch (e){}
  try { window.addEventListener('blur', onLeave, { once:true }); } catch (e){}
  clearTimeout(ATT_OPEN_TIMER);

  if (isAndroid()){
    /* intent:// 는 브라우저가 앱을 열고, 앱이 없으면 browser_fallback_url(Play 스토어)로 간다. */
    window.location.href = url;
    return;
  }
  if (/^https?:/i.test(url)){
    /* 기본(App Store 페이지) — 새 창이 막히면 같은 창으로 연다. 설치돼 있으면 App Store가 [열기]를 보여 준다. */
    let win = null;
    try { win = window.open(url, '_blank'); } catch (e){}
    if (win){ try { win.opener = null; } catch (e){} }
    else { try { window.location.href = url; } catch (e){} }
    return;
  }
  /* iPhone — 설정에서 단축어·앱 스킴을 골랐을 때만 여기로 온다(기본은 위 App Store 주소).
     shortcuts:// 나 앱 스킴은 iframe 으로 열면 'Safari가 페이지를 열 수 없습니다' 창이 뜨지 않는다.
     앱이 열리면 화면이 hidden 이 되고, 1.4초가 지나도 그대로면 아래 안내를 연다(단축어 없음·PWA 차단). */
  let fr = null;
  try {
    fr = document.createElement('iframe');
    fr.setAttribute('aria-hidden', 'true');
    fr.style.cssText = 'position:fixed;left:-9999px;width:1px;height:1px;opacity:0;border:0';
    fr.src = url;
    document.body.appendChild(fr);
  } catch (e){
    try { window.location.href = url; } catch (e2){}
  }
  ATT_OPEN_TIMER = setTimeout(function(){
    if (fr && fr.parentNode) fr.parentNode.removeChild(fr);
    if (ATT_LEFT || document.hidden) return;   /* 앱이 열렸다 */
    attFallbackShow(url);
  }, 1400);
}

function attendModeLabel(mode){
  if (mode === 'shortcut') return '단축어 실행';
  if (mode === 'scheme') return '앱 링크 직접 입력';
  return 'App Store 열기';
}

function attendCfgHTML(){
  if (!isIOS()) return '';
  const cfg = attCfg();
  const sel = function(v){ return cfg.mode === v ? ' selected' : ''; };
  return '<details class="att-help" id="attCfg"><summary>실행 방법 바꾸기 · 지금: ' + esc(attendModeLabel(cfg.mode)) + '</summary>'
    + '<div class="form" style="padding-top:10px">'
    + '<div><label>출석 앱 여는 방법</label><select id="attMode">'
    + '<option value="store"' + sel('store') + '>App Store 열기 (기본)</option>'
    + '<option value="shortcut"' + sel('shortcut') + '>단축어 실행</option>'
    + '<option value="scheme"' + sel('scheme') + '>앱 링크 직접 입력</option>'
    + '</select></div>'
    + '<div id="attShortcutRow"' + (cfg.mode === 'shortcut' ? '' : ' hidden') + '><label>단축어 이름</label>'
    + '<input id="attShortcut" type="text" autocomplete="off" value="' + esc(cfg.shortcut) + '"></div>'
    + '<div id="attSchemeRow"' + (cfg.mode === 'scheme' ? '' : ' hidden') + '><label>앱 스킴 (단축어 없이 열기)</label>'
    + '<input id="attScheme" type="url" autocomplete="off" spellcheck="false" placeholder="예: ycattend://open" value="' + esc(cfg.scheme) + '"></div>'
    + '<button class="btn block" type="button" id="attSave">저장</button>'
    + '<div class="fmsg" id="attCfgMsg"></div></div>'
    + '<div class="note" style="padding:8px 0 0">기본은 App Store의 <b>연암공과대학교 스마트전자출석</b> 페이지를 엽니다. 앱이 이미 설치돼 있으면 App Store의 <b>[열기]</b>를 누르면 바로 실행됩니다. '
    + '단축어로 열고 싶을 때만 <b>단축어 실행</b>을 고르세요(단축어 앱에서 ‘연암공과대학교 전자출결’ 앱을 여는 단축어를 만들고 이름을 같게). '
    + '앱 스킴을 알고 있으면 <b>앱 링크 직접 입력</b>으로 단축어 없이 열 수 있습니다. 아이폰 홈 화면 앱(standalone)에서는 단축어 실행이 막히는 경우가 있어, 안 열리면 아래 안내가 대신 뜨고, 실행 방법을 바꿀 수 있어요.</div></details>';
}

function attendCfgPaint(){
  const mode = String(($('#attMode') || {}).value || 'store');
  const sc = $('#attShortcutRow'), sm = $('#attSchemeRow');
  if (sc) sc.hidden = mode !== 'shortcut';
  if (sm) sm.hidden = mode !== 'scheme';
}

function attendCfgBind(){
  const selEl = $('#attMode');
  if (selEl) selEl.addEventListener('change', attendCfgPaint);
  const save = $('#attSave');
  if (!save) return;
  save.addEventListener('click', function(){
    const want = String(($('#attMode') || {}).value || 'store');
    const sc = String(($('#attShortcut') || {}).value || '').trim();
    const smRaw = String(($('#attScheme') || {}).value || '').trim();
    const sm = attSchemeSafe(smRaw);   /* v44 — javascript: 같은 주소는 저장하지 않는다 */
    if (want === 'scheme' && smRaw && !sm){
      const bm = $('#attCfgMsg');
      if (bm){ bm.textContent = '이 형식의 주소는 쓸 수 없어요. 예: ycattend://open 처럼 앱 스킴을 넣어 주세요.'; bm.style.color = 'var(--red-text, #d33)'; }
      return;
    }
    const mode = (want === 'scheme' && !sm) ? 'store' : want;   /* 앱 링크가 비어 있으면 App Store */
    store.set('yc_attend_mode', mode);
    store.set('yc_attend_shortcut', sc || '연암출석');
    store.set('yc_attend_url', sm);
    state.attendUrl = sm;
    const selNow = $('#attMode'); if (selNow) selNow.value = mode;
    attendCfgPaint();
    const msg = $('#attCfgMsg');
    if (msg){
      msg.textContent = mode === 'store'
        ? '저장했습니다. [출석 앱 열기]를 누르면 App Store의 출석 앱 페이지를 엽니다.'
          + ((want === 'scheme' && !sm) ? ' 앱 링크가 비어 있어 App Store로 엽니다.' : '')
        : '저장했습니다. [출석 앱 열기]를 누르면 ' + attendModeLabel(mode) + '으로 엽니다.';
      msg.style.color = 'var(--green-text)';
    }
    const cap = document.querySelector('#sheetBody .att-apps .cap');
    if (cap) cap.textContent = attAppHint();
    const sum = document.querySelector('#attCfg summary');
    if (sum) sum.textContent = '실행 방법 바꾸기 · 지금: ' + attendModeLabel(attCfg().mode);
    const fb = $('#attFallback');
    if (fb){ fb.hidden = true; fb.innerHTML = ''; ATT_FALLBACK_SHOWN = false; }
  });
}

function attCfgJump(){
  const d = $('#attCfg');
  if (d){ d.open = true; try { d.scrollIntoView({ block:'nearest' }); } catch (e){} }
}

function attendFallbackBody(){
  const cfg = attCfg();
  const why = cfg.mode === 'shortcut'
    ? '아이폰에서 <b>단축어 ‘' + esc(cfg.shortcut) + '’</b>을 실행할 수 없을 때(단축어가 없거나, 홈 화면 앱에서 막힌 경우) 나옵니다.'
    : (cfg.mode === 'scheme'
      ? '저장한 <b>앱 링크</b>(<code>' + esc(cfg.scheme) + '</code>)로 앱이 열리지 않을 때 나옵니다.'
      : '아이폰에서 앱이 바로 열리지 않았습니다.');
  return '<div style="font-size:13px;font-weight:800;color:var(--v7ink)">앱이 자동으로 열리지 않았어요</div>'
    + '<div class="note" style="padding:4px 0 0">' + why + ' 아래 <b>[App Store에서 열기]</b>로 출석 앱 페이지를 열고, 설치돼 있으면 [열기]를 누르세요.</div>'
    + '<div class="btnrow" style="padding-top:9px">'
    + '<a class="btn sm" href="' + ATTEND.iosStore + '" target="_blank" rel="noopener">App Store에서 열기</a>'
    + '<button class="btn sm line" type="button" id="attCfgJump">실행 방법 바꾸기</button>'
    + '</div>'
    + '<div class="note" style="padding:8px 0 0">단축어를 쓰려면: 단축어 앱 → <b>+</b> → ‘앱 열기’ → <b>연암공과대학교 전자출결</b> 선택 → 이름을 <code>' + esc(cfg.shortcut) + '</code>으로 저장 → 위 [실행 방법 바꾸기]에서 <b>단축어 실행</b> 선택.</div>';
}

function attendFallbackHTML(){
  return '<div id="attFallback" hidden style="margin-top:10px;border:1px solid var(--v7line2);border-radius:10px;padding:12px;background:var(--warmbg2)"></div>';
}
