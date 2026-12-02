/* js/features/assignments.js — LMS 과제 마감 D-day 알림 동기화 */

/* ============================================================
   v16 — C-1 LMS 과제 마감 D-day 알림 · C-3 허니봇에게 물어보기(AI)
   ============================================================ */

/* C-1 — 마감 알림 동의 상태. 서버에는 과목명·과제명·마감·LMS 링크만 가고,
   학번·비밀번호는 이 기능에서 전혀 보내지 않는다. */
const HW = {
  on: !!store.get('yc_hw_alert', false),
  count: Number(store.get('yc_hw_count', 0)) || 0,
  at: store.get('yc_hw_at', ''),
  busy: false,
  msg: '',
  msgOk: true
};

function hwSaveInfo(){
  store.set('yc_hw_alert', HW.on);
  store.set('yc_hw_count', HW.count);
  store.set('yc_hw_at', HW.at);
}

async function hwCurrentSub(){
  try {
    const reg = await navigator.serviceWorker.ready;
    return await reg.pushManager.getSubscription();
  } catch (e){ return null; }
}

/* 기존 /api/subscribe 경로를 그대로 써서 푸시 구독을 확보한다(alerts.assignments=true) */
async function hwEnsurePush(){
  if (!pushSupported()) throw new Error('이 브라우저는 웹 푸시를 지원하지 않습니다.');
  if (isIOS() && !isStandalone()) throw new Error('아이폰은 홈 화면에 추가한 앱에서만 알림을 켤 수 있어요. 공유 → 홈 화면에 추가 후 다시 켜 주세요.');
  let perm = Notification.permission;
  if (perm !== 'granted') perm = await Notification.requestPermission();
  if (perm !== 'granted') throw new Error(perm === 'denied'
    ? '알림 권한이 차단되어 있습니다. 설정 > 알림 > Ai 허니봇에서 허용해 주세요.'
    : '알림 권한이 허용되지 않았습니다.');
  const reg = await navigator.serviceWorker.ready;
  const pkData = await (await fetch(HONEY_API + '/api/vapid-public-key')).json();
  const sub = (await reg.pushManager.getSubscription()) || (await reg.pushManager.subscribe({
    userVisibleOnly: true, applicationServerKey: urlBase64ToUint8Array(pkData.publicKey)
  }));
  const res = await fetch(HONEY_API + '/api/subscribe', {
    method: 'POST', headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ subscription: sub.toJSON(), keywords: activeKeywords(), alerts: { assignments: true } })
  });
  const d = await res.json().catch(function(){ return { ok: false }; });
  if (!d.ok) throw new Error(d.message || '푸시 구독을 저장하지 못했습니다.');
  PUSH.subscribed = true;
  return sub;
}

/* LMS 미제출 과제 → 서버에 마감 목록 동기화(전체 교체) */
async function hwSync(silent){
  if (!HW.on) return false;
  if (!ACAD.lms) return false;
  const pend = (ACAD.lms.pending || []).filter(function(a){ return a && a.due && a.submitted === false; });
  const items = pend.map(function(a){
    return { course: String(a.course || '').slice(0, 60), title: String(a.title || '').slice(0, 100), dueAt: a.due, url: a.url || '' };
  });
  HW.busy = true;
  if (!silent && state.view === 'academic') renderAcademic();
  try {
    const sub = (await hwCurrentSub()) || (await hwEnsurePush());
    const res = await fetch(HONEY_API + '/api/assignments/sync', {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ endpoint: sub.endpoint, items: items, syncedAt: new Date().toISOString() })
    });
    const d = await res.json().catch(function(){ return { ok: false, error: 'bad_response' }; });
    if (!d.ok) throw new Error(d.message || d.error || '동기화하지 못했습니다.');
    HW.count = d.stored || 0;
    HW.at = new Date().toLocaleString('ko-KR', { month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit' });
    HW.msg = '서버에 과제 ' + HW.count + '개를 등록했습니다(마감 다음 날 자동 삭제).';
    HW.msgOk = true;
    hwSaveInfo();
    return true;
  } catch (e){
    HW.msg = String((e && e.message) || e);
    HW.msgOk = false;
    return false;
  } finally {
    HW.busy = false;
    hwSaveInfo();
    if (state.view === 'academic') renderAcademic();
  }
}

function hwSyncIfOn(){
  if (HW.on && ACAD.lms) hwSync(true);
}

async function hwSwitch(on){
  if (HW.busy) return;
  HW.busy = true; HW.msg = '';
  renderAcademic();
  try {
    if (on){
      await hwEnsurePush();
      HW.on = true;
      hwSaveInfo();
      HW.busy = false;
      const synced = await hwSync(true);
      if (!synced && !HW.msg) { HW.msg = '과제 마감 알림을 켰습니다.'; HW.msgOk = true; }
      if (!ACAD.lms) HW.msg = '과제 마감 알림을 켰습니다. LMS를 불러오면 미제출 과제가 자동 등록됩니다.';
    } else {
      const sub = await hwCurrentSub();
      if (sub){
        const res = await fetch(HONEY_API + '/api/assignments/sync?endpoint=' + encodeURIComponent(sub.endpoint), { method: 'DELETE' });
        const d = await res.json().catch(function(){ return {}; });
        HW.msg = d && d.ok ? '서버에서 과제를 지웠습니다(' + (d.removed || 0) + '건).' : '과제 마감 알림을 껐습니다.';
      } else {
        HW.msg = '과제 마감 알림을 껐습니다.';
      }
      HW.on = false; HW.count = 0; HW.msgOk = true;
      hwSaveInfo();
    }
  } catch (e){
    HW.msg = String((e && e.message) || e);
    HW.msgOk = false;
    if (!HW.on) HW.on = false;
  }
  HW.busy = false;
  if (state.view === 'academic') renderAcademic();
}
