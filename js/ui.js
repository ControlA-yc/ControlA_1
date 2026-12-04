const ICONS = {
  home:'<path d="M3 10.5 12 3l9 7.5V20a1 1 0 0 1-1 1h-5v-6h-6v6H4a1 1 0 0 1-1-1z"/>',
  calendar:'<rect x="3" y="4.5" width="18" height="16.5" rx="3"/><path d="M3 9.5h18M8 2.5v4M16 2.5v4"/>',
  note:'<path d="M14.5 3H6a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8.5z"/><path d="M14 3v6h6M8 13h8M8 17h5"/>',
  bell:'<path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9"/><path d="M10.3 21a1.94 1.94 0 0 0 3.4 0"/>',
  meal:'<path d="M4 3v7a3 3 0 0 0 6 0V3M7 3v18M17 21V3c-2.2 0-4 2.5-4 6v5h4"/>',
  settings:'<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06A1.65 1.65 0 0 0 4.68 15a1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06A1.65 1.65 0 0 0 9 4.68a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06A1.65 1.65 0 0 0 19.4 9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 1 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z"/>',
  grid:'<rect x="3" y="3.5" width="18" height="17" rx="3"/><path d="M3 9.5h18M9 9.5v11M15 9.5v11"/>',
  plus:'<path d="M12 5v14M5 12h14"/>',
  x:'<path d="M18 6 6 18M6 6l12 12"/>',
  search:'<circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/>',
  chevronR:'<path d="m9 6 6 6-6 6"/>',
  chevronL:'<path d="m15 6-6 6 6 6"/>',
  pin:'<path d="M12 17v5M9 10.76V6h6v4.76a2 2 0 0 0 1.11 1.79l1.78.9A2 2 0 0 1 19 15.24V17H5v-1.76a2 2 0 0 1 1.11-1.79l1.78-.9A2 2 0 0 0 9 10.76z"/><path d="M8 3h8"/>',
  clock:'<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
  map:'<path d="M12 21s-7-6.2-7-12a7 7 0 0 1 14 0c0 5.8-7 12-7 12z"/><circle cx="12" cy="9" r="2.5"/>',
  user:'<circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/>',
  check:'<path d="m5 12.5 4.5 4.5L19 7"/>',
  trash:'<path d="M3 6h18M8 6V4h8v2M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"/>',
  edit:'<path d="M12 20h9"/><path d="M16.5 3.5a2.12 2.12 0 0 1 3 3L7 19l-4 1 1-4z"/>',
  refresh:'<path d="M21 12a9 9 0 1 1-2.64-6.36L21 8"/><path d="M21 3v5h-5"/>',
  external:'<path d="M14 4h6v6M20 4l-9 9"/><path d="M18 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h5"/>',
  file:'<path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z"/><path d="M14 3v5h5"/>',
  book:'<path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20V3H6.5A2.5 2.5 0 0 0 4 5.5z"/><path d="M4 19.5A2.5 2.5 0 0 0 6.5 22H20v-5"/>',
  target:'<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1"/>',
  star:'<path d="m12 3 2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1-4.4-4.3 6.1-.9z"/>',
  flag:'<path d="M4 22V4M4 4h13l-2 4 2 4H4"/>',
  list:'<path d="M9 6h11M9 12h11M9 18h11M4.5 6h.01M4.5 12h.01M4.5 18h.01"/>',
  eyeOff:'<path d="M3 3l18 18M10.6 10.6a2 2 0 0 0 2.8 2.8M9.9 5.1A10 10 0 0 1 12 5c6 0 10 7 10 7a17 17 0 0 1-3.2 3.9M6.6 6.6C3.9 8.4 2 12 2 12s4 7 10 7a9.7 9.7 0 0 0 5.4-1.6"/>',
  sun:'<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/>',
  download:'<path d="M12 3v12M7 10l5 5 5-5M5 21h14"/>',
  upload:'<path d="M12 21V9M7 14l5-5 5 5M5 3h14"/>',
  sparkle:'<path d="M12 3v4M12 17v4M3 12h4M17 12h4M6.3 6.3l2.5 2.5M15.2 15.2l2.5 2.5M6.3 17.7l2.5-2.5M15.2 8.8l2.5-2.5"/>'
};

function icon(name, cls){
  return '<svg class="ic' + (cls ? ' ' + cls : '') + '" viewBox="0 0 24 24" aria-hidden="true">' + (ICONS[name] || '') + '</svg>';
}

const NAV = [
  { id:'home', label:'홈', icon:'home' },
  { id:'timetable', label:'시간표', icon:'grid' },
  { id:'memos', label:'강의 메모', short:'메모', icon:'note' },
  { id:'calendar', label:'학사일정', short:'학사', icon:'calendar' },
  { id:'notices', label:'공지사항', short:'공지', icon:'bell' },
  { id:'meal', label:'학식', icon:'meal' }
];

const PAGES = {};

const UI = {
  mq: window.matchMedia('(min-width: 1024px)'),
  get desktop(){ return this.mq.matches; }
};

function brandMark(){
  return '<span class="brand-mark" aria-hidden="true"><svg viewBox="0 0 32 32"><defs><linearGradient id="bm" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#5ea8ff"/><stop offset="1" stop-color="#1846c9"/></linearGradient></defs><rect width="32" height="32" rx="9" fill="url(#bm)"/><path d="M9 21.5c3.5-1.2 5.5-4.4 6-9.5M15 12c2.2 4.6 5 7.6 8.5 9" stroke="#fff" stroke-width="2.4" fill="none" stroke-linecap="round"/><circle cx="15" cy="9.2" r="1.9" fill="#bfe0ff"/></svg></span>';
}

function renderShell(){
  const app = $('#app');
  const navItems = NAV.map(n => '<button type="button" class="nav-item" data-nav="' + n.id + '">' + icon(n.icon) + '<span>' + esc(UI.desktop ? n.label : (n.short || n.label)) + '</span></button>').join('');
  if (UI.desktop){
    app.className = 'app is-desktop';
    app.innerHTML = '<aside class="side">'
      + '<div class="side-brand">' + brandMark() + '<div><b>연암 캠퍼스 라이프</b><small>Yeonam Campus Life</small></div></div>'
      + '<button type="button" class="side-class" data-action="class">' + icon('user') + '<div><small>내 시간표</small><b id="classLabel"></b></div>' + icon('chevronR', 'sm') + '</button>'
      + '<nav class="side-nav" aria-label="주요 화면">' + navItems + '</nav>'
      + '<div class="side-foot"><button type="button" class="nav-item" data-nav="settings">' + icon('settings') + '<span>설정</span></button></div>'
      + '</aside>'
      + '<main class="main" id="main"></main>';
  } else {
    app.className = 'app is-mobile';
    app.innerHTML = '<header class="topbar"><div class="topbar-in">'
      + '<div class="top-title" id="topTitle"></div>'
      + '<div class="top-actions"><button type="button" class="chip-class" data-action="class" id="classLabel"></button>'
      + '<button type="button" class="icon-btn" data-nav="settings" aria-label="설정">' + icon('settings') + '</button></div>'
      + '</div></header>'
      + '<main class="main" id="main"></main>'
      + '<nav class="tabbar" aria-label="주요 화면">' + navItems + '</nav>';
  }
  if (!app._bound){ app._bound = true; app.addEventListener('click', onShellClick); }
  syncShell();
}

function onShellClick(e){
  const nav = e.target.closest('[data-nav]');
  if (nav){ go(nav.getAttribute('data-nav')); return; }
  const act = e.target.closest('[data-action="class"]');
  if (act) openClassPicker();
}

function syncShell(){
  $$('[data-nav]').forEach(b => b.classList.toggle('on', b.getAttribute('data-nav') === state.view));
  const cl = $('#classLabel');
  if (cl) cl.textContent = timetableLabel(activeTimetable());
  const tt = $('#topTitle');
  if (tt){
    const n = NAV.find(x => x.id === state.view);
    tt.innerHTML = state.view === 'home'
      ? brandMark() + '<b>연암 캠퍼스 라이프</b>'
      : '<b>' + esc(n ? n.label : '설정') + '</b>';
  }
}

function go(view, opts){
  if (!PAGES[view]) view = 'home';
  state.view = view;
  if (location.hash.slice(1) !== view) history.replaceState(null, '', '#' + view);
  syncShell();
  render(opts);
  window.scrollTo(0, 0);
  const m = $('#main'); if (m) m.scrollTop = 0;
}

function render(opts){
  const main = $('#main');
  if (!main) return;
  PAGES[state.view].render(main, opts || {});
}

function rerender(){ if ($('#main')) render(); }

function pageHead(title, sub, actions){
  return '<div class="page-head"><div><h1>' + esc(title) + '</h1>' + (sub ? '<p>' + sub + '</p>' : '') + '</div>'
    + (actions ? '<div class="page-actions">' + actions + '</div>' : '') + '</div>';
}

let PANEL_RETURN = null;
let PANEL_CLOSE_CB = null;

function openPanel(title, html, opts){
  const o = opts || {};
  closePanel(true);
  PANEL_RETURN = document.activeElement;
  PANEL_CLOSE_CB = o.onClose || null;
  const layer = document.createElement('div');
  layer.className = 'layer ' + (UI.desktop ? 'as-modal' : 'as-sheet') + (o.wide ? ' wide' : '');
  layer.id = 'layer';
  layer.innerHTML = '<div class="layer-bg" data-close></div>'
    + '<section class="panel" role="dialog" aria-modal="true" aria-labelledby="panelTitle">'
    + (UI.desktop ? '' : '<div class="grip"></div>')
    + '<header class="panel-head"><h2 id="panelTitle">' + esc(title) + '</h2><button type="button" class="icon-btn" data-close aria-label="닫기">' + icon('x') + '</button></header>'
    + '<div class="panel-body" id="panelBody">' + html + '</div>'
    + (o.footer ? '<footer class="panel-foot">' + o.footer + '</footer>' : '')
    + '</section>';
  document.body.appendChild(layer);
  document.body.classList.add('locked');
  layer.addEventListener('click', function(e){ if (e.target.closest('[data-close]')) closePanel(); });
  requestAnimationFrame(() => layer.classList.add('on'));
  setTimeout(function(){
    const f = layer.querySelector('[autofocus]') || layer.querySelector('.panel-body input, .panel-body select, .panel-body textarea');
    if (f && UI.desktop) f.focus({ preventScroll:true });
  }, 60);
  return layer;
}

function closePanel(silent){
  const layer = $('#layer');
  if (!layer) return;
  layer.id = '';
  layer.classList.remove('on');
  document.body.classList.remove('locked');
  setTimeout(() => layer.remove(), 220);
  const cb = PANEL_CLOSE_CB; PANEL_CLOSE_CB = null;
  if (!silent){
    if (cb) cb();
    if (PANEL_RETURN && document.body.contains(PANEL_RETURN)) try{ PANEL_RETURN.focus({ preventScroll:true }); }catch(e){}
  }
}

document.addEventListener('keydown', function(e){ if (e.key === 'Escape' && $('#layer')) closePanel(); });

function toast(msg){
  let t = $('#toast');
  if (!t){ t = document.createElement('div'); t.id = 'toast'; t.className = 'toast'; t.setAttribute('role', 'status'); document.body.appendChild(t); }
  t.textContent = msg;
  t.classList.add('on');
  clearTimeout(t._h);
  t._h = setTimeout(() => t.classList.remove('on'), 2200);
}

function confirmPanel(title, message, okLabel, onOk){
  openPanel(title, '<p class="confirm-msg">' + esc(message) + '</p>', {
    footer:'<button type="button" class="btn ghost" data-close>취소</button><button type="button" class="btn danger" id="confirmOk">' + esc(okLabel) + '</button>'
  });
  $('#confirmOk').addEventListener('click', function(){ closePanel(true); onOk(); });
}

function emptyState(ic, title, text, action){
  return '<div class="empty">' + icon(ic, 'lg') + '<b>' + esc(title) + '</b>' + (text ? '<p>' + text + '</p>' : '') + (action || '') + '</div>';
}

