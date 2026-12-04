const APP_NAME = '연암 캠퍼스 라이프';
const APP_VER = '1.0.5';
const API_DEFAULT = '/w';

const store = {
  get(k, d){ try{ const v = localStorage.getItem(k); return v === null ? d : JSON.parse(v); }catch(e){ return d; } },
  set(k, v){ try{ localStorage.setItem(k, JSON.stringify(v)); }catch(e){} storeChanged(k); },
  del(k){ try{ localStorage.removeItem(k); }catch(e){} storeChanged(k); }
};

const KEYS = {
  timetables:'ycl.timetables', active:'ycl.activeTimetable', personal:'ycl.personal',
  memos:'ycl.memos', theme:'ycl.theme', meal:'ycl.meal', keywords:'ycl.keywords', migrated:'ycl.migrated', api:'ycl.apiBase',
  academic:'ycl.academic', syncCode:'ycl.syncCode', syncRev:'ycl.syncRev', syncDirty:'ycl.syncDirty', syncAt:'ycl.syncAt'
};

function storeChanged(k){ if (typeof syncTouch === 'function') syncTouch(k); }

const API = String(store.get(KEYS.api, '') || API_DEFAULT).replace(/\/+$/, '');

(function migrate(){
  if (store.get(KEYS.migrated, false)) return;
  const map = [
    ['yc_my_events_v8', KEYS.personal], ['yc.theme.v1', KEYS.theme]
  ];
  map.forEach(function(p){
    try{
      const raw = localStorage.getItem(p[0]);
      if (raw === null || localStorage.getItem(p[1]) !== null) return;
      const val = p[0] === 'yc.theme.v1' ? JSON.stringify(raw) : raw;
      localStorage.setItem(p[1], val);
    }catch(e){}
  });
  store.set(KEYS.migrated, true);
})();

const state = {
  view: 'home',
  ttSel: null,
  selectedLecture: null,
  memoFilter: 'all',
  memoQuery: '',
  noticeCat: '전체',
  noticeQuery: '',
  noticeOpen: null,
  mealDate: null
};

const $ = (s, r) => (r || document).querySelector(s);
const $$ = (s, r) => Array.from((r || document).querySelectorAll(s));
const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;' }[c]));
const pad = (n) => String(n).padStart(2, '0');
const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);

const ymd = (d) => d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());
const ymdCompact = (d) => ymd(d).replace(/-/g, '');
const todayStr = () => ymd(new Date());
const toMin = (hhmm) => { const m = /(\d{1,2}):(\d{2})/.exec(String(hhmm || '')); return m ? (+m[1]) * 60 + (+m[2]) : null; };
const nowMin = () => { const n = new Date(); return n.getHours() * 60 + n.getMinutes(); };
const hm = (t) => { const m = /(\d{1,2}):(\d{2})/.exec(String(t || '')); return m ? pad(+m[1]) + ':' + m[2] : ''; };
const WEEKDAY = ['일', '월', '화', '수', '목', '금', '토'];

function parseDate(s){
  const t = String(s || '');
  if (/^\d{8}$/.test(t)) return new Date(+t.slice(0, 4), +t.slice(4, 6) - 1, +t.slice(6, 8));
  if (/^\d{4}-\d{2}-\d{2}/.test(t)) return new Date(+t.slice(0, 4), +t.slice(5, 7) - 1, +t.slice(8, 10));
  return null;
}

function daysUntil(s){
  const d = parseDate(s); if (!d) return null;
  const t = parseDate(todayStr());
  return Math.round((d - t) / 86400000);
}

function ddayText(n){
  if (n == null) return '';
  if (n === 0) return 'D-DAY';
  return n > 0 ? 'D-' + n : 'D+' + (-n);
}

function shortDate(s){
  const d = parseDate(s); if (!d) return '';
  const y = d.getFullYear() !== new Date().getFullYear() ? String(d.getFullYear()).slice(2) + '.' : '';
  return y + (d.getMonth() + 1) + '.' + d.getDate();
}

function longDate(d){ return (d.getMonth() + 1) + '월 ' + d.getDate() + '일 ' + WEEKDAY[d.getDay()] + '요일'; }

function applyTheme(){
  const t = store.get(KEYS.theme, 'system');
  const root = document.documentElement;
  if (t === 'light' || t === 'dark') root.setAttribute('data-theme', t);
  else root.removeAttribute('data-theme');
  const dark = t === 'dark' || (t !== 'light' && window.matchMedia('(prefers-color-scheme: dark)').matches);
  const meta = $('meta[name="theme-color"]');
  if (meta) meta.setAttribute('content', dark ? '#071022' : '#f2f6fc');
}
