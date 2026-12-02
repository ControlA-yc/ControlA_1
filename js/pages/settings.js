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
      + settingsRow('note', '강의 메모', '메모 ' + memos + '개가 이 기기에 저장돼 있어요.', '<button type="button" class="btn soft sm" data-go="memos">보기</button>')
      + '</section>'
      + '<section class="card set-group"><h3>화면</h3>'
      + settingsRow('sun', '화면 모드', '기기 설정을 따르거나 직접 고를 수 있어요.', '<div class="mini-seg" id="themeSeg">'
        + [['system', '자동'], ['light', '라이트'], ['dark', '다크']].map(o => '<button type="button" data-theme-set="' + o[0] + '" class="' + (theme === o[0] ? 'on' : '') + '">' + o[1] + '</button>').join('') + '</div>')
      + install
      + '</section>'
      + '<section class="card set-group"><h3>데이터</h3>'
      + settingsRow('download', '백업 파일 저장', '시간표 · 개인 일정 · 메모 · 설정을 파일로 내보내요. 기기를 바꿀 때 써 주세요.', '<button type="button" class="btn soft sm" id="exportBtn">저장</button>')
      + settingsRow('upload', '백업 불러오기', '저장한 백업 파일로 되돌려요.', '<label class="btn soft sm file-btn">불러오기<input type="file" accept="application/json,.json" id="importInput" hidden></label>')
      + settingsRow('trash', '모든 데이터 지우기', '이 기기에 저장된 시간표와 메모를 모두 지워요.', '<button type="button" class="btn ghost danger-text sm" id="resetBtn">지우기</button>')
      + '</section>'
      + '<div class="about">' + brandMark() + '<b>' + APP_NAME + '</b><small>버전 ' + APP_VER + ' · 연암공과대학교 학생을 위한 캠퍼스 도우미</small>'
      + '<small>공지는 학교 홈페이지, 학식은 아워홈 밀케어 정보를 바탕으로 보여 드려요. 모든 시간표와 메모는 이 기기에만 저장돼요.</small></div>';
    main.innerHTML = UI.desktop ? pageHead('설정', '시간표 · 화면 · 데이터를 관리해요.') + '<div class="settings-grid">' + html + '</div>' : '<div class="page settings">' + html + '</div>';
    $$('[data-theme-set]', main).forEach(b => b.addEventListener('click', function(){
      store.set(KEYS.theme, b.getAttribute('data-theme-set')); applyTheme();
      $$('[data-theme-set]', main).forEach(x => x.classList.toggle('on', x === b));
    }));
    $$('[data-go]', main).forEach(b => b.addEventListener('click', () => go(b.getAttribute('data-go'))));
    $('#exportBtn').addEventListener('click', exportBackup);
    $('#importInput').addEventListener('change', function(){ if (this.files[0]) importBackup(this.files[0]); this.value = ''; });
    $('#resetBtn').addEventListener('click', function(){
      confirmPanel('모든 데이터 지우기', '시간표, 개인 일정, 강의 메모, 설정이 모두 지워져요. 먼저 백업 파일을 저장해 두는 걸 추천해요.', '모두 지우기', function(){
        Object.keys(KEYS).forEach(k => { if (k !== 'migrated') store.del(KEYS[k]); });
        state.ttSel = null; state.selectedLecture = null;
        applyTheme(); syncShell(); rerender(); toast('모든 데이터를 지웠어요');
      });
    });
    const ib = $('#installBtn', main);
    if (ib) ib.addEventListener('click', async function(){
      INSTALL_PROMPT.prompt();
      try{ await INSTALL_PROMPT.userChoice; }catch(e){}
      INSTALL_PROMPT = null; rerender();
    });
  }
};
