/*!
 * honeybot-install-helper.js — Ai 허니봇 설치·알림 도우미 (의존성 없음, 약 9KB)
 *
 * 하는 일
 *  1) 카톡·에타·인스타 등 앱 안 브라우저를 감지해 "브라우저로 열기"를 띄운다
 *     - 카카오톡: kakaotalk://web/openExternal?url=… 로 외부 브라우저 호출
 *     - 그 밖의 안드로이드 앱: intent:// 로 크롬 열기
 *     - 그 밖의 아이폰 앱: "Safari로 열기" 안내 + 링크 복사
 *  2) 아이폰 사파리에서 홈 화면에 추가하는 3단계 안내를 띄운다
 *  3) 안드로이드 크롬에서는 beforeinstallprompt로 "설치" 버튼을 띄운다
 *  4) 홈 화면 앱(또는 안드로이드 일반 브라우저)일 때만 푸시를 부드럽게 묻는다
 *     - 버튼을 누른 그 순간에 Notification.requestPermission()을 부른다(아이폰 필수)
 *  5) 모든 단계를 track(이벤트, 속성)으로 넘겨 실제 설치·푸시 퍼널을 잴 수 있게 한다
 *
 * 쓰는 법 (앱의 기존 스크립트 뒤에)
 *   <script src="./honeybot-install-helper.js"></script>
 *   <script>
 *     HoneybotInstall.init({
 *       subscribePush: async () => { await 기존푸시구독함수(); },   // 권한이 granted일 때만 불림
 *       eventEndpoint: '/api/event',                               // 선택: sendBeacon으로 이벤트 전송
 *     });
 *   </script>
 *   더보기 메뉴의 "앱 설치 방법" 버튼에서는 HoneybotInstall.showInstallGuide({ force: true })
 *   키워드를 처음 저장했을 때는 HoneybotInstall.askPush({ force: true })
 *
 * v14: Ai 허니봇 인앱 첫 적용 — 시트 색·글꼴만 앱(#0f2347, Pretendard 계열)에 맞춤. 문구·동작 동일.
 * v41-7: 첫 진입에 시트(화면을 덮는 안내)를 띄우던 것을 **홈 맨 위 한 줄 배너**로 바꿨다.
 *   · 홈 화면 앱(standalone)으로 실행 중이면 배너를 절대 띄우지 않는다
 *   · 배너를 닫으면 이 기기에서 14일 동안 다시 띄우지 않는다(hbi_v1_snooze_banner)
 *   · 아이폰 Safari=공유→홈 화면에 추가 안내 · 안드로이드 Chrome=설치 버튼(beforeinstallprompt)
 *     · 카톡·에타 등 앱 안 브라우저=Safari/Chrome으로 열기 안내를 배너에서 먼저
 *   · 자리는 index.html 의 renderHome 이 정한다(맨 위). 화면을 다시 그려도 mountBanner 가 되찾는다.
 */
(function (global) {
  'use strict';

  var KEY = 'hbi_v1_';
  var DAY = 86400000;

  // ---------------------------------------------------------------- 환경 판별 (순수 함수, 테스트 가능)
  function detect(ua, extra) {
    ua = String(ua || '');
    extra = extra || {};
    var low = ua.toLowerCase();
    var isIPadOS = /macintosh/.test(low) && (extra.maxTouchPoints || 0) > 1;
    var isIOS = /iphone|ipad|ipod/.test(low) || isIPadOS;
    var isAndroid = /android/.test(low);
    var otherIOSBrowser = /crios|fxios|edgios|opios|whale/.test(low);
    var inApp = null;
    if (/kakaotalk/.test(low)) inApp = 'kakao';
    else if (/everytime/.test(low)) inApp = 'everytime';
    else if (/instagram/.test(low)) inApp = 'instagram';
    else if (/fban|fbav|fb_iab|fbios/.test(low)) inApp = 'facebook';
    else if (/naver\(inapp/.test(low)) inApp = 'naver';
    else if (/\bline\//.test(low)) inApp = 'line';
    else if (/\bband\//.test(low)) inApp = 'band';
    else if (/daumapps/.test(low)) inApp = 'daum';
    else if (isAndroid && /;\s?wv\)/.test(low)) inApp = 'webview';
    else if (isIOS && !isIPadOS && !/safari\//.test(low) && !otherIOSBrowser) inApp = 'webview';
    var m = ua.match(/OS (\d+)[_.](\d+)/);
    var iosVer = isIOS && m ? parseFloat(m[1] + '.' + m[2]) : null;
    return {
      os: isIOS ? 'ios' : (isAndroid ? 'android' : 'other'),
      inApp: inApp,
      iosVer: iosVer,
      iosSafari: isIOS && !inApp && !otherIOSBrowser,
      iosPushOk: isIOS ? (iosVer == null || iosVer >= 16.4) : null
    };
  }

  // ---------------------------------------------------------------- 작은 도우미
  function store(k, v) {
    try {
      if (v === undefined) return global.localStorage.getItem(KEY + k);
      global.localStorage.setItem(KEY + k, String(v));
    } catch (e) { return null; }
  }
  function snoozed(k) { var t = +store('snooze_' + k); return t && Date.now() < t; }
  function snooze(k, days) { store('snooze_' + k, Date.now() + days * DAY); }
  /* v41-7 — 설치 배너를 닫으면 이 기기에서 14일 동안 다시 띄우지 않는다(요청: 닫으면 14일). */
  var BANNER_DAYS = 14;
  /* v28 — 이번 세션에서 '나중에'를 누른 안내는 다시 띄우지 않는다(localStorage 는 세션을 넘어가므로 sessionStorage). */
  function laterThisSession(k) { try { global.sessionStorage.setItem(KEY + 'later_' + k, '1'); } catch (e) {} }
  function lateredThisSession(k) { try { return global.sessionStorage.getItem(KEY + 'later_' + k) === '1'; } catch (e) { return false; } }
  function isStandalone() {
    try {
      if (global.navigator.standalone === true) return true;
      return !!(global.matchMedia && global.matchMedia('(display-mode: standalone)').matches);
    } catch (e) { return false; }
  }
  function pushSupported() {
    return 'Notification' in global && 'serviceWorker' in global.navigator && 'PushManager' in global;
  }
  function el(tag, cls, text) {
    var e = global.document.createElement(tag);
    if (cls) e.className = cls;
    if (text != null) e.textContent = text;
    return e;
  }

  var ICON = {
    share: '<svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><path d="M12 3v12M7.5 7.5 12 3l4.5 4.5" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/><path d="M8 11H6a1 1 0 0 0-1 1v8a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1v-8a1 1 0 0 0-1-1h-2" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>',
    add: '<svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><rect x="4" y="4" width="16" height="16" rx="4" fill="none" stroke="currentColor" stroke-width="2"/><path d="M12 8v8M8 12h8" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>',
    home: '<svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><path d="M4 11 12 4l8 7v8a1 1 0 0 1-1 1h-5v-6h-4v6H5a1 1 0 0 1-1-1z" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/></svg>',
    bell: '<svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true"><path d="M6 16V11a6 6 0 1 1 12 0v5l1.5 2h-15z" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/><path d="M10 20a2 2 0 0 0 4 0" fill="none" stroke="currentColor" stroke-width="2"/></svg>'
  };

  function css(theme) {
    if (global.document.getElementById('hbi-style')) return;
    var FONT = '-apple-system,BlinkMacSystemFont,"Apple SD Gothic Neo","Pretendard","Noto Sans KR","Malgun Gothic",sans-serif';
    var s = el('style'); s.id = 'hbi-style';
    s.textContent =
      // v29 — 다크모드: 아이폰(prefers-color-scheme)·갤럭시(강제 다크) 모두에서 흰 시트에 흰 글자가 되지 않도록
      'html{color-scheme:light dark}' +
      '.hbi-back{position:fixed;inset:0;background:rgba(10,18,36,.45);z-index:2147483000;display:flex;align-items:flex-end;justify-content:center}' +
      '.hbi-sheet{--hbi-bg:#fff;--hbi-ink:#16202c;--hbi-sub:#5b6472;--hbi-hint:#7b8494;--hbi-line:#e6e8ec;--hbi-sec:#f2f4f7;--hbi-secink:#3d4a5c;--hbi-soft:#eaeff8;width:100%;max-width:480px;background:var(--hbi-bg);color:var(--hbi-ink);border-radius:18px 18px 0 0;padding:20px 20px calc(18px + env(safe-area-inset-bottom));box-shadow:0 -8px 30px rgba(0,0,0,.18);font:15px/1.55 ' + FONT + ';letter-spacing:-.2px}' +
      '@media (prefers-color-scheme: dark){html:not([data-theme="light"]) .hbi-sheet{--hbi-bg:#151d27;--hbi-ink:#e9eef6;--hbi-sub:#a9b5c5;--hbi-hint:#8e9aab;--hbi-line:#28323f;--hbi-sec:#1f2933;--hbi-secink:#dbe7f7;--hbi-soft:#1b2430}}' +
      'html[data-theme="dark"] .hbi-sheet{--hbi-bg:#151d27;--hbi-ink:#e9eef6;--hbi-sub:#a9b5c5;--hbi-hint:#8e9aab;--hbi-line:#28323f;--hbi-sec:#1f2933;--hbi-secink:#dbe7f7;--hbi-soft:#1b2430}' +
      '.hbi-title{font-size:18px;font-weight:700;margin:0 0 6px}' +
      '.hbi-body{margin:0 0 14px;color:var(--hbi-sub)}' +
      '.hbi-steps{list-style:none;margin:0 0 14px;padding:0}' +
      '.hbi-step{display:flex;gap:12px;align-items:flex-start;padding:10px 0;border-top:1px solid var(--hbi-line)}' +
      '.hbi-step:first-child{border-top:0}' +
      '.hbi-no{flex:none;width:24px;height:24px;border-radius:50%;background:' + theme + ';color:#fff;font-size:13px;font-weight:700;display:flex;align-items:center;justify-content:center}' +
      '.hbi-ico{display:inline-flex;vertical-align:-5px;color:' + theme + ';margin:0 2px}' +
      '.hbi-hint{display:block;font-size:13px;color:var(--hbi-hint)}' +
      '.hbi-btn{display:block;width:100%;border:0;border-radius:12px;padding:14px;font:inherit;font-weight:700;cursor:pointer;margin-top:8px}' +
      '.hbi-pri{background:' + theme + ';color:#fff}' +
      '.hbi-sec{background:var(--hbi-sec);color:var(--hbi-secink)}' +
      '.hbi-note{font-size:12.5px;color:var(--hbi-hint);margin:10px 0 0}' +
      '.hbi-bellwrap{width:44px;height:44px;border-radius:12px;background:var(--hbi-soft);color:' + theme + ';display:flex;align-items:center;justify-content:center;margin-bottom:10px}' +
      // v41-7 — 홈 맨 위 설치 배너(앱의 색 토큰을 그대로 써서 라이트·다크 모두에서 읽힌다)
      '.hbi-nb{display:flex;align-items:center;gap:9px;margin:10px 16px 0;padding:9px 8px 9px 12px;border-radius:11px;background:var(--wcard,#f2f4f8);color:var(--v7ink,#111827);font:12.5px/1.45 ' + FONT + ';letter-spacing:-.02em}' +
      '.hbi-nb-t{flex:1;min-width:0}' +
      '.hbi-nb-h{font-size:12.5px;font-weight:800;line-height:1.35;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden;word-break:keep-all}' +
      '.hbi-nb-s{font-size:11px;font-weight:600;color:var(--v7muted,#6b7280);line-height:1.35;margin-top:1px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}' +
      '.hbi-nb-a{flex:none;border:0;border-radius:8px;padding:7px 10px;font:inherit;font-size:11.5px;font-weight:800;background:var(--solid,#0f2347);color:var(--solidink,#fff);cursor:pointer;white-space:nowrap}' +
      '.hbi-nb-x{flex:none;border:0;background:none;color:var(--v7sub,#8b95a3);font:400 17px/1 ' + FONT + ';padding:5px 4px;cursor:pointer}'
;
    global.document.head.appendChild(s);
  }

  // ---------------------------------------------------------------- 본체
  var H = {
    detect: detect,
    env: null,
    opts: null,
    _deferred: null,
    _go: function (url) { global.location.href = url; },
    track: function (name, props) {
      var o = H.opts || {};
      var p = Object.assign({ os: H.env && H.env.os, inApp: H.env && H.env.inApp, standalone: isStandalone() }, props || {});
      try { if (typeof o.track === 'function') o.track(name, p); } catch (e) {}
      if (o.eventEndpoint && global.navigator.sendBeacon) {
        try { global.navigator.sendBeacon(o.eventEndpoint, JSON.stringify({ e: name, p: p, t: Date.now() })); } catch (e) {}
      }
    },

    /* ------------------------------------------------ v41-7 홈 맨 위 설치 배너 */
    envOf: function () {
      if (H.env) return H.env;
      H.env = detect(global.navigator.userAgent, { maxTouchPoints: global.navigator.maxTouchPoints });
      return H.env;
    },

    /* 지금 이 환경에서 배너에 뭐라고 쓸지. null 이면 배너를 그리지 않는다. */
    bannerInfo: function (env) {
      env = env || H.envOf();
      if (!env) return null;
      if (env.inApp) {
        var names = { kakao: '카카오톡', everytime: '에브리타임', instagram: '인스타그램', facebook: '페이스북', naver: '네이버 앱', line: '라인', band: '밴드', daum: '다음 앱', webview: '앱' };
        var nm = names[env.inApp] || '앱';
        var whereRo = (env.os === 'android' ? 'Chrome으로' : 'Safari로');
        return { kind: 'inapp', key: 'inapp-' + env.inApp,
          title: nm + ' 안에서는 홈 화면 추가가 안 돼요',
          sub: whereRo + ' 열면 설치할 수 있어요',
          action: whereRo + ' 열기',
          run: function () { H._inAppSheet(); } };
      }
      if (env.os === 'ios') return { kind: 'ios', key: 'ios',
        title: '홈 화면에 추가하면 공지 알림을 받아요',
        sub: '공유 → 홈 화면에 추가',
        action: '방법 보기',
        run: function () { H.showInstallGuide({ force: true }); } };
      if (env.os === 'android') {
        var ready = !!H._deferred;
        return { kind: 'android', key: 'android-' + (ready ? 'install' : 'guide'),
          title: '홈 화면에 설치하면 공지 알림을 받아요',
          sub: ready ? '주소창 없이 앱처럼 열려요' : '메뉴 ⋮ → 앱 설치·홈 화면에 추가',
          action: ready ? '설치' : '방법 보기',
          run: ready ? function () { H._promptInstall(); } : function () { H.showInstallGuide({ force: true }); } };
      }
      return null; // 데스크톱처럼 홈 화면이 없는 곳에서는 띄우지 않는다
    },

    /* 배너를 띄울 조건: 홈 화면 앱이 아니고 · 휴대폰이고 · 닫은 지 14일이 지났을 때 */
    bannerState: function () {
      if (isStandalone()) return null;                 // 홈 화면 앱으로 실행 중이면 절대 안 띄운다
      var env = H.envOf();
      if (!env || (env.os !== 'ios' && env.os !== 'android')) return null;
      var info = H.bannerInfo(env);
      if (!info) return null;
      if (snoozed('banner')) return null;              // 배너의 × 로 닫음(14일)
      if (env.inApp ? snoozed('inapp') : snoozed('install')) return null; // 예전 안내를 닫아 둔 기기
      return info;
    },

    /* index.html 의 renderHome 이 홈 맨 위에 붙인다. 화면을 다시 그려도 이 함수가 자리를 되찾는다. */
    mountBanner: function (host) {
      if (!H._inited || !global.document || !global.document.body) return null;
      host = host || global.document.getElementById('view-home');
      if (!host) return null;
      var st = H.bannerState();
      var cur = H._banner;
      if (!st) { H._bannerRemove(); return null; }
      if (cur && H._bannerKey === st.key && cur.getAttribute('data-hbi-banner') === st.key) {
        if (host.firstChild !== cur) host.insertBefore(cur, host.firstChild);
        return cur;
      }
      H._bannerRemove();
      var n = H._bannerBuild(st);
      H._banner = n;
      H._bannerKey = st.key;
      host.insertBefore(n, host.firstChild);
      H.track('hbi_install_banner_shown', { kind: st.kind });
      return n;
    },

    refreshBanner: function () {
      return H.mountBanner();
    },

    _bannerRemove: function () {
      var n = H._banner;
      if (n && n.parentNode) n.parentNode.removeChild(n);
      H._banner = null;
      H._bannerKey = null;
    },

    _bannerBuild: function (st) {
      var d = global.document;
      var bar = el('div', 'hbi-nb');
      bar.setAttribute('role', 'region');
      bar.setAttribute('aria-label', '앱 설치 안내');
      bar.setAttribute('data-hbi-banner', st.key);
      var t = el('div', 'hbi-nb-t');
      t.appendChild(el('div', 'hbi-nb-h', st.title));
      t.appendChild(el('div', 'hbi-nb-s', st.sub));
      bar.appendChild(t);
      var b = el('button', 'hbi-nb-a', st.action); b.type = 'button';
      b.addEventListener('click', function () {
        H.track('hbi_install_banner_click', { kind: st.kind, action: st.action });
        st.run();
      });
      var x = el('button', 'hbi-nb-x', '×'); x.type = 'button';
      x.setAttribute('aria-label', '설치 안내 닫기');
      x.addEventListener('click', function () { H.bannerDismiss('x'); });
      bar.appendChild(b);
      bar.appendChild(x);
      return bar;
    },

    /* 배너 닫기 — 이 기기에서 14일 동안 다시 안 띄운다(다른 기기·브라우저는 그대로) */
    bannerDismiss: function (how) {
      var env = H.envOf();
      snooze('banner', BANNER_DAYS);
      snooze(env && env.inApp ? 'inapp' : 'install', BANNER_DAYS);
      H.track('hbi_install_banner_dismiss', { how: how || 'x' });
      H._bannerRemove();
    },

    init: function (opts) {
      H.opts = Object.assign({
        theme: '#0f2347', appName: 'Ai 허니봇', snoozeDays: 3, pushAskDelayMs: 4000,
        subscribePush: null, track: null, eventEndpoint: null
      }, opts || {});
      H.env = detect(global.navigator.userAgent, { maxTouchPoints: global.navigator.maxTouchPoints });
      css(H.opts.theme);
      H._inited = true;
      var first = !store('seen');
      store('seen', Date.now());
      H.track('hbi_visit', { first: first, iosVer: H.env.iosVer });

      global.addEventListener('beforeinstallprompt', function (e) {
        e.preventDefault();
        H._deferred = e;
        H.track('hbi_install_prompt_available');
        /* v41-7 — 아래 고정 바 대신 홈 맨 위 배너의 버튼이 [설치]로 바뀐다 */
        if (!H.env.inApp) H.refreshBanner();
      });
      global.addEventListener('appinstalled', function () {
        H.track('hbi_installed');
        snooze('banner', BANNER_DAYS);   /* v41-7 — 설치했으니 브라우저 탭에서도 다시 안 띄운다 */
        H._bannerRemove();
      });

      /* v41-7 — 첫 진입에는 시트를 띄우지 않는다. 홈 맨 위 배너 하나로만 안내한다.
         (시트는 배너의 [방법 보기]·[브라우저로 열기]를 눌렀을 때만, 그리고 더보기 › 앱 설치 방법에서만 연다) */
      H.refreshBanner();
      if (H._canAskPush()) {
        H._askWhenFree(H.opts.pushAskDelayMs, 24);
      }
      return H.env;
    },

    _canAskPush: function () {
      if (!pushSupported() || H.env.inApp) return false;
      if (H.env.os === 'ios' && !isStandalone()) return false; // 아이폰은 홈 화면 앱에서만 웹 푸시 가능
      return global.Notification.permission === 'default';
    },

    _close: function (sel) {
      var n = global.document.querySelector(sel || '.hbi-back');
      if (n && n.parentNode) n.parentNode.removeChild(n);
      // v28 — 떠나기 전에 초점이 있던 자리로 돌려준다(앱의 선택창을 가리지 않게)
      var back = H._return; H._return = null;
      try { if (back && back.focus && global.document.body.contains(back)) back.focus(); } catch (e) {}
    },

    /* v28 — 앱의 선택창·입력창이 열려 있는 동안에는 안내를 미룬다.
       (#sheet 는 앱의 학과·반 선택·학식 등 모든 시트, .hbi-back 은 도우미 자신의 시트) */
    _appBusy: function () {
      try {
        var d = global.document;
        if (d.querySelector('#sheet.on') || d.querySelector('.hbi-back')) return true;
        var a = d.activeElement;
        if (a && /^(INPUT|SELECT|TEXTAREA)$/.test(a.tagName)) return true;
        if (a && a.isContentEditable) return true;
        if (d.querySelector('input:focus, select:focus, textarea:focus')) return true;
        if (d.body && d.body.classList && d.body.classList.contains('sheet-open')) return true;
      } catch (e) {}
      return false;
    },

    /* 열려 있으면 비켜 줄 때까지 미루고 보여 준다. tries 가 0 이면 포기(나중에 직접 켜면 된다). */
    _askWhenFree: function (delayMs, tries) {
      if (H._askTimer) return;
      var left = (typeof tries === 'number') ? tries : 20;
      H._askTimer = global.setTimeout(function () {
        H._askTimer = null;
        if (!H._canAskPush() || snoozed('push') || lateredThisSession('push')) return;
        if (H._appBusy()) { if (left > 0) H._askWhenFree(1500, left - 1); return; }
        H.askPush();
      }, delayMs);
    },

    _sheet: function (id, title, body, build) {
      H._close();
      try { if (global.document.activeElement && global.document.activeElement !== global.document.body) H._return = global.document.activeElement; } catch (e) {}
      var back = el('div', 'hbi-back');
      var sheet = el('div', 'hbi-sheet');
      sheet.setAttribute('role', 'dialog'); sheet.setAttribute('aria-modal', 'true');
      sheet.setAttribute('aria-labelledby', 'hbi-t-' + id); sheet.setAttribute('data-hbi', id);
      var t = el('p', 'hbi-title', title); t.id = 'hbi-t-' + id;
      sheet.appendChild(t);
      if (body) sheet.appendChild(el('p', 'hbi-body', body));
      build(sheet);
      back.appendChild(sheet);
      back.addEventListener('click', function (e) { if (e.target === back) H._close(); });
      if (!H._esc) {
        H._esc = function (e) { if (e.key === 'Escape') H._close(); };
        global.document.addEventListener('keydown', H._esc);
      }
      global.document.body.appendChild(back);
      var b = sheet.querySelector('button'); if (b && b.focus) b.focus();
      return sheet;
    },

    _btn: function (parent, cls, label, fn) {
      var b = el('button', 'hbi-btn ' + cls, label); b.type = 'button';
      b.addEventListener('click', fn); parent.appendChild(b); return b;
    },

    _inAppSheet: function () {
      var env = H.env, url = global.location.href;
      var names = { kakao: '카카오톡', everytime: '에브리타임', instagram: '인스타그램', facebook: '페이스북', naver: '네이버 앱', line: '라인', band: '밴드', daum: '다음 앱', webview: '이 앱' };
      var name = names[env.inApp] || '이 앱';
      H.track('hbi_inapp_shown', { app: env.inApp });
      H._sheet('inapp', name + ' 안에서는 설치·알림이 안 돼요',
        '브라우저로 열면 홈 화면에 추가하고 장학·근로 공지 알림을 받을 수 있어요.', function (s) {
          if (env.inApp === 'kakao') {
            H._btn(s, 'hbi-pri', '브라우저로 열기', function () {
              H.track('hbi_inapp_escape', { how: 'kakao_scheme' });
              H._go('kakaotalk://web/openExternal?url=' + encodeURIComponent(url));
            });
          } else if (env.os === 'android') {
            H._btn(s, 'hbi-pri', 'Chrome으로 열기', function () {
              H.track('hbi_inapp_escape', { how: 'android_intent' });
              var u = global.location;
              H._go('intent://' + u.host + u.pathname + u.search + u.hash +
                '#Intent;scheme=https;package=com.android.chrome;S.browser_fallback_url=' + encodeURIComponent(url) + ';end');
            });
            s.appendChild(el('p', 'hbi-note', '안 열리면 오른쪽 위 ⋮ 메뉴에서 "다른 브라우저로 열기"를 눌러 주세요.'));
          } else {
            var steps = el('ol', 'hbi-steps');
            var li = el('li', 'hbi-step'); li.appendChild(el('span', 'hbi-no', '1'));
            li.appendChild(el('span', null, '화면 아래나 위의 ⋯ 또는 공유 버튼을 누르고 "Safari로 열기"를 고르세요.'));
            steps.appendChild(li); s.appendChild(steps);
            var copy = H._btn(s, 'hbi-pri', '링크 복사', function () {
              H.track('hbi_inapp_escape', { how: 'copy_link' });
              var done = function () { copy.textContent = '복사했어요. Safari 주소창에 붙여 넣으세요'; };
              try {
                global.navigator.clipboard.writeText(url).then(done, function () { global.prompt && global.prompt('이 링크를 복사하세요', url); });
              } catch (e) { if (global.prompt) global.prompt('이 링크를 복사하세요', url); }
            });
          }
          H._btn(s, 'hbi-sec', '그냥 여기서 볼게요', function () {
            H.track('hbi_inapp_dismiss'); snooze('inapp', 1); H._close();
            if (H._banner) H.bannerDismiss('inapp_here');   /* v41-7 — 배너도 같이 접는다(14일) */
          });
        });
    },

    showInstallGuide: function (o) {
      o = o || {};
      if (isStandalone() && !o.force) return;
      var env = H.env || detect(global.navigator.userAgent);
      if (env.os !== 'ios') {
        if (H._deferred) return H._promptInstall();
        H._sheet('guide', '홈 화면에 추가하기', null, function (s) {
          s.appendChild(el('p', 'hbi-body', '브라우저 메뉴(⋮)에서 "홈 화면에 추가" 또는 "앱 설치"를 눌러 주세요.'));
          H._btn(s, 'hbi-sec', '닫기', function () { H._close(); });
        });
        return;
      }
      H.track('hbi_ios_guide_shown', { manual: !!o.force });
      H._sheet('guide', '홈 화면에 추가하면 앱처럼 써요',
        '아이폰은 홈 화면에서 열어야 공지 알림을 받을 수 있어요.', function (s) {
          var steps = el('ol', 'hbi-steps');
          var rows = [
            ['아래쪽 ', 'share', ' 공유 버튼을 누르세요', '안 보이면 ⋯ 버튼 → 공유', '아래에 나침반(Safari) 버튼이 보이면 먼저 눌러 사파리로 여세요'],
            ['', 'add', ' "홈 화면에 추가"를 누르세요', '안 보이면 목록을 위로 올려 보세요'],
            ['오른쪽 위 "추가" → 홈 화면의 ', 'home', ' 허니봇 아이콘으로 여세요', null]
          ];
          rows.forEach(function (r, i) {
            var li = el('li', 'hbi-step');
            li.appendChild(el('span', 'hbi-no', String(i + 1)));
            var t = el('span');
            t.appendChild(global.document.createTextNode(r[0]));
            var ic = el('span', 'hbi-ico'); ic.innerHTML = ICON[r[1]]; t.appendChild(ic);
            t.appendChild(global.document.createTextNode(r[2]));
            if (r[3]) t.appendChild(el('span', 'hbi-hint', r[3]));
            if (r[4]) t.appendChild(el('span', 'hbi-hint', r[4]));
            li.appendChild(t); steps.appendChild(li);
          });
          s.appendChild(steps);
          H._btn(s, 'hbi-pri', '알겠어요', function () {
            H.track('hbi_ios_guide_ok'); snooze('install', 1); snooze('banner', BANNER_DAYS); H._close(); H.refreshBanner();
          });
          H._btn(s, 'hbi-sec', '나중에', function () {
            H.track('hbi_ios_guide_dismiss'); snooze('install', H.opts ? H.opts.snoozeDays : 3); snooze('banner', BANNER_DAYS); H._close(); H.refreshBanner();
          });
          if (env.iosPushOk === false) s.appendChild(el('p', 'hbi-note', '알림은 iOS 16.4 이상에서 받을 수 있어요. 설정 → 일반 → 소프트웨어 업데이트를 확인해 주세요.'));
        });
    },

    _promptInstall: function () {
      var d = H._deferred; if (!d) return;
      H.track('hbi_install_prompt_click');
      d.prompt();
      Promise.resolve(d.userChoice).then(function (c) {
        var outcome = c && c.outcome;
        H.track('hbi_install_prompt_result', { outcome: outcome });
        H._deferred = null;
        /* v41-7 — 설치는 홈 맨 위 배너가 맡는다. 브라우저 설치창을 한 번 띄웠으면
           결과(설치·취소)와 상관없이 14일 동안 배너를 다시 띄우지 않는다. */
        H.bannerDismiss(outcome || 'prompt');
      });
    },

    askPush: function (o) {
      o = o || {};
      if (!o.force && (!H._canAskPush() || snoozed('push'))) return;
      if (lateredThisSession('push')) return;
      if (!pushSupported()) return;
      /* v28 — 앱의 선택창(학과·반)·입력창이 열려 있으면 초점을 빼앗지 않고 비켜 줄 때까지 미룬다 */
      if (H._appBusy()) { H._askWhenFree(700, 30); return; }
      H.track('hbi_push_ask_shown', { manual: !!o.force });
      H._sheet('push', '새 공지, 바로 알려 드릴까요?',
        '장학·근로·비교과처럼 고른 키워드 공지가 올라오면 알림을 보내요. 언제든 끌 수 있어요.', function (s) {
          var w = el('div', 'hbi-bellwrap'); w.innerHTML = ICON.bell; s.insertBefore(w, s.firstChild);
          H._btn(s, 'hbi-pri', '알림 받기', function () {
            H.track('hbi_push_click');
            // 버튼을 누른 이 순간에 바로 권한을 물어야 아이폰에서 창이 뜬다
            Promise.resolve(global.Notification.requestPermission()).then(function (perm) {
              H.track('hbi_push_result', { perm: perm });
              H._close();
              if (perm === 'granted' && typeof H.opts.subscribePush === 'function') {
                return Promise.resolve(H.opts.subscribePush()).then(
                  function () { H.track('hbi_push_subscribed'); },
                  function (err) { H.track('hbi_push_subscribe_error', { msg: String(err && err.message || err) }); });
              }
            });
          });
          H._btn(s, 'hbi-sec', '나중에', function () { H.track('hbi_push_later'); snooze('push', H.opts.snoozeDays); laterThisSession('push'); H._close(); });
        });
    }
  };

  global.HoneybotInstall = H;
  if (typeof module !== 'undefined' && module.exports) module.exports = H;
})(typeof window !== 'undefined' ? window : globalThis);
