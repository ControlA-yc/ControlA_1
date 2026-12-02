/* js/features/settings/diagnostics.js — 내 환경 보기(진단 복사) */

/* v15 — 실기기 확인용 '내 환경 보기' (사용자가 복사해 보낼 수 있게). 개인정보는 넣지 않는다. */
function v7EnvText(){
  const h = window.HoneybotInstall || null;
  const env = h ? h.env : null;
  const ua = navigator.userAgent || '';
  const standalone = (window.matchMedia && window.matchMedia('(display-mode: standalone)').matches) || window.navigator.standalone === true;
  const perm = (typeof Notification !== 'undefined' && Notification.permission) ? Notification.permission : 'unknown';
  const ios = /iPad|iPhone|iPod/.test(ua) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  const lines = [];
  lines.push('허니봇 ' + APP_VER + ' · 내 환경');
  lines.push('UA: ' + ua);
  lines.push('os: ' + ((env && env.os) || (ios ? 'ios(추정)' : 'unknown'))
    + ' · inApp: ' + ((env && env.inApp) || 'none')
    + ' · iosVer: ' + ((env && env.iosVer != null) ? env.iosVer : '-'));
  lines.push('standalone: ' + (standalone ? 'yes' : 'no') + ' (display-mode: ' + ((window.matchMedia && window.matchMedia('(display-mode: standalone)').matches) ? 'standalone' : '-') + ', navigator.standalone: ' + (window.navigator.standalone === true ? 'true' : window.navigator.standalone === false ? 'false' : 'n/a') + ')');
  lines.push('Notification.permission: ' + perm);
  lines.push('화면: ' + window.innerWidth + 'x' + window.innerHeight + ' @' + (window.devicePixelRatio || 1) + 'x · ' + (navigator.language || '-'));
  lines.push('시각: ' + new Date().toLocaleString('ko-KR', { timeZone: 'Asia/Seoul' }));
  return lines.join('\n');
}

function v7EnvHTML(){
  const text = v7EnvText();
  return '<div class="v7-sec"><div class="v7-h"><h2>내 환경 보기 <span>실기기 확인용</span></h2></div>'
    + '<div class="v7-card" style="padding:13px 15px">'
    + '<div class="v7-note" style="padding:0 0 8px">앱이 이상하게 보일 때 이 내용을 복사해 보내 주시면 원인을 찾기 쉬워요. 학번·비밀번호는 들어가지 않습니다.</div>'
    + '<pre id="envPre" style="margin:0;padding:10px 11px;background:var(--s2);border:1px solid var(--v7line2);border-radius:9px;font-size:11.5px;line-height:1.55;white-space:pre-wrap;word-break:break-all;color:var(--v7ink);max-height:260px;overflow:auto">' + esc(text) + '</pre>'
    + '<div class="btnrow" style="padding-top:10px"><button class="pill dark" type="button" id="envCopy">복사</button></div>'
    + '</div></div>';
}
