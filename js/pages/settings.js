const BACKUP_KEYS = ['timetables', 'active', 'personal', 'memos', 'theme', 'keywords'];
let INSTALL_PROMPT = null;

window.addEventListener('beforeinstallprompt', function(e){ e.preventDefault(); INSTALL_PROMPT = e; if (state.view === 'settings') rerender(); });

function exportBackup(){
  const data = { app:'yeonam-campus-life', version:1, exportedAt:new Date().toISOString(), data:{} };
  BACKUP_KEYS.forEach(k => { data.data[k] = store.get(KEYS[k], null); });
  const blob = new Blob([JSON.stringify(data, null, 2)], { type:'application/json' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = 'yeonam-campus-life-' + todayStr() + '.json';
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  toast('백업 파일을 저장했어요');
}

function importBackup(file){
  const r = new FileReader();
  r.onload = function(){
    try{
      const d = JSON.parse(r.result);
      if (!d || d.app !== 'yeonam-campus-life' || !d.data) throw new Error();
      confirmPanel('백업 불러오기', '지금 기기의 시간표 · 메모 · 설정을 백업 파일 내용으로 바꿀까요?', '불러오기', function(){
        BACKUP_KEYS.forEach(function(k){
          const v = d.data[k];
          if (v === null || v === undefined) store.del(KEYS[k]); else store.set(KEYS[k], v);
        });
        applyTheme(); syncShell(); rerender();
        toast('백업을 불러왔어요');
      });
    }catch(e){ toast('연암 캠퍼스 라이프 백업 파일이 아니에요'); }
  };
  r.readAsText(file);
}

const CONN = { notices:null, meal:null, busy:false };

async function checkEndpoint(path){
  if (location.protocol === 'file:') return { ok:false, msg:'파일로 직접 열어서 서버에 연결할 수 없어요' };
  try{
    const res = await fetch(API + path, { cache:'no-store' });
    const text = await res.text();
    let d = null;
    try{ d = JSON.parse(text); }catch(e){}
    if (!res.ok) return { ok:false, msg:'HTTP ' + res.status + (d && (d.error || d.message) ? ' · ' + (d.error || d.message) : '') };
    if (!d) return { ok:false, msg:'서버 응답이 JSON이 아니에요 (프록시 설정 확인)' };
    if (!d.ok) return { ok:false, msg:d.error || d.message || '서버가 오류를 돌려줬어요' };
    return { ok:true, msg:'정상' };
  }catch(e){ return { ok:false, msg:'연결 실패 · ' + (e && e.message || e) }; }
}

async function runConnCheck(){
  if (CONN.busy) return;
  CONN.busy = true; paintConn();
  const r = await Promise.all([checkEndpoint('/api/notices?limit=1'), checkEndpoint('/api/yc/meal?week=1')]);
  CONN.notices = r[0]; CONN.meal = r[1]; CONN.busy = false;
  paintConn();
}

function connLine(label, r){
  const st = CONN.busy ? '<span class="live wait"></span>확인 중' : !r ? '<span class="live wait"></span>확인 전'
    : r.ok ? '<span class="live"></span>정상' : '<span class="live off"></span>' + esc(r.msg);
  return '<div class="conn-line"><span>' + label + '</span><em>' + st + '</em></div>';
}

function paintConn(){
  const box = $('#connBox');
  if (!box) return;
  box.innerHTML = connLine('공지사항', CONN.notices) + connLine('학식', CONN.meal);
}

function openApiPanel(){
  const cur = store.get(KEYS.api, '');
  openPanel('서버 주소', '<div class="form"><label class="field"><span>API 주소</span><input id="apiInput" value="' + esc(cur) + '" placeholder="' + esc(API_DEFAULT) + '" inputmode="url" autocapitalize="off" spellcheck="false">'
    + '<em>비워 두면 기본값(' + esc(API_DEFAULT) + ', 같은 사이트의 프록시)을 써요. 중계 서버 주소를 직접 넣으려면 https:// 로 시작하는 전체 주소를 적어 주세요.</em></label></div>',
    { footer:'<button type="button" class="btn ghost" id="apiReset">기본값</button><button type="button" class="btn primary" id="apiSave">저장 후 다시 열기</button>' });
  const save = function(v){ if (v) store.set(KEYS.api, v.replace(/\/+$/, '')); else store.del(KEYS.api); location.reload(); };
  $('#apiSave').addEventListener('click', () => save($('#apiInput').value.trim()));
  $('#apiReset').addEventListener('click', () => save(''));
}

function isStandalone(){ return window.matchMedia('(display-mode: standalone)').matches || window.navigator.standalone === true; }
function isIOS(){ return /iPad|iPhone|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1); }

function settingsRow(ic, title, desc, control, id){
  return '<div class="set-row"' + (id ? ' id="' + id + '"' : '') + '>' + icon(ic) + '<div class="set-text"><b>' + title + '</b>' + (desc ? '<small>' + desc + '</small>' : '') + '</div>' + (control || '') + '</div>';
}

PAGES.settings = {
  render(main){
    const theme = store.get(KEYS.theme, 'system');
    const t = activeTimetable();
    const memos = loadMemos().length;
    const install = isStandalone() ? '' : settingsRow('download', '홈 화면에 추가', INSTALL_PROMPT ? '앱처럼 바로 열 수 있어요.' : isIOS() ? 'Safari 공유 버튼 → ‘홈 화면에 추가’를 눌러 주세요.' : '브라우저 메뉴에서 ‘앱 설치’ 또는 ‘홈 화면에 추가’를 눌러 주세요.',
      INSTALL_PROMPT ? '<button type="button" class="btn primary sm" id="installBtn">설치</button>' : '');
    const html = '<section class="card set-group"><h3>시간표</h3>'
      + settingsRow('calendar', '내 시간표', esc(timetableLabel(t)) + ' · 시간표 ' + loadTimetables().length + '개', '<button type="button" class="btn soft sm" data-action="class">관리</button>')
      + settingsRow('note', '강의 메모', '메모 ' + memos + '개가 저장돼 있어요.', '<button type="button" class="btn soft sm" data-go="memos">보기</button>')
      + '</section>'
      + '<section class="card set-group"><h3>화면</h3>'
      + settingsRow('sun', '화면 모드', '기기 설정을 따르거나 직접 고를 수 있어요.', '<div class="mini-seg" id="themeSeg">'
        + [['system', '자동'], ['light', '라이트'], ['dark', '다크']].map(o => '<button type="button" data-theme-set="' + o[0] + '" class="' + (theme === o[0] ? 'on' : '') + '">' + o[1] + '</button>').join('') + '</div>')
      + install
      + '</section>'
      + '<section class="card set-group"><h3>서버 연결</h3>'
      + settingsRow('refresh', '공지 · 학식 서버', '지금 주소: ' + esc(API) + (location.protocol === 'file:' ? '<br>파일을 직접 열면 서버에 연결되지 않아요. 배포한 사이트 주소로 열어 주세요.' : ''),
        '<button type="button" class="btn soft sm" id="connBtn">다시 확인</button>')
      + '<div id="connBox" class="conn-box"></div>'
      + '<button type="button" class="link-btn" id="apiBtn">' + icon('edit', 'xs') + '서버 주소 바꾸기</button>'
      + '</section>'
      + syncSectionHTML()
      + '<section class="card set-group"><h3>학교 사이트</h3>'
      + SCHOOL_LINKS.map(l => settingsRow('external', esc(l.title), esc(l.desc), '<a class="btn soft sm" href="' + esc(l.url) + '" target="_blank" rel="noopener">열기</a>')).join('')
      + '<p class="set-note">로그인이 필요한 서비스는 학교 사이트로 이동해서 로그인해요. 이 앱은 학교 아이디 · 비밀번호를 받지 않아요.</p>'
      + '</section>'
      + '<section class="card set-group"><h3>데이터</h3>'
      + settingsRow('download', '백업 파일 저장', '시간표 · 개인 일정 · 메모 · 설정을 파일로 내보내요. 기기를 바꿀 때 써 주세요.', '<button type="button" class="btn soft sm" id="exportBtn">저장</button>')
      + settingsRow('upload', '백업 불러오기', '저장한 백업 파일로 되돌려요.', '<label class="btn soft sm file-btn">불러오기<input type="file" accept="application/json,.json" id="importInput" hidden></label>')
      + settingsRow('trash', '모든 데이터 지우기', '이 기기에 저장된 시간표와 메모를 모두 지워요.', '<button type="button" class="btn ghost danger-text sm" id="resetBtn">지우기</button>')
      + '</section>'
      + '<div class="about">' + brandMark() + '<b>' + APP_NAME + '</b><small>버전 ' + APP_VER + ' · 연암공과대학교 학생을 위한 캠퍼스 도우미</small>'
      + '<small>공지는 학교 홈페이지, 학식은 아워홈 밀케어 정보를 바탕으로 보여 드려요. 시간표와 메모는 이 기기에 저장되고, 동기화 코드를 만들면 서버에도 저장돼요.</small></div>';
    main.innerHTML = UI.desktop ? pageHead('설정', '시간표 · 화면 · 데이터를 관리해요.') + '<div class="settings-grid">' + html + '</div>' : '<div class="page settings">' + html + '</div>';
    $$('[data-theme-set]', main).forEach(b => b.addEventListener('click', function(){
      store.set(KEYS.theme, b.getAttribute('data-theme-set')); applyTheme();
      $$('[data-theme-set]', main).forEach(x => x.classList.toggle('on', x === b));
    }));
    $$('[data-go]', main).forEach(b => b.addEventListener('click', () => go(b.getAttribute('data-go'))));
    $('#exportBtn').addEventListener('click', exportBackup);
    $('#importInput').addEventListener('change', function(){ if (this.files[0]) importBackup(this.files[0]); this.value = ''; });
    $('#resetBtn').addEventListener('click', function(){
      confirmPanel('모든 데이터 지우기', '이 기기의 시간표, 개인 일정, 강의 메모, 설정이 모두 지워져요. 동기화 중이면 연결도 끊기고, 서버의 데이터는 남아요.', '모두 지우기', function(){
        syncDisconnect();
        Object.keys(KEYS).forEach(k => { if (k !== 'migrated') store.del(KEYS[k]); });
        state.ttSel = null; state.selectedLecture = null;
        applyTheme(); syncShell(); rerender(); toast('모든 데이터를 지웠어요');
      });
    });
    bindSyncSection(main);
    paintConn();
    $('#connBtn').addEventListener('click', runConnCheck);
    $('#apiBtn').addEventListener('click', openApiPanel);
    if (!CONN.notices && !CONN.busy) runConnCheck();
    const ib = $('#installBtn', main);
    if (ib) ib.addEventListener('click', async function(){
      INSTALL_PROMPT.prompt();
      try{ await INSTALL_PROMPT.userChoice; }catch(e){}
      INSTALL_PROMPT = null; rerender();
    });
  }
};
