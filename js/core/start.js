/* js/core/start.js — 앱 시작: 키보드 초점 링, 시작 시 연결, 서비스워커 등록 */

document.addEventListener('DOMContentLoaded', function(){
  v7SyncAcct();
  const ac = $('#acctChip');
  if (ac) ac.addEventListener('click', function(){ go('academic'); });
  const bk = $('#subBack');
  if (bk) bk.addEventListener('click', function(){ go(state.backTarget || 'home'); });
  v7MealLoadCached();
  if (V7S.mealWeek && Date.now() - (V7S.mealTs || 0) > 30 * 60 * 1000) setTimeout(function(){ v7MealFetch(false); }, 200);
});

/* ---------------- 시작 ---------------- */
/* v29 — 키보드(Tab)로 이동할 때만 초점 링을 보여 준다(마우스·터치·시트 자동 초점에는 안 보이게) */
(function(){
  document.addEventListener('keydown', function(e){
    if (e.key === 'Tab' || e.key === 'ArrowUp' || e.key === 'ArrowDown') document.documentElement.classList.add('kbd');
  }, true);
  ['pointerdown', 'mousedown', 'touchstart'].forEach(function(t){
    document.addEventListener(t, function(){ document.documentElement.classList.remove('kbd'); }, true);
  });
})();

document.addEventListener('DOMContentLoaded', function(){
  syncChip();
  $$('#tabbar button').forEach(function(b){
    b.addEventListener('click', function(){ go(b.dataset.view); });
  });
  const cc = $('#classChip');
  if (cc) cc.addEventListener('click', openClassSheet);
  $('#sheetClose').addEventListener('click', closeSheet);
  $('#backdrop').addEventListener('click', closeSheet);
  /* v28 — Esc 로도 시트를 닫고 초점을 연 버튼으로 돌려준다 */
  document.addEventListener('keydown', function(e){
    if (e.key !== 'Escape') return;
    const s = $('#sheet');
    if (s && s.classList.contains('on')){ e.preventDefault(); closeSheet(); }
  });

  /* v30 — 기기 캐시(직전 학사·LMS·마일리지·비교과 결과)를 첫 그리기 전에 올려 0초에 보여 준다 */
  try { acadCacheHydrate(); } catch (e){}
  renderAll();
  loadNotices(false);

  /* v29 — 첫 실행 서비스 이용 안내(확인 전까지 매번). 다른 시트가 열려 있으면 미룬다. */
  if (!serviceNoticeSeen()){
    setTimeout(function(){
      if (!document.querySelector('#sheet.on')) openServiceNotice(false);
    }, 400);
  }

  if ('serviceWorker' in navigator){
    navigator.serviceWorker.register('./sw.js').catch(function(){});
  }

  /* v36 — 저장된 학사 계정이 있으면 앱을 열어 둔 김에 수강 과목 상세·교재를 뒤에서 미리 받아 둔다.
     화면을 잠그지 않고, 실패해도 조용히 넘어간다(사용자 #29804 “불러오는 시간 너무 길다”). */
  setTimeout(function(){
    try {
      if (!ACAD.creds) return;
      const crs = (ACAD.lms && ACAD.lms.courses) || [];
      const ids = crs.map(function(x){ return x.id; }).filter(Boolean);
      if (ids.length) lmsPrefetchCourses(ids);
      /* 교재는 6시간에 한 번만 새로 모은다(매번 LMS에 로그인하지 않게) */
      if (ids.length && bookAutoDue()) booksAutoCollect(crs).catch(function(){});
    } catch (e){}
  }, 2200);
});
