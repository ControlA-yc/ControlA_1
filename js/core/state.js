/* js/core/state.js — 저장소(store)·앱 버전·화면 상태(state)·내 시간표 수정 저장 */

/* ---------------- 상태 ---------------- */
const store = {
  get(k, d){ try{ const v = localStorage.getItem(k); return v === null ? d : JSON.parse(v); }catch(e){ return d; } },
  set(k, v){ try{ localStorage.setItem(k, JSON.stringify(v)); }catch(e){} }
};

/* v44 — 화면에 보이는 앱 버전 표기(더보기 하단·앱 정보·진단 복사)는 이 두 값 한 곳에서 바꾼다.
   배포할 때 sw.js 의 VERSION('yc-campus-helper-vNN')과 같은 번호로 올린다 — tools/build_dist.py 가 다르면 경고한다. */
const APP_VER = 'v48';

const APP_DATE = '2026-12-01';

const state = {
  view:'home',
  dept: store.get('yc_dept', 'elec'),
  cls:  store.get('yc_cls', '1A'),
  menuOpen: true,
  ttEdit:false,
  trackId:'lgsp',
  trackSec:'',
  campusQ:'',
  campusBid:'all',
  noticeCat:'전체',
  noticeQ:'',
  noticeKw:false,
  progGrade:'all',
  progDept:'전체',
  progSort:'open',
  trackMerge: store.get('yc_track_merge_v6', ''),
  ctTab:'prof',
  ctQ:'',
  ctDept:'전체',
  attendUrl: store.get('yc_attend_url', ''),
  installHide: !!store.get('yc_install_hide', false),
  subs: store.get('yc_subs', { '장학':true, '취업':false, '비교과':true })
};

/* 내 시간표 수정(드랍·추가) — localStorage 저장 */
let EDIT = store.get('yc_tt_edit_v4', {});

const editKey = () => state.dept + ':' + state.cls;

const myEdit = () => { const e = EDIT[editKey()]; return e ? { drop:e.drop || [], add:e.add || [] } : { drop:[], add:[] }; };

function saveEdit(o){ EDIT[editKey()] = o; store.set('yc_tt_edit_v4', EDIT); }
