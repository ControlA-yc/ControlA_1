/* js/features/exams/import-xlsx.js — 시험 시간표 엑셀(.xlsx) 읽기 */

/* ---------- ③ 시험 시간표 엑셀(.xlsx) ---------- */
function v20ColIndex(ref){
  const m = /^([A-Z]+)/.exec(String(ref || '').toUpperCase());
  if (!m) return 0;
  let n = 0;
  for (let i = 0; i < m[1].length; i++) n = n * 26 + (m[1].charCodeAt(i) - 64);
  return n - 1;
}

async function xlsxUnzip(buf){
  const u8 = new Uint8Array(buf);
  const dv = new DataView(buf);
  let eocd = -1;
  for (let i = u8.length - 22; i >= 0 && i > u8.length - 66000; i--){
    if (dv.getUint32(i, true) === 0x06054b50){ eocd = i; break; }
  }
  if (eocd < 0) throw new Error('xlsx_zip');
  const count = dv.getUint16(eocd + 10, true);
  let off = dv.getUint32(eocd + 16, true);
  const files = {};
  for (let n = 0; n < count; n++){
    if (dv.getUint32(off, true) !== 0x02014b50) break;
    const method = dv.getUint16(off + 10, true);
    const compSize = dv.getUint32(off + 20, true);
    const nameLen = dv.getUint16(off + 28, true);
    const extraLen = dv.getUint16(off + 30, true);
    const cmtLen = dv.getUint16(off + 32, true);
    const lho = dv.getUint32(off + 42, true);
    const name = new TextDecoder('utf-8').decode(u8.subarray(off + 46, off + 46 + nameLen));
    const lNameLen = dv.getUint16(lho + 26, true);
    const lExtra = dv.getUint16(lho + 28, true);
    const start = lho + 30 + lNameLen + lExtra;
    files[name] = { method: method, raw: u8.subarray(start, start + compSize) };
    off += 46 + nameLen + extraLen + cmtLen;
  }
  return files;
}

async function xlsxEntryText(entry){
  if (!entry) return '';
  if (entry.method === 0) return new TextDecoder('utf-8').decode(entry.raw);
  if (typeof DecompressionStream === 'undefined') throw new Error('no_inflate');
  const stream = new Blob([entry.raw]).stream().pipeThrough(new DecompressionStream('deflate-raw'));
  return await new Response(stream).text();
}

/** 첫 워크시트를 2차원 문자열 배열로 읽는다(외부 라이브러리 없이 zip+xml 직접 해석). */
async function xlsxGrid(file){
  const entries = await xlsxUnzip(await file.arrayBuffer());
  const sstXml = await xlsxEntryText(entries['xl/sharedStrings.xml']);
  let sst = [];
  if (sstXml){
    const d = new DOMParser().parseFromString(sstXml, 'application/xml');
    sst = Array.prototype.map.call(d.getElementsByTagName('si'), function(si){
      return Array.prototype.map.call(si.getElementsByTagName('t'), function(t){ return t.textContent; }).join('');
    });
  }
  const name = Object.keys(entries).filter(function(n){ return /^xl\/worksheets\/sheet\d+\.xml$/.test(n); }).sort()[0];
  if (!name) throw new Error('xlsx_sheet');
  const doc = new DOMParser().parseFromString(await xlsxEntryText(entries[name]), 'application/xml');
  const grid = [];
  Array.prototype.forEach.call(doc.getElementsByTagName('row'), function(row){
    const r = Number(row.getAttribute('r')) - 1;
    if (!(r >= 0)) return;
    const arr = grid[r] || (grid[r] = []);
    Array.prototype.forEach.call(row.getElementsByTagName('c'), function(c){
      const col = v20ColIndex(c.getAttribute('r'));
      const t = c.getAttribute('t');
      let v = '';
      const vel = c.getElementsByTagName('v')[0];
      if (t === 's' && vel) v = sst[Number(vel.textContent)] || '';
      else if (t === 'inlineStr'){ const is = c.getElementsByTagName('t')[0]; v = is ? is.textContent : ''; }
      else if (vel) v = vel.textContent;
      arr[col] = String(v == null ? '' : v).replace(/\s+/g, ' ').trim();
    });
  });
  return grid;
}

function v20Period(v){
  const m = String(v == null ? '' : v).match(/(\d+)\s*(?:교시)?/);
  if (!m) return 0;
  const n = Number(m[1]);
  return n >= 1 && n <= 9 ? n : 0;
}

/** 시험 시간표(공지 PDF와 같은 학과별 표, 또는 과목·교시 목록형) → [{subject, period, room, grade}] */
function v20ExamRows(grid){
  const out = [];
  const hIdx = grid.findIndex(function(row){ return row && row.indexOf('과목') >= 0; });
  if (hIdx < 0) return out;
  const header = grid[hIdx];
  const subjCols = [];
  header.forEach(function(h2, i){ if (h2 === '과목') subjCols.push(i); });
  const listMode = header.indexOf('교시') >= 0 && subjCols.length === 1;
  if (listMode){
    const iSubj = subjCols[0], iPer = header.indexOf('교시'), iRoom = header.indexOf('강의실'), iGrade = header.indexOf('학년');
    grid.slice(hIdx + 1).forEach(function(row){
      if (!row || !row[iSubj]) return;
      out.push({ subject: row[iSubj], period: v20Period(row[iPer]), room: iRoom >= 0 ? (row[iRoom] || '') : '', grade: iGrade >= 0 ? (row[iGrade] || '') : '' });
    });
    return out;
  }
  const pairs = subjCols.map(function(c){
    let room = -1, grade = -1;
    for (let i = c - 1; i >= Math.max(0, c - 4); i--){
      if (room < 0 && header[i] === '강의실') room = i;
      if (grade < 0 && header[i] === '학년') grade = i;
    }
    return { subj: c, room: room, grade: grade };
  });
  let cur = 0;
  grid.forEach(function(row, ri){
    if (ri <= hIdx || !row) return;
    const p = v20Period(row[0]);
    if (p) cur = p;
    if (!cur) return;
    pairs.forEach(function(pr){
      const nm = String(row[pr.subj] || '').trim();
      if (!nm) return;
      out.push({ subject: nm, period: cur, room: pr.room >= 0 ? String(row[pr.room] || '').trim() : '', grade: pr.grade >= 0 ? String(row[pr.grade] || '').trim() : '' });
    });
  });
  return out;
}

function v20NormSubj(s){
  return String(s == null ? '' : s).replace(/\([^)]*\)/g, '').replace(/[\s·,.\-]/g, '').toLowerCase();
}

function v20MatchSubject(name, subs){
  const n = v20NormSubj(name);
  if (!n) return '';
  let best = '';
  subs.forEach(function(sub){
    const k = v20NormSubj(sub);
    if (!k || best) return;
    if (k === n || n.indexOf(k) === 0 || k.indexOf(n) === 0) best = sub;
  });
  return best;
}
