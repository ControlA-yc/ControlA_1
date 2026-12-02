/* v14: 설치·알림 도우미 연결 — 앱 스크립트 뒤에서 초기화한다.
   · subscribePush: 도우미 시트의 [알림 받기]에서 권한을 이미 허용받았을 때 구독만 등록한다.
   · eventEndpoint: 단계 이벤트를 /api/event(Cloudflare Pages Function + D1)로 보낸다. */
document.addEventListener('DOMContentLoaded', boot);
function boot(){
  if (window.__hbiInited) return;
  if (!window.HoneybotInstall) return;
  window.__hbiInited = true;
  window.HoneybotInstall.init({
    subscribePush: async function(){ await pushSubscribe({ fromHelper:true }); },
    eventEndpoint: '/api/event'
  });
}
