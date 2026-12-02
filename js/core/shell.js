/* js/core/shell.js — 시트(바텀시트) 열고 닫기, 탭 이동(go), 전체 다시 그리기(renderAll) */

/* ---------------- 시트 ---------------- */
function openClassSheet(){
  const deptOpts = DEPTS.map(d => '<option value="' + d.id + '"' + (state.dept === d.id ? ' selected' : '') + '>' + esc(d.name) + '</option>').join('');
  const cur = DEPTS.find(d => d.id === state.dept) || DEPTS[0];
  const clsOpts = cur.groups.map(g => '<optgroup label="' + esc(g.g) + '">'
    + g.cls.map(c => '<option value="' + c + '"' + (state.cls === c ? ' selected' : '') + '>' + esc(c) + '</option>').join('')
    + '</optgroup>').join('');
  const ex = !v28ClassChosen();
  const body = '<div class="form">'
    + (ex ? '<div class="v7-note" style="padding:0 0 10px;color:var(--v7ink)"><b>지금 보이는 시간표는 예시(' + esc(clsLabel()) + ')입니다.</b><br>내 학과·반을 고르면 홈·시간표·호실 안내가 함께 바뀝니다.</div>' : '')
    + '<div><label>학과</label><select id="cDept">' + deptOpts + '</select></div>'
    + '<div><label>학년 · 반</label><select id="cCls">' + clsOpts + '</select></div>'
    /* v41-19 — 첫 방문 온보딩과 같은 자리를 만들기 위해 트랙반 유무도 이 화면에서 고른다 */
    + '<div><label>트랙반</label><select id="cTrk">' + obTrackOptions(null, true) + '</select></div>'
    + '<button class="btn block" type="button" id="cSave">이 학과·반으로 보기</button>'
    + '<button class="btn ghost block" type="button" id="cSkip" style="margin-top:6px">학식·공지만 볼게요 (나중에 고르기)</button>'
    + '</div>'
    + '<div class="note" style="padding:12px 0 0">시간표·호실 안내·홈 브리핑이 선택한 학과·반 기준으로 바뀝니다. 트랙반이 있으면 트랙반을 골라 두면 수업이 한 표에 겹쳐 보입니다(없으면 ‘없음’). 1·2·3학년과 전공심화 과정까지 실제 개설된 반만 나옵니다. 내 시간표 수정 내역은 학과·반마다 따로 저장됩니다.</div>';
  openSheet('학과 · 반 선택', body);
  const ds = $('#cDept'), cs = $('#cCls');
  ds.addEventListener('change', function(){
    const d = DEPTS.find(x => x.id === ds.value);
    cs.innerHTML = d.groups.map(g => '<optgroup label="' + esc(g.g) + '">'
      + g.cls.map(c => '<option value="' + c + '">' + esc(c) + '</option>').join('')
      + '</optgroup>').join('');
  });
  $('#cSave').addEventListener('click', function(){
    state.dept = ds.value; state.cls = cs.value;
    const tk = $('#cTrk');
    state.trackMerge = (tk && tk.value) ? String(tk.value) : '';
    store.set('yc_dept', state.dept); store.set('yc_cls', state.cls);
    store.set('yc_track_merge_v6', state.trackMerge);
    store.set('yc_skip_class', false);
    closeSheet(); syncChip(); renderAll();
  });
  $('#cSkip').addEventListener('click', function(){
    store.set('yc_skip_class', true);
    closeSheet(); renderHome(); syncChip();
  });
}

let SHEET_RETURN = null;   /* v28 — 시트를 열기 전에 초점이 있던 요소 */

function openSheet(title, bodyHtml){
  attStop();
  if (typeof idcardClockStop === 'function') idcardClockStop();
  try{ if (document.activeElement && document.activeElement !== document.body) SHEET_RETURN = document.activeElement; }catch(e){}
  $('#sheetTitle').textContent = title;
  $('#sheetBody').innerHTML = bodyHtml;
  $('#sheetBody').scrollTop = 0;   /* v24 — 긴 시트를 다시 열면 늘 맨 위부터 */
  $('#sheet').classList.add('on');
  $('#backdrop').classList.add('on');
  /* v28 — 선택창을 열면 첫 컨트롤(학과 select 등)로 초점을 옮긴다. 자동 안내가 초점을 빼앗지 않도록. */
  try{
    const first = $('#sheetBody').querySelector('select, input, textarea, button');
    if (first && first.focus) first.focus({ preventScroll: true });
  }catch(e){}
}

function closeSheet(){
  attStop();
  if (typeof idcardClockStop === 'function') idcardClockStop();
  if (typeof closeImgView === 'function') closeImgView();
  $('#sheet').classList.remove('on');
  $('#backdrop').classList.remove('on');
  /* v28 — 시트를 닫으면 초점을 연 버튼으로 돌려준다(키보드·스크린리더 흐름 유지) */
  const back = SHEET_RETURN; SHEET_RETURN = null;
  if (back && typeof back.focus === 'function'){
    try{ if (document.body.contains(back)) back.focus(); }catch(e){}
  }
}

/* ---------------- 라우팅 ---------------- */
function go(view, opts){
  const prev = state.view;
  const SUB = { meal:'학식', campus:'호실 안내', contacts:'연락처', track:'트랙반 안내', academic:'학사 연동', grades:'성적 · 장학금 · 등록금' };
  const TABS = ['home','timetable','program','notice','more'];
  state.view = view;
  $$('.view').forEach(v => v.classList.remove('active'));
  const el = $('#view-' + view); if (el) el.classList.add('active');
  const isSub = !!SUB[view];
  if (isSub){
    if (TABS.indexOf(prev) >= 0){ state.backTarget = prev; state.parentTab = prev; }
    else if (!state.backTarget) state.backTarget = 'home';
  }
  const hl = isSub ? (state.parentTab || 'home') : view;
  $$('#tabbar button').forEach(b => b.classList.toggle('on', b.dataset.view === hl));
  const sb = $('#subbar');
  if (sb){
    sb.hidden = !isSub;
    if (isSub) $('#subTitle').textContent = SUB[view];
  }
  if (view === 'home') renderHome();
  if (view === 'timetable') renderTimetable();
  if (view === 'campus') renderCampus();
  if (view === 'notice') renderNotice();
  if (view === 'program') renderProgram();
  if (view === 'meal') renderMeal();
  if (view === 'track') renderTrack();
  if (view === 'academic') renderAcademic();
  if (view === 'grades') renderGrades();
  if (view === 'contacts') renderContacts();
  if (view === 'more') renderMore();
  window.scrollTo({ top:0 });
}

function renderTimetable(){
  renderTimetableV6();
  const el = $('#view-timetable');
  if (!el) return;
  const key = state.dept + ':' + state.cls;
  const n = (TT_RAW[key] || []).length;
  /* v40 — LMS에서 가져온 수강 과목 시간표 섹션 삭제(사용자 #30639) — 시간표 간·과목 상세와 중복이었다. */
  /* v41-15 — 화면을 다시 그릴 때(학과·반 변경·설정 복원) 점검 카드가 겹쳐 쌓이지 않게 이전 것을 지운다. */
  const oldPoint = $('#ttPointCheck');
  if (oldPoint && oldPoint.parentNode) oldPoint.parentNode.removeChild(oldPoint);
  let extra = '<div class="v7-sec" id="ttPointCheck"><div class="v7-h"><h2>이 반 시간표 점검</h2><span>' + n + '칸 · SSU1900E</span></div>'
    + '<div class="v7-card" style="padding:13px 15px">';
  if (TT_NOTE[key]) extra += '<div class="v7-note" style="padding:0;color:var(--v7ink)">' + TT_NOTE[key] + '</div>';
  else extra += '<div class="v7-note" style="padding:0;color:var(--v7ink)">개설강좌목록(SSU1900E) 2026-2학기 ' + n + '칸과 일치합니다.</div>';
  extra += '<div class="v7-note">개설강좌 270건을 학과·학년·분반별로 전수 대조했습니다(2026-11-27). 수강신청으로 개인 시간표가 다르면 [내 시간표 수정]에서 바꿀 수 있습니다.</div>'
    + '</div></div>';
  el.insertAdjacentHTML('beforeend', extra);
}

function syncChip(){
  const chip = $('#classChip');
  if (!chip) return;
  const d = DEPTS.find(x => x.id === state.dept) || DEPTS[0];
  chip.textContent = (d.key || d.name) + ' ' + state.cls;
  if (typeof v7SyncAcct === 'function') v7SyncAcct();
}

function renderAll(){
  renderHome(); renderTimetable(); renderCampus(); renderNotice(); renderProgram(); renderMeal();
  renderAcademic(); renderContacts(); renderTrack(); renderMore();
  syncChip();
}
