const SYNC_KEYS = ['timetables', 'active', 'personal', 'memos', 'keywords'];
const SYNC_CODE_RE = /^[a-z0-9_-]{6,32}$/;

const SYNC = { busy:false, again:false, timer:null, applying:false, status:'', error:'' };

function syncCode(){ return store.get(KEYS.syncCode, ''); }
function syncRev(){ return +store.get(KEYS.syncRev, 0) || 0; }
function normalizeCode(v){ return String(v || '').trim().toLowerCase(); }

function syncPayload(){
  const data = {};
  SYNC_KEYS.forEach(k => { data[k] = store.get(KEYS[k], null); });
  return data;
}

function syncApply(data){
  SYNC.applying = true;
  try{
    SYNC_KEYS.forEach(function(k){
      const v = data ? data[k] : null;
      if (v === null || v === undefined) store.del(KEYS[k]); else store.set(KEYS[k], v);
    });
  } finally { SYNC.applying = false; }
  state.ttSel = null; state.selectedLecture = null;
  syncShell(); rerender();
}

function syncTouch(k){
  if (SYNC.applying || !syncCode()) return;
  if (!SYNC_KEYS.some(x => KEYS[x] === k)) return;
  try{ localStorage.setItem(KEYS.syncDirty, 'true'); }catch(e){}
  clearTimeout(SYNC.timer);
  SYNC.timer = setTimeout(syncPush, 800);
}

function syncSetStatus(msg, isError){
  SYNC.status = msg; SYNC.error = isError ? msg : '';
  if (typeof paintSync === 'function') paintSync();
}

function syncMarkDone(rev){
  try{
    localStorage.setItem(KEYS.syncRev, JSON.stringify(rev));
    localStorage.setItem(KEYS.syncDirty, 'false');
    localStorage.setItem(KEYS.syncAt, JSON.stringify(Date.now()));
  }catch(e){}
}

async function syncRequest(method, path, body){
  if (location.protocol === 'file:') throw new Error('파일로 직접 열어서 서버에 연결할 수 없어요');
  const res = await fetch(API + '/api/sync' + path, {
    method, cache:'no-store',
    headers: body ? { 'Content-Type':'application/json' } : undefined,
    body: body ? JSON.stringify(body) : undefined
  });
  const text = await res.text();
  let d = null;
  try{ d = JSON.parse(text); }catch(e){ throw new Error(/^\s*</.test(text) ? '서버 대신 웹페이지가 돌아왔어요 (/w 프록시 확인)' : 'HTTP ' + res.status); }
  return { status:res.status, data:d || {} };
}

async function syncCreate(code){
  const r = await syncRequest('POST', '/create', { code, data:syncPayload() });
  if (r.status === 409) return { taken:true };
  if (!r.data.ok) throw new Error(r.data.error || 'HTTP ' + r.status);
  store.set(KEYS.syncCode, code);
  syncMarkDone(r.data.rev);
  syncSetStatus('동기화됨');
  return { ok:true };
}

async function syncLoad(code){
  const r = await syncRequest('GET', '/' + encodeURIComponent(code));
  if (r.status === 404) return null;
  if (!r.data.ok) throw new Error(r.data.error || 'HTTP ' + r.status);
  return r.data;
}

function syncAdopt(code, remote){
  store.set(KEYS.syncCode, code);
  syncApply(remote.data);
  syncMarkDone(remote.rev);
  syncSetStatus('동기화됨');
}

async function syncPush(){
  clearTimeout(SYNC.timer);
  const code = syncCode();
  if (!code) return;
  if (SYNC.busy){ SYNC.again = true; return; }
  SYNC.busy = true;
  syncSetStatus('올리는 중…');
  try{
    const r = await syncRequest('PUT', '/' + encodeURIComponent(code), { data:syncPayload() });
    if (r.status === 404) syncSetStatus('서버에 이 코드가 없어요. 코드를 다시 만들어 주세요.', true);
    else if (!r.data.ok) throw new Error(r.data.error || 'HTTP ' + r.status);
    else if (code === syncCode()){ syncMarkDone(r.data.rev); syncSetStatus('동기화됨'); }
  }catch(e){
    syncSetStatus('서버에 올리지 못했어요 · 이 기기에는 저장됨 (' + (e && e.message || e) + ')', true);
  }finally{
    SYNC.busy = false;
    if (SYNC.again){ SYNC.again = false; syncPush(); }
  }
}

async function syncPull(force){
  const code = syncCode();
  if (!code || SYNC.busy) return;
  if (store.get(KEYS.syncDirty, false)) return syncPush();
  try{
    const remote = await syncLoad(code);
    if (!remote){ syncSetStatus('서버에 이 코드가 없어요. 코드를 다시 만들어 주세요.', true); return; }
    if (store.get(KEYS.syncDirty, false)) return syncPush();
    if (force || remote.rev > syncRev()){
      syncApply(remote.data);
      syncMarkDone(remote.rev);
      syncSetStatus('다른 기기의 변경 내용을 받았어요');
    } else syncSetStatus('동기화됨');
  }catch(e){
    syncSetStatus('서버에 연결하지 못했어요 · 이 기기에는 저장됨', true);
  }
}

function syncDisconnect(){
  clearTimeout(SYNC.timer);
  [KEYS.syncCode, KEYS.syncRev, KEYS.syncDirty, KEYS.syncAt].forEach(k => { try{ localStorage.removeItem(k); }catch(e){} });
  syncSetStatus('');
}

function randomSyncCode(){
  const chars = 'abcdefghjkmnpqrstuvwxyz23456789';
  const buf = new Uint8Array(8);
  (window.crypto || window.msCrypto).getRandomValues(buf);
  return Array.from(buf, b => chars[b % chars.length]).join('');
}

function syncCodeError(code){
  if (!code) return '코드를 적어 주세요.';
  if (code.length < 6 || code.length > 32) return '코드는 6~32자로 정해 주세요.';
  if (!SYNC_CODE_RE.test(code)) return '영문 · 숫자 · - · _ 만 쓸 수 있어요.';
  return '';
}

function openSyncCreate(){
  openPanel('동기화 코드 만들기', '<div class="form"><label class="field"><span>동기화 코드</span>'
    + '<input id="syncCodeInput" maxlength="32" placeholder="예: subin-2026" autocapitalize="off" autocomplete="off" spellcheck="false" autofocus>'
    + '<em>영문 · 숫자 · - · _ 로 6~32자. 다른 사람이 이미 쓰는 코드는 만들 수 없어요. 대문자는 소문자로 바뀌어요.</em></label>'
    + '<p class="sync-err" id="syncErr" role="alert"></p></div>',
    { footer:'<button type="button" class="btn ghost" id="syncRandom">자동 생성</button><button type="button" class="btn primary" id="syncMake">만들고 올리기</button>' });
  const input = $('#syncCodeInput'), err = $('#syncErr'), btn = $('#syncMake');
  $('#syncRandom').addEventListener('click', function(){ input.value = randomSyncCode(); err.textContent = ''; });
  async function make(){
    const code = normalizeCode(input.value);
    const msg = syncCodeError(code);
    if (msg){ err.textContent = msg; return; }
    btn.disabled = true; err.textContent = '';
    try{
      const r = await syncCreate(code);
      if (r.taken){ err.textContent = '‘' + code + '’ 은(는) 이미 사용 중인 코드예요. 다른 코드를 정해 주세요.'; return; }
      closePanel(true); rerender(); toast('동기화 코드를 만들고 데이터를 올렸어요');
    }catch(e){ err.textContent = '만들지 못했어요 · ' + (e && e.message || e); }
    finally{ btn.disabled = false; }
  }
  btn.addEventListener('click', make);
  input.addEventListener('keydown', e => { if (e.key === 'Enter'){ e.preventDefault(); make(); } });
}

function openSyncLoad(){
  openPanel('코드로 불러오기', '<div class="form"><label class="field"><span>동기화 코드</span>'
    + '<input id="syncCodeInput" maxlength="32" placeholder="다른 기기에서 만든 코드" autocapitalize="off" autocomplete="off" spellcheck="false" autofocus>'
    + '<em>이 기기의 시간표 · 개인 일정 · 강의 메모가 그 코드의 데이터로 바뀌어요.</em></label>'
    + '<p class="sync-err" id="syncErr" role="alert"></p></div>',
    { footer:'<button type="button" class="btn ghost" data-close>취소</button><button type="button" class="btn primary" id="syncGet">불러오기</button>' });
  const input = $('#syncCodeInput'), err = $('#syncErr'), btn = $('#syncGet');
  async function get(){
    const code = normalizeCode(input.value);
    const msg = syncCodeError(code);
    if (msg){ err.textContent = msg; return; }
    btn.disabled = true; err.textContent = '';
    try{
      const remote = await syncLoad(code);
      if (!remote){ err.textContent = '‘' + code + '’ 코드로 저장된 데이터가 없어요.'; return; }
      closePanel(true);
      confirmPanel('코드로 불러오기', '지금 기기의 시간표 · 개인 일정 · 강의 메모를 ‘' + code + '’ 코드의 데이터로 바꿀까요?', '바꾸기', function(){
        syncAdopt(code, remote); go('settings'); toast('데이터를 불러왔어요');
      });
    }catch(e){ err.textContent = '불러오지 못했어요 · ' + (e && e.message || e); }
    finally{ btn.disabled = false; }
  }
  btn.addEventListener('click', get);
  input.addEventListener('keydown', e => { if (e.key === 'Enter'){ e.preventDefault(); get(); } });
}

function syncTimeText(){
  const at = store.get(KEYS.syncAt, 0);
  if (!at) return '';
  const d = new Date(at);
  return (d.toDateString() === new Date().toDateString() ? '' : (d.getMonth() + 1) + '.' + d.getDate() + ' ') + pad(d.getHours()) + ':' + pad(d.getMinutes());
}

function syncStatusHTML(){
  const code = syncCode();
  if (!code) return '';
  const dirty = store.get(KEYS.syncDirty, false);
  const msg = SYNC.status || (dirty ? '올릴 변경 내용이 있어요' : '동기화됨');
  const t = syncTimeText();
  return '<span class="live' + (SYNC.error ? ' off' : SYNC.busy ? ' wait' : '') + '"></span>' + esc(msg) + (t && !SYNC.error ? ' · 마지막 ' + t : '');
}

function paintSync(){
  const box = $('#syncState');
  if (box) box.innerHTML = syncStatusHTML();
}

function syncSectionHTML(){
  const code = syncCode();
  if (!code){
    return '<section class="card set-group"><h3>기기 동기화</h3>'
      + settingsRow('upload', '동기화 코드 만들기', '코드를 정하면 이 기기 데이터를 서버에 올리고, 바뀔 때마다 자동으로 올려요.', '<button type="button" class="btn soft sm" id="syncCreateBtn">만들기</button>')
      + settingsRow('download', '코드로 불러오기', '다른 기기에서 만든 코드를 넣으면 그 데이터를 그대로 가져와요.', '<button type="button" class="btn soft sm" id="syncLoadBtn">불러오기</button>')
      + '</section>';
  }
  return '<section class="card set-group"><h3>기기 동기화</h3>'
    + settingsRow('refresh', '동기화 코드 <code class="sync-code">' + esc(code) + '</code>', '<span id="syncState" class="sync-state">' + syncStatusHTML() + '</span>', '<button type="button" class="btn soft sm" id="syncCopyBtn">복사</button>')
    + settingsRow('download', '지금 동기화', '서버의 최신 데이터를 확인하고, 이 기기에서 바뀐 내용을 올려요.', '<button type="button" class="btn soft sm" id="syncNowBtn">동기화</button>')
    + settingsRow('x', '연결 끊기', '이 기기만 동기화를 멈춰요. 서버의 데이터와 코드는 그대로 남아요.', '<button type="button" class="btn ghost sm" id="syncOffBtn">끊기</button>')
    + '</section>';
}

function bindSyncSection(main){
  const on = (id, fn) => { const b = $('#' + id, main); if (b) b.addEventListener('click', fn); };
  on('syncCreateBtn', openSyncCreate);
  on('syncLoadBtn', openSyncLoad);
  on('syncCopyBtn', async function(){
    try{ await navigator.clipboard.writeText(syncCode()); toast('코드를 복사했어요'); }catch(e){ toast('복사하지 못했어요 · 코드: ' + syncCode()); }
  });
  on('syncNowBtn', async function(){ await syncPull(); paintSync(); });
  on('syncOffBtn', function(){
    confirmPanel('연결 끊기', '이 기기에서 동기화를 멈출까요? 이 기기의 데이터와 서버의 데이터는 지워지지 않아요.', '끊기', function(){ syncDisconnect(); rerender(); toast('동기화를 멈췄어요'); });
  });
}

function startSync(){
  if (syncCode()) syncPull();
  document.addEventListener('visibilitychange', function(){ if (!document.hidden) syncPull(); });
  window.addEventListener('online', () => syncPull());
}
