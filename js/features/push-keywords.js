/* js/features/push-keywords.js — 관심 공지 키워드와 웹 푸시 구독 */

const KW_RULES = {
  '장학': (n) => n.cat === '장학' || /장학/.test(n.title),
  '취업': (n) => n.cat === '취업' || /채용|취업|인턴|트랙/.test(n.title),
  '비교과': (n) => n.cat === '비교과' || /비교과|모집|프로그램|특강|캠프|자격과정|경진/.test(n.title),
  '행사': (n) => n.cat === '행사' || /행사|축제|이벤트|공모/.test(n.title)
};

const KW_DESC = { '장학':'장학금·국가장학금 공지', '취업':'채용·취업·트랙 공지', '비교과':'모집공고·특강·프로그램 공지', '행사':'행사·축제·공모전 공지' };

const KW_LIST = ['장학','취업','비교과','행사'];

/* v44 — 관심 공지 키워드는 KW_LIST 안의 이름만 켜고 끈다(값은 true/false).
   설정 백업 복원·예전 저장값에 섞여 들어온 다른 키(HTML 조각 등)는 여기서 버린다 — 공지 탭 XSS 제보 대응. */
function subsClean(src){
  const s = (src && typeof src === 'object' && !Array.isArray(src)) ? src : {};
  const out = {};
  KW_LIST.forEach(function(k){
    if (Object.prototype.hasOwnProperty.call(s, k)) out[k] = s[k] === true;
  });
  return out;
}

(function(){
  /* 이미 오염된 값이 기기에 남아 있으면 첫 그리기 전에 정리해 둔다 */
  const clean = subsClean(state.subs);
  if (JSON.stringify(clean) !== JSON.stringify(state.subs)){
    state.subs = clean;
    store.set('yc_subs', clean);
  }
})();

const PUSH = { checked:false, supported:false, subscribed:false, busy:false, msg:'' };

/* v14: 키워드 알림을 처음 켤 때 한 번만, 알림 권한이 아직 default 일 때 설치 도우미의 알림 안내를 띄운다.
   (권한이 이미 granted/denied 면 아무것도 하지 않는다. 페이지를 열자마자 묻지 않는다.) */
function askPushOnFirstKeyword(){
  try{
    if (store.get('yc_kw_push_asked', false)) return;
    if (!window.HoneybotInstall || typeof Notification === 'undefined' || Notification.permission !== 'default') return;
    store.set('yc_kw_push_asked', true);
    setTimeout(function(){ if (window.HoneybotInstall) window.HoneybotInstall.askPush({ force:true }); }, 300);
  }catch(e){}
}

function activeKeywords(){ return Object.keys(state.subs).filter(k => state.subs[k]); }

function urlBase64ToUint8Array(base64Url){
  const padding = '='.repeat((4 - (base64Url.length % 4)) % 4);
  const base64 = (base64Url + padding).replace(/-/g, '+').replace(/_/g, '/');
  const raw = atob(base64);
  const out = new Uint8Array(raw.length);
  for (let i = 0; i < raw.length; i++) out[i] = raw.charCodeAt(i);
  return out;
}

function pushSupported(){ return ('serviceWorker' in navigator) && ('PushManager' in window) && ('Notification' in window); }

function isIOSDevice(){ return /iPad|iPhone|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1); }

function isIOS(){ return isIOSDevice(); }

function isAndroid(){ return /Android/i.test(navigator.userAgent); }

function isStandalone(){ return (window.matchMedia && window.matchMedia('(display-mode: standalone)').matches) || window.navigator.standalone === true; }

async function pushInit(){
  if (PUSH.checked) return;
  PUSH.supported = pushSupported();
  PUSH.checked = true;
  if (!PUSH.supported){ if (state.view === 'notice') renderNotice(); return; }
  try {
    const reg = await navigator.serviceWorker.ready;
    const sub = await reg.pushManager.getSubscription();
    if (sub){
      PUSH.subscribed = true;
      try {
        const d = await (await fetch(HONEY_API + '/api/status?endpoint=' + encodeURIComponent(sub.endpoint))).json();
        if (d && d.ok) PUSH.subscribed = !!d.subscribed;
      } catch (e){}
    }
  } catch (e){}
  if (state.view === 'notice') renderNotice();
}

async function pushSubscribe(o){
  o = o || {};
  if (PUSH.busy) return;
  if (!pushSupported()){ PUSH.msg = '이 브라우저는 웹 푸시를 지원하지 않습니다.'; renderNotice(); return; }
  PUSH.busy = true; PUSH.msg = ''; renderNotice();
  try {
    /* v14: 권한 창은 사용자가 버튼을 누른 순간에만 띄운다.
       · [알림 받기] 버튼: 아직 default 면 여기서 권한을 묻는다(사파리·크롬 모두 사용자 제스처 안이라 정상).
       · 설치 도우미 시트에서 이미 허용을 받은 경우(fromHelper)나 이전에 허용한 기기: 다시 묻지 않고 구독 등록만. */
    let perm = Notification.permission;
    if (perm !== 'granted' && !o.fromHelper) perm = await Notification.requestPermission();
    if (perm !== 'granted') throw new Error(perm === 'denied'
      ? '알림 권한이 차단되어 있습니다. 아이폰은 설정 > 알림 > Ai 허니봇에서 허용해 주세요.'
      : '알림 권한이 허용되지 않았습니다.');
    const reg = await navigator.serviceWorker.ready;
    const pk = await (await fetch(HONEY_API + '/api/vapid-public-key')).json();
    const sub = (await reg.pushManager.getSubscription()) || (await reg.pushManager.subscribe({
      userVisibleOnly:true, applicationServerKey:urlBase64ToUint8Array(pk.publicKey)
    }));
    const res = await fetch(HONEY_API + '/api/subscribe', {
      method:'POST', headers:{ 'Content-Type':'application/json' },
      body:JSON.stringify({ subscription:sub.toJSON(), keywords:activeKeywords() })
    });
    const d = await res.json();
    if (!d.ok) throw new Error(d.message || d.error || '구독 저장에 실패했습니다.');
    PUSH.subscribed = true;
    PUSH.msg = '푸시 알림을 켰습니다 · 키워드 ' + (activeKeywords().length ? activeKeywords().join('·') : '전체 공지');
  } catch (e){ PUSH.msg = String(e && e.message || e); }
  PUSH.busy = false;
  renderNotice();
}

async function pushUnsubscribe(){
  if (PUSH.busy) return;
  PUSH.busy = true; renderNotice();
  try {
    const reg = await navigator.serviceWorker.ready;
    const sub = await reg.pushManager.getSubscription();
    if (sub){
      try {
        await fetch(HONEY_API + '/api/unsubscribe', { method:'POST', headers:{ 'Content-Type':'application/json' }, body:JSON.stringify({ endpoint:sub.endpoint }) });
      } catch (e){}
      await sub.unsubscribe();
    }
    PUSH.subscribed = false;
    PUSH.msg = '푸시 알림을 껐습니다.';
  } catch (e){ PUSH.msg = String(e && e.message || e); }
  PUSH.busy = false;
  renderNotice();
}

async function pushSyncKeywords(){
  if (!PUSH.subscribed) return;
  try {
    const reg = await navigator.serviceWorker.ready;
    const sub = await reg.pushManager.getSubscription();
    if (!sub) return;
    await fetch(HONEY_API + '/api/preferences', {
      method:'POST', headers:{ 'Content-Type':'application/json' },
      body:JSON.stringify({ endpoint:sub.endpoint, keywords:activeKeywords() })
    });
    PUSH.msg = '키워드를 ' + activeKeywords().join('·') + ' 로 저장했습니다.';
  } catch (e){ PUSH.msg = '키워드를 저장하지 못했습니다.'; }
  renderNotice();
}
