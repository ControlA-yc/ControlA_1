/* js/features/settings/theme.js — 화면 모드(시스템·라이트·다크) */

/* ---------- 더보기 ---------- */
/* v29 — 화면 모드(시스템 · 라이트 · 다크). 아이폰 다크모드 미적용·갤럭시 강제 다크 글자 안 보임 대응 */
const THEME_KEY = 'yc.theme.v1';

function themeMode(){
  try { const v = localStorage.getItem(THEME_KEY); return (v === 'light' || v === 'dark') ? v : 'system'; } catch(e){ return 'system'; }
}

function themeApply(mode){
  const m = (mode === 'light' || mode === 'dark') ? mode : 'system';
  try { if (m === 'system') localStorage.removeItem(THEME_KEY); else localStorage.setItem(THEME_KEY, m); } catch(e){}
  const root = document.documentElement;
  if (m === 'system') root.removeAttribute('data-theme'); else root.setAttribute('data-theme', m);
  return m;
}

const THEME_LABEL = { system:'시스템 설정', light:'라이트', dark:'다크' };

function v7ThemeRow(){
  const cur = themeMode();
  return '<div class="m-sec-h">화면</div>'
    + '<div class="m-group" style="padding:12px 15px">'
    + '<div style="font-size:13px;font-weight:700;color:var(--v7ink)">화면 모드 <span class="sub" style="font-weight:600">· ' + esc(THEME_LABEL[cur] || '시스템 설정') + '</span></div>'
    + '<div class="seg-line" style="padding:8px 0 0;display:flex;gap:6px">'
    + [['system','시스템'],['light','라이트'],['dark','다크']].map(function(o){
        return '<button type="button" data-thememode="' + o[0] + '"' + (cur === o[0] ? ' class="on"' : '') + '>' + o[1] + '</button>';
      }).join('')
    + '</div>'
    + '<div class="v7-note" style="padding-top:7px">아이폰·갤럭시의 다크모드 설정을 따라가거나(시스템), 여기서 직접 고를 수 있어요.</div>'
    + '</div>';
}
