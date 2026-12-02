const PERSONAL_KINDS = ['국가근로', '동아리', '알바', '개인'];
const LECTURE_TONES = 8;

function loadTimetables(){ return store.get(KEYS.timetables, []).filter(t => t && t.id); }
function saveTimetables(list){ store.set(KEYS.timetables, list); }

function activeTimetable(){
  const list = loadTimetables();
  return list.find(t => t.id === store.get(KEYS.active, '')) || list[0] || null;
}

function setActiveTimetable(id){ store.set(KEYS.active, id); }

function timetableLabel(t){
  if (!t) return '시간표 없음';
  const s = [t.dept, t.cls].filter(Boolean).join(' ');
  return s || '내 시간표';
}

function createTimetable(dept, cls){
  const list = loadTimetables();
  const t = { id:uid(), dept:dept, cls:cls, lectures:[], created:Date.now() };
  list.push(t);
  saveTimetables(list);
  setActiveTimetable(t.id);
  return t;
}

function updateTimetable(id, fn){
  const list = loadTimetables();
  const t = list.find(x => x.id === id);
  if (!t) return null;
  fn(t);
  saveTimetables(list);
  return t;
}

function deleteTimetable(id){
  const list = loadTimetables().filter(t => t.id !== id);
  saveTimetables(list);
  if (store.get(KEYS.active, '') === id) setActiveTimetable(list[0] ? list[0].id : '');
}

function periodStart(p){ return PERIODS[p - 1][1]; }
function periodEnd(p){ return PERIODS[p - 1][2]; }
function timeRange(b){ return periodStart(b.start) + '–' + periodEnd(b.end); }
function periodLabel(b){ return b.start === b.end ? b.start + '교시' : b.start + '–' + b.end + '교시'; }

function rawLectures(){ const t = activeTimetable(); return t ? (t.lectures || []) : []; }

function lectures(){
  return rawLectures().map(function(l){
    const blocks = (l.slots || []).map(s => ({ day:+s.day, start:+s.start, end:+s.end, name:l.name, prof:l.prof || '', room:l.room || '', id:l.id, kind:'class' }))
      .sort((a, b) => a.day - b.day || a.start - b.start);
    return { id:l.id, name:l.name, prof:l.prof || '', room:l.room || '', tone:l.tone, blocks:blocks };
  }).sort(function(a, b){
    const x = a.blocks[0], y = b.blocks[0];
    if (!x || !y) return x ? -1 : y ? 1 : 0;
    return x.day - y.day || x.start - y.start;
  });
}

function lectureById(id){ return lectures().find(l => l.id === id) || null; }

function saveLecture(rec){
  const t = activeTimetable();
  if (!t) return;
  updateTimetable(t.id, function(tt){
    tt.lectures = tt.lectures || [];
    const i = tt.lectures.findIndex(l => l.id === rec.id);
    if (i >= 0) tt.lectures[i] = rec; else tt.lectures.push(rec);
  });
}

function removeLecture(id){
  const t = activeTimetable();
  if (t) updateTimetable(t.id, tt => { tt.lectures = (tt.lectures || []).filter(l => l.id !== id); });
}

function nextTone(){
  const used = rawLectures().map(l => l.tone);
  for (let i = 0; i < LECTURE_TONES; i++) if (used.indexOf(i) < 0) return i;
  return used.length % LECTURE_TONES;
}

function lectureSchedule(l){
  return l.blocks.length ? l.blocks.map(b => DAYS[b.day - 1] + ' ' + periodStart(b.start)).join(' · ') : '시간 미정';
}

function toneOf(id){
  const l = rawLectures().find(x => x.id === id);
  if (l && l.tone != null) return l.tone;
  let h = 0;
  for (let i = 0; i < id.length; i++) h = (h * 31 + id.charCodeAt(i)) >>> 0;
  return h % LECTURE_TONES;
}

function loadPersonal(){ return store.get(KEYS.personal, []).filter(p => p && p.title && p.day >= 1 && p.day <= 5); }
function savePersonal(list){ store.set(KEYS.personal, list); }

function personalBlocks(){
  return loadPersonal().map(p => ({
    day:+p.day, start:+p.start, end:+p.end, name:p.title, prof:p.memo || '', room:p.room || '',
    id:'pers:' + p.id, uid:p.id, kind:'personal', tag:p.kind || '개인'
  }));
}

function lectureBlocks(){
  const out = [];
  lectures().forEach(l => l.blocks.forEach(b => out.push(b)));
  return out;
}

function allBlocks(){ return lectureBlocks().concat(personalBlocks()); }

function blockState(b){
  const m = nowMin();
  const s = toMin(periodStart(b.start)), e = toMin(periodEnd(b.end));
  if (m < s) return 'before';
  if (m >= e) return 'past';
  return 'now';
}

function todayBlocks(){
  const d = new Date().getDay();
  if (d < 1 || d > 5) return [];
  return allBlocks().filter(b => b.day === d).sort((a, b) => a.start - b.start);
}

function nowNext(){
  const dow = new Date().getDay();
  const today = todayBlocks().filter(b => b.kind !== 'personal');
  const cur = today.find(b => blockState(b) === 'now');
  if (cur) return { mode:'now', b:cur };
  const nxt = today.find(b => blockState(b) === 'before');
  if (nxt) return { mode:'next', b:nxt };
  const all = lectureBlocks();
  for (let k = 1; k <= 7; k++){
    const d = ((dow + k - 1) % 7) + 1;
    if (d > 5) continue;
    const list = all.filter(b => b.day === d).sort((a, b) => a.start - b.start);
    if (list.length) return { mode:'later', b:list[0], gap:k };
  }
  return { mode:'none' };
}
