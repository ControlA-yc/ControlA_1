/* js/features/exams/import-file.js — 시험 시간표 파일 종류별 해석과 폼 채우기 */

/* ---------- v34: 엑셀(.xlsx) · CSV · HTML로 저장된 .xls ---------- */
function v34TextOf(buf){
  const u8 = new Uint8Array(buf);
  try { return new TextDecoder('utf-8', { fatal: false }).decode(u8).replace(/^\uFEFF/, ''); } catch (e) {}
  try { return new TextDecoder('euc-kr').decode(u8); } catch (e) {}
  return '';
}

function v34CsvGrid(text){
  const rows = [];
  let row = [], cell = '', q = false;
  for (let i = 0; i < text.length; i++){
    const c = text[i];
    if (q){
      if (c === '"' && text[i + 1] === '"'){ cell += '"'; i++; }
      else if (c === '"') q = false;
      else cell += c;
    } else if (c === '"') q = true;
    else if (c === ',' || c === '\t'){ row.push(cell); cell = ''; }
    else if (c === '\n'){ row.push(cell); rows.push(row); row = []; cell = ''; }
    else if (c !== '\r') cell += c;
  }
  if (cell || row.length){ row.push(cell); rows.push(row); }
  return rows.map(function(r){ return r.map(function(v){ return String(v || '').replace(/\s+/g, ' ').trim(); }); });
}

function v34HtmlGrid(text){
  const doc = new DOMParser().parseFromString(text, 'text/html');
  const table = doc.querySelector('table');
  if (!table) return null;
  return Array.prototype.map.call(table.querySelectorAll('tr'), function(tr){
    return Array.prototype.map.call(tr.querySelectorAll('th,td'), function(td){
      return String(td.textContent || '').replace(/\s+/g, ' ').trim();
    });
  }).filter(function(r){ return r.length; });
}

/* 엑셀·CSV·HTML 표 → [{subject, per, room}] (기존 v20 표 해석 재사용) */
async function v34SheetExam(file, grid){
  const rows = v20ExamRows(grid);
  const subs = v17ExamSubjects();
  const picked = [];
  rows.forEach(function(r){
    const m = v20MatchSubject(r.subject, subs);
    if (!m) return;
    if (picked.some(function(x){ return x.subject === m; })) return;
    picked.push({ subject: m, per: r.period, perEnd: r.period, room: r.room, date: null, hit: 3, ban: '' });
  });
  return { rows: rows.length, picked: picked };
}

/* 파일 종류를 보고 알맞은 해석기로 넘긴다 */
async function v34ExamFile(file, subs, myBan){
  const name = String(file.name || '').toLowerCase();
  const buf = await file.arrayBuffer();
  const h = new Uint8Array(buf.slice(0, 8));
  const isPdf = name.slice(-4) === '.pdf' || (h[0] === 0x25 && h[1] === 0x50 && h[2] === 0x44 && h[3] === 0x46);
  if (isPdf) return await v34PdfExam(file, subs, myBan);
  const isZip = h[0] === 0x50 && h[1] === 0x4b;
  if (isZip || name.slice(-5) === '.xlsx') return await v34SheetExam(file, await xlsxGrid(file));
  if (h[0] === 0xD0 && h[1] === 0xCF && h[2] === 0x11 && h[3] === 0xE0) throw new Error('xls_old');
  const text = v34TextOf(buf);
  if (!text.trim()) throw new Error('file_empty');
  const html = v34HtmlGrid(text);
  if (html && html.length) return await v34SheetExam(file, html);
  return await v34SheetExam(file, v34CsvGrid(text));
}

/* 시험 날짜(월/일)의 연도: 오늘과 가장 가까운 해(연말에 1월 시험이면 다음 해) */
function v34YearFor(m, d){
  const now = new Date();
  let best = now.getFullYear(), bd = Infinity;
  [now.getFullYear() - 1, now.getFullYear(), now.getFullYear() + 1].forEach(function(y){
    const t = new Date(y, m - 1, d).getTime();
    const diff = Math.abs(t - now.getTime());
    if (diff < bd){ bd = diff; best = y; }
  });
  return best;
}

function v34IsoDate(dt){
  if (!dt) return '';
  return v34YearFor(dt.m, dt.d) + '-' + pad(dt.m) + '-' + pad(dt.d);
}

function v34ErrMsg(code){
  const map = {
    pdf_scan: '텍스트가 없는 스캔 PDF예요. 엑셀(.xlsx·.csv)로 올리거나 아래에 직접 입력해 주세요.',
    pdf_locked: '암호가 걸린 PDF예요. 암호를 풀어서 다시 올려 주세요.',
    pdf_lib: 'PDF를 읽는 도구를 불러오지 못했어요. 인터넷에 연결한 뒤 한 번만 열어 주면 다음부터는 오프라인에서도 읽어요.',
    pdf_open: 'PDF를 열지 못했어요. 다른 PDF로 다시 시도해 주세요.',
    xls_old: '예전 .xls 형식은 읽지 못해요. 엑셀에서 .xlsx로 저장하거나 PDF로 올려 주세요.',
    file_empty: '파일이 비어 있어요. 다른 파일로 다시 시도해 주세요.',
    xlsx_zip: '엑셀 파일을 열지 못했어요. .xlsx로 저장해 다시 올려 주세요.',
    xlsx_sheet: '엑셀에서 시트를 찾지 못했어요. .xlsx로 저장해 다시 올려 주세요.'
  };
  return map[code] || '';
}

/* 읽은 결과를 폼에 채우고 미리보기를 그린다 */
function v34FillExam(picked, msgEl, prevEl){
  const subs = v17ExamSubjects();
  const fileDate = (($('#examDate') || {}).value || '');
  let filled = 0, weak = 0;
  const lines = [];
  picked.forEach(function(p){
    const i = subs.indexOf(p.subject);
    if (i < 0) return;
    const iso = v34IsoDate(p.date) || fileDate;
    const dateEl = $('#sheetBody [data-exam-date="' + i + '"]');
    const perEl = $('#sheetBody [data-exam-per="' + i + '"]');
    const roomEl = $('#sheetBody [data-exam-room="' + i + '"]');
    if (iso && dateEl) dateEl.value = iso;
    if (p.per && perEl) perEl.value = String(p.per);
    if (p.room && roomEl) roomEl.value = p.room;
    filled += 1;
    if (p.hit < 3) weak += 1;
    const when = (iso ? fmtDate(iso) : '날짜 미정') + (p.per ? ' · ' + p.per + (p.perEnd > p.per ? '~' + p.perEnd : '') + '교시' : '');
    lines.push('<div class="due-row" style="padding:5px 0"><div class="ct"><div class="t">' + esc(p.subject)
      + (p.hit < 3 ? ' <span style="font-weight:600;color:var(--v7sub)">확인</span>' : '') + '</div>'
      + '<div class="s">' + esc(when + (p.room ? ' · ' + p.room : '')) + '</div></div></div>');
  });
  if (prevEl) prevEl.innerHTML = lines.length ? lines.join('') : '';
  if (!filled){
    if (msgEl) msgEl.textContent = '파일에서 시험 일정을 찾았지만 내 시간표 과목과 맞는 것이 없어요. 아래에 직접 넣어 주세요.';
    return 0;
  }
  if (msgEl) msgEl.textContent = filled + '과목을 채웠어요.' + (weak ? ' (' + weak + '과목은 이름이 잘려 보여 [확인] 표시)' : '')
    + ' 날짜를 확인하고 [저장]을 눌러 주세요.';
  return filled;
}
