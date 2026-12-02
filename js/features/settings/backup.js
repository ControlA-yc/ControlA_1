/* js/features/settings/backup.js — 설정 백업·복원(기기 바꿀 때) */

/* ---------- v41-15 기기 바꿀 때 설정 옮기기 (백업 · 복원) ---------- */
/*   사용자 v41 요청 15번 — 새 폰으로 바꾸면 학과·반·개인 일정·시험 D-day·교재 메모를 다시 넣어야 했다.
     '내가 고른 설정'만 허용 목록으로 골라 담는다(목록에 없는 키는 읽지도 쓰지도 않는다).
     그래서 학번·비밀번호(yc.acad.v1)·학사 조회 결과(yc.acad.cache.v1)·기기 ID(yc.device.v1)·
     푸시 구독·앱 캐시(식단·도서관·기숙사)는 백업 코드에 절대 들어가지 않는다. */
const BACKUP_FORMAT = 'honeybot-settings';

const BACKUP_VERSION = 1;

const BACKUP_FIELDS = [
  { k:'yc_dept',            label:'학과',             type:'string' },
  { k:'yc_cls',             label:'반',               type:'string' },
  { k:'yc_my_events_v8',    label:'개인 일정',        type:'array'  },
  { k:'yc_exam_v17',        label:'시험 D-day',       type:'object' },
  { k:'yc_tt_edit_v4',      label:'시간표 수정',      type:'object' },
  { k:'yc_track_merge_v6',  label:'트랙반 선택',      type:'string' },
  { k:'yc.books.v35',       label:'교재 메모',        type:'object' },
  { k:'yc_subs',            label:'관심 공지 알림',   type:'object' },
  { k:'yc.theme.v1',        label:'화면 모드',        type:'theme'  },
  { k:'yc_attend_mode',     label:'출석 앱 방식',     type:'string' },
  { k:'yc_attend_shortcut', label:'출석 앱 이름',     type:'string' },
  { k:'yc_attend_url',      label:'출석 앱 링크',     type:'string' },
  { k:'yc_skip_class',      label:'학과·반 안내 숨김', type:'bool'  },
  { k:'yc_exam_card_hide',  label:'시험 카드 숨김',   type:'bool'   }
];

function backupField(k){ return BACKUP_FIELDS.filter(function(f){ return f.k === k; })[0] || null; }

/* 기기에서 읽기 — 화면 모드는 JSON 이 아닌 원문('light'|'dark')이라 따로 다룬다 */
function backupGet(f){
  let raw = null;
  try { raw = localStorage.getItem(f.k); } catch (e){ return undefined; }
  if (raw === null) return undefined;
  if (f.type === 'theme') return (raw === 'light' || raw === 'dark') ? raw : undefined;
  try { return JSON.parse(raw); } catch (e){ return undefined; }
}

function backupPut(f, val){
  try {
    if (f.type === 'theme'){
      if (val === 'light' || val === 'dark') localStorage.setItem(f.k, val); else localStorage.removeItem(f.k);
    } else {
      localStorage.setItem(f.k, JSON.stringify(val));
    }
  } catch (e){}
}

function backupBuild(){
  const settings = {};
  BACKUP_FIELDS.forEach(function(f){
    const v = backupGet(f);
    if (v !== undefined) settings[f.k] = v;
  });
  return {
    app: 'Ai 허니봇',
    format: BACKUP_FORMAT,
    version: BACKUP_VERSION,
    exportedAt: new Date().toISOString(),
    note: '학과·반·일정·시험 D-day·교재 메모·화면 모드 같은 설정만 담깁니다. 학번·비밀번호는 보안상 포함되지 않습니다.',
    settings: settings
  };
}

function backupCode(){ return JSON.stringify(backupBuild(), null, 2); }

function backupTimeText(iso){
  const d = new Date(iso);
  if (!iso || isNaN(d.getTime())) return '';
  return d.getFullYear() + '.' + (d.getMonth() + 1) + '.' + d.getDate() + ' ' + pad(d.getHours()) + ':' + pad(d.getMinutes());
}

/* 복원 요약 — 학과·반, 개인 일정 N건, 시험 D-day N과목, 교재 메모 N과목 … */
function backupSummaryRows(s){
  s = s || {};
  const rows = [];
  if ('yc_dept' in s || 'yc_cls' in s){
    const dept = typeof s.yc_dept === 'string' ? s.yc_dept : state.dept;
    const nm = deptName(dept).replace('공학과', '').replace('학과', '');
    const cls = typeof s.yc_cls === 'string' ? s.yc_cls : '';
    rows.push(['학과·반', (nm + ' ' + cls).trim() || '기본값']);
  }
  if ('yc_my_events_v8' in s){
    const ev = (Array.isArray(s.yc_my_events_v8) ? s.yc_my_events_v8 : []).filter(function(p){ return p && p.title; });
    rows.push(['개인 일정', ev.length ? ev.length + '건' : '없음']);
  }
  if ('yc_exam_v17' in s){
    let n = 0;
    const ex = s.yc_exam_v17 || {};
    Object.keys(ex).forEach(function(k){
      const m = (ex[k] && typeof ex[k] === 'object') ? ex[k] : {};
      n += Object.keys(m).filter(function(nm){ return /^\d{4}-\d{2}-\d{2}$/.test(String((m[nm] || {}).date || '')); }).length;
    });
    rows.push(['시험 D-day', n ? n + '과목' : '없음']);
  }
  if ('yc.books.v35' in s){
    const b = (s['yc.books.v35'] && typeof s['yc.books.v35'] === 'object') ? s['yc.books.v35'] : {};
    const names = Object.keys(b);
    const memos = names.filter(function(n){ const r = b[n] || {}; return r.memo && String(r.memo).trim(); }).length;
    rows.push(['교재 메모', names.length ? names.length + '과목' + (memos ? ' · 메모 ' + memos + '개' : '') : '없음']);
  }
  if ('yc_tt_edit_v4' in s){
    const e = (s.yc_tt_edit_v4 && typeof s.yc_tt_edit_v4 === 'object') ? s.yc_tt_edit_v4 : {};
    let classes = 0, drops = 0, adds = 0;
    Object.keys(e).forEach(function(k){
      const v = e[k] || {};
      const d = (v.drop || []).length, a = (v.add || []).length;
      if (d || a) classes++;
      drops += d; adds += a;
    });
    rows.push(['시간표 수정', classes ? classes + '개 반 · 드랍 ' + drops + ' · 추가 ' + adds : '없음']);
  }
  if ('yc_track_merge_v6' in s && s.yc_track_merge_v6) rows.push(['트랙반 선택', String(s.yc_track_merge_v6)]);
  if ('yc_subs' in s){
    const sub = (s.yc_subs && typeof s.yc_subs === 'object') ? s.yc_subs : {};
    const on = Object.keys(sub).filter(function(k){ return sub[k]; });
    rows.push(['관심 공지 알림', on.length ? on.join(' · ') : '없음']);
  }
  if ('yc.theme.v1' in s) rows.push(['화면 모드', THEME_LABEL[s['yc.theme.v1']] || '시스템 설정']);
  if ('yc_attend_mode' in s || 'yc_attend_url' in s){
    const mode = s.yc_attend_mode === 'scheme' ? '단축어(직접 고름)' : 'App Store 기본';
    rows.push(['출석 앱 열기', mode]);
  }
  if (s.yc_skip_class === true) rows.push(['학과·반 안내', '다시 보지 않음']);
  if (s.yc_exam_card_hide === true) rows.push(['시험 D-day 카드', '숨김']);
  return rows;
}

function backupSummaryHTML(rows){
  if (!rows || !rows.length) return '<div class="v7-empty">옮길 설정이 없어요.</div>';
  return '<div class="bk-sum">' + rows.map(function(r){
    return '<div class="bk-sum-r"><span>' + esc(r[0]) + '</span><b>' + esc(r[1]) + '</b></div>';
  }).join('') + '</div>';
}

/* 읽기·형식·버전 검증 — 모자란 코드는 여기서 걸러 기기 설정을 건드리지 않는다 */
function backupParse(text){
  const raw = String(text == null ? '' : text).trim();
  if (!raw) return { err:'백업 코드를 붙여넣거나 .json 파일을 골라 주세요.' };
  if (raw.length > 300000) return { err:'백업 코드가 너무 커요. 허니봇에서 저장한 .json 파일인지 확인해 주세요.' };
  let o = null;
  try { o = JSON.parse(raw); } catch (e){ return { err:'백업 코드를 읽지 못했어요. 코드 전체를 빠짐없이 붙여넣었는지 확인해 주세요.' }; }
  if (!o || typeof o !== 'object' || Array.isArray(o)) return { err:'백업 코드 형식이 아니에요. 허니봇에서 내보낸 코드인지 확인해 주세요.' };
  if (o.format !== BACKUP_FORMAT) return { err:'허니봇 설정 백업이 아니에요(형식 ' + (o.format ? esc(String(o.format)) : '없음') + ').' };
  if (Number(o.version) !== BACKUP_VERSION){
    return { err:'다른 버전의 백업이에요(v' + esc(String(o.version || '?')) + '). 이 앱은 v' + BACKUP_VERSION + ' 형식만 복원할 수 있어요.' };
  }
  const src = o.settings;
  if (!src || typeof src !== 'object' || Array.isArray(src)) return { err:'백업에 옮길 설정이 없어요.' };
  const out = {};
  const bad = [];
  let unknown = 0;
  Object.keys(src).forEach(function(k){
    const f = backupField(k);
    if (!f){ unknown++; return; }
    let v = src[k];
    let okType = false;
    if (f.type === 'theme') okType = (v === 'light' || v === 'dark');
    else if (f.type === 'array') okType = Array.isArray(v);
    else if (f.type === 'object') okType = !!v && typeof v === 'object' && !Array.isArray(v);
    else if (f.type === 'bool') okType = (typeof v === 'boolean');
    else okType = (typeof v === 'string');
    if (!okType){ bad.push(f.label); return; }
    /* v44 — 형식(type)만 맞으면 그대로 받던 것을, 화면에 그대로 들어가는 두 항목은 내용까지 거른다.
       관심 공지 알림은 KW_LIST 이름만, 출석 앱 링크는 앱 스킴·https 만(javascript: 등은 버림). */
    if (k === 'yc_subs') v = subsClean(v);
    if (k === 'yc_attend_url'){
      const safe = attSchemeSafe(v);
      if (v && !safe){ bad.push(f.label); return; }
      v = safe;
    }
    out[k] = v;
  });
  if (!Object.keys(out).length){
    return { err:'복원할 항목을 찾지 못했어요.' + (bad.length ? ' (' + bad.join(', ') + ' 값이 형식과 달라요)' : '') };
  }
  return { settings: out, bad: bad, unknown: unknown, exportedAt: o.exportedAt || '' };
}

/* 복원 — 백업에 들어 있는 항목만 덮어쓴다. 나머지 기기 설정은 그대로. */
function backupApply(settings){
  BACKUP_FIELDS.forEach(function(f){
    if (!Object.prototype.hasOwnProperty.call(settings, f.k)) return;
    backupPut(f, settings[f.k]);
  });
  if ('yc_dept' in settings) state.dept = store.get('yc_dept', 'elec');
  if ('yc_cls' in settings) state.cls = store.get('yc_cls', '1A');
  /* 짝이 맞지 않는 학과·반이 들어 있어도 시간표가 비지 않게 한다 */
  if ('yc_dept' in settings || 'yc_cls' in settings){
    const list = deptClasses(state.dept);
    if (list.indexOf(state.cls) < 0){
      state.cls = list[0] || state.cls;
      store.set('yc_cls', state.cls);
    }
  }
  if ('yc_my_events_v8' in settings) PERS = store.get('yc_my_events_v8', []) || [];
  if ('yc_tt_edit_v4' in settings) EDIT = store.get('yc_tt_edit_v4', {}) || {};
  if ('yc.books.v35' in settings) BOOKS = store.get('yc.books.v35', {}) || {};
  if ('yc_track_merge_v6' in settings) state.trackMerge = store.get('yc_track_merge_v6', '');
  if ('yc_subs' in settings) state.subs = subsClean(store.get('yc_subs', state.subs) || state.subs);
  if ('yc_attend_url' in settings) state.attendUrl = store.get('yc_attend_url', '');
  if ('yc.theme.v1' in settings) themeApply(settings['yc.theme.v1']);
  try { renderAll(); } catch (e){}
  try { pushSyncKeywords(); } catch (e){}
}

function backupPreview(text){
  const box = $('#bkPreview');
  if (!box) return;
  const r = backupParse(text);
  if (r.err){
    box.innerHTML = '<div class="bk-msg bad" id="bkErr" role="alert">' + r.err + '</div>'
      + '<div class="v7-note" style="padding-top:6px">기존 설정은 그대로 두었습니다.</div>';
    return;
  }
  const rows = backupSummaryRows(r.settings);
  box.innerHTML = '<div class="bk-msg ok" id="bkOk">'
    + (r.exportedAt ? '백업 시각 ' + esc(backupTimeText(r.exportedAt) || r.exportedAt) + ' · ' : '')
    + '아래 설정으로 복원합니다</div>'
    + backupSummaryHTML(rows)
    + (r.bad.length ? '<div class="bk-msg bad">형식이 달라 건너뛴 항목: ' + esc(r.bad.join(', ')) + '</div>' : '')
    + '<div class="bk-btngroup"><button class="pill dark" type="button" id="bkApply">이 설정으로 복원</button></div>'
    + '<div class="v7-note" style="padding-top:7px">백업에 들어 있는 항목만 바뀌고, 나머지 기기 설정은 그대로 둡니다. 복원하면 홈·시간표·화면 모드를 바로 다시 그립니다.</div>';
  const ap = $('#bkApply');
  if (ap) ap.addEventListener('click', function(){ backupCommit(r.settings, rows); });
}

function backupCommit(settings, rows){
  backupApply(settings);
  const box = $('#bkPreview');
  if (box){
    box.innerHTML = '<div class="bk-msg ok" id="bkDone" role="status">복원했습니다. 홈·시간표·화면 모드를 새로 그렸어요.</div>'
      + backupSummaryHTML(rows || backupSummaryRows(settings))
      + '<div class="v7-note" style="padding-top:7px">학번·비밀번호는 보안상 옮기지 않으니 새 기기에서는 <b>더보기 → 학사 연동</b>에서 다시 입력해 주세요. 알림(푸시)도 새 기기에서 한 번 더 켜 주세요.</div>';
  }
}

function backupDownload(){
  const code = backupCode();
  const d = new Date();
  const name = 'honeybot-settings-' + d.getFullYear() + pad(d.getMonth() + 1) + pad(d.getDate()) + '.json';
  try {
    const blob = new Blob([code], { type:'application/json' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = name;
    a.style.display = 'none';
    document.body.appendChild(a);
    a.click();
    setTimeout(function(){ try { URL.revokeObjectURL(a.href); a.remove(); } catch (e){} }, 1500);
    const msg = $('#bkExpMsg');
    if (msg){ msg.className = 'bk-msg ok'; msg.textContent = '파일로 저장했어요 — ' + name; }
  } catch (e){
    const msg = $('#bkExpMsg');
    if (msg){ msg.className = 'bk-msg bad'; msg.textContent = '파일로 저장하지 못했어요. [백업 코드 복사]를 써 주세요.'; }
  }
}

function openBackupSheet(){
  const code = backupCode();
  const rows = backupSummaryRows(backupBuild().settings);
  let html = '<div class="v7-note" style="padding:0 0 10px">기기를 바꿀 때 학과·반, 시간표 수정, 개인 일정, 시험 D-day, 교재 메모, 화면 모드를 옮깁니다. '
    + '<b>학번·비밀번호는 보안상 포함되지 않아 새 기기에서 학사 연동만 다시 입력하면 됩니다.</b></div>'
    + '<div class="v7-card" style="padding:12px 14px;margin-bottom:10px" id="bkExpCard">'
    + '<div style="font-size:13.5px;font-weight:800;color:var(--v7ink)">내 설정 내보내기</div>'
    + '<div class="v7-note" style="padding-top:3px">지금 이 기기에 있는 설정입니다. 이 중 옮길 수 있는 항목만 담깁니다.</div>'
    + backupSummaryHTML(rows)
    + '<div class="bk-btngroup">'
    + '<button class="pill dark" type="button" id="bkCopy">백업 코드 복사</button>'
    + '<button class="pill" type="button" id="bkFile">파일로 저장</button>'
    + '</div>'
    + '<textarea class="bk-code" id="bkCode" rows="4" readonly aria-label="백업 코드">' + esc(code) + '</textarea>'
    + '<div class="bk-msg" id="bkExpMsg" hidden></div>'
    + '<div class="v7-note" style="padding-top:7px">알림(푸시)·학사 연동 로그인·조회 캐시·기기 ID는 기기마다 달라 옮기지 않습니다. 새 기기에서 알림은 한 번 더 켜 주세요.</div>'
    + '</div>'
    + '<div class="v7-card" style="padding:12px 14px" id="bkImpCard">'
    + '<div style="font-size:13.5px;font-weight:800;color:var(--v7ink)">백업 가져오기</div>'
    + '<div class="v7-note" style="padding-top:3px">백업 코드를 붙여넣거나 .json 파일을 고르면, 내용을 확인한 뒤 [이 설정으로 복원]을 눌렀을 때만 바뀝니다.</div>'
    + '<textarea class="bk-code" id="bkIn" rows="4" placeholder="백업 코드를 붙여넣으세요" aria-label="백업 코드 붙여넣기"></textarea>'
    + '<div class="bk-btngroup">'
    + '<label class="pill" style="cursor:pointer;margin:0">파일 선택<input type="file" id="bkFileIn" accept=".json,application/json" style="display:none"></label>'
    + '<button class="pill dark" type="button" id="bkCheck">확인</button>'
    + '</div>'
    + '<div id="bkPreview"></div>'
    + '</div>';
  openSheet('설정 백업 · 복원', html);
  const copyBtn = $('#bkCopy');
  if (copyBtn) copyBtn.addEventListener('click', function(){ copyText(($('#bkCode') || {}).value || '', copyBtn); });
  const fileBtn = $('#bkFile');
  if (fileBtn) fileBtn.addEventListener('click', backupDownload);
  const checkBtn = $('#bkCheck');
  if (checkBtn) checkBtn.addEventListener('click', function(){ backupPreview(($('#bkIn') || {}).value || ''); });
  const fIn = $('#bkFileIn');
  if (fIn) fIn.addEventListener('change', function(){
    const file = fIn.files && fIn.files[0];
    if (!file) return;
    const read = function(txt){
      const ta = $('#bkIn');
      if (ta) ta.value = txt;
      backupPreview(txt);
    };
    if (file.size > 300000){
      const box = $('#bkPreview');
      if (box) box.innerHTML = '<div class="bk-msg bad" role="alert">파일이 너무 커요. 허니봇에서 내보낸 .json 파일인지 확인해 주세요.</div>';
      return;
    }
    try {
      if (file.text) file.text().then(read).catch(function(){ read(''); });
      else {
        const fr = new FileReader();
        fr.onload = function(){ read(String(fr.result || '')); };
        fr.onerror = function(){ read(''); };
        fr.readAsText(file);
      }
    } catch (e){ read(''); }
  });
}
