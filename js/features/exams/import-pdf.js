/* js/features/exams/import-pdf.js — 시험 시간표 PDF 읽기(pdf.js) */

/* v34 — v20 의 엑셀 전용 읽기(v20ExamImport)는 아래 파일 읽기(v34ExamFile)로 통합됐다. */

/* ==================================================================== */
/* v34 — 시험 시간표 파일 읽기: 엑셀(.xlsx · .csv) + PDF(.pdf)           */
/*   사용자 #29391 "시험 일정 파일 등록할때 pdf도 가능하게 해줘 / 엑셀이랑 pdf"  */
/*   PDF는 pdf.js(로컬 vendor · 서비스워커 캐시)로 글자 조각과 좌표를 뽑아  */
/*   ① 표 형식(학과·반별 격자: 날짜 열 + 교시 칸) → 날짜·교시·강의실       */
/*   ② 줄글·목록 형식 → 줄에서 날짜·교시·강의실을 정규식으로                */
/*   로 내 시간표 과목과 맞춘다. 파일은 이 기기 안에서만 읽고 서버로 보내지 않는다. */
/* ==================================================================== */
const V34 = {
  LIB: 'vendor/pdfjs/pdf.min.js',
  WORKER: 'vendor/pdfjs/pdf.worker.min.js',
  MAX_PAGES: 6,
  lib: null
};

function v34PdfLib(){
  const ready = function(){
    try { if (!window.pdfjsLib.GlobalWorkerOptions.workerSrc) window.pdfjsLib.GlobalWorkerOptions.workerSrc = V34.WORKER; } catch (e) {}
    return window.pdfjsLib;
  };
  if (window.pdfjsLib) return Promise.resolve(ready());
  if (V34.lib) return V34.lib;
  V34.lib = new Promise(function(resolve, reject){
    const s = document.createElement('script');
    s.src = V34.LIB;
    s.async = true;
    s.onload = function(){
      if (!window.pdfjsLib){ V34.lib = null; reject(new Error('pdf_lib')); return; }
      resolve(ready());
    };
    s.onerror = function(){ V34.lib = null; reject(new Error('pdf_lib')); };
    document.head.appendChild(s);
  });
  return V34.lib;
}

/* 페이지의 글자 조각(y는 위에서 아래로) + 세로 테두리 x */
async function v34ReadPage(page){
  const lib = window.pdfjsLib;
  const view = page.view || [0, 0, 612, 792];
  const items = [];
  const tc = await page.getTextContent();
  (tc.items || []).forEach(function(it){
    const s = String(it.str == null ? '' : it.str);
    if (!s.trim()) return;
    const t = it.transform || [1, 0, 0, 1, 0, 0];
    const fs = Math.sqrt(t[2] * t[2] + t[3] * t[3]) || 8;
    items.push({ s: s, x: t[4], y: view[3] - t[5], w: it.width || 0, fs: fs });
  });
  /* 칸 좌우 테두리를 알면 병합 칸(2~3교시짜리 시험)의 시작 교시를 정확히 잡는다 */
  const raw = [];
  try {
    const ops = await page.getOperatorList();
    const O = lib.OPS;
    const stack = [];
    let ctm = [1, 0, 0, 1, 0, 0];
    const mul = function(m, n){
      return [ m[0]*n[0] + m[2]*n[1], m[1]*n[0] + m[3]*n[1],
               m[0]*n[2] + m[2]*n[3], m[1]*n[2] + m[3]*n[3],
               m[0]*n[4] + m[2]*n[5] + m[4], m[1]*n[4] + m[3]*n[5] + m[5] ];
    };
    for (let i = 0; i < ops.fnArray.length; i++){
      const fn = ops.fnArray[i], a = ops.argsArray[i];
      if (fn === O.save) stack.push(ctm);
      else if (fn === O.restore){ if (stack.length) ctm = stack.pop(); }
      else if (fn === O.transform) ctm = mul(ctm, a);
      else if (fn === O.constructPath){
        const codes = a[0] || [], co = a[1] || [];
        const px = function(k){ return ctm[0] * co[k] + ctm[2] * co[k + 1] + ctm[4]; };
        const py = function(k){ return ctm[1] * co[k] + ctm[3] * co[k + 1] + ctm[5]; };
        const seg = function(x0, y0, x1, y1){
          if (Math.abs(x0 - x1) < 1.2 && Math.abs(y1 - y0) > 6) raw.push((x0 + x1) / 2);
        };
        let p = 0;
        for (let c = 0; c < codes.length; c++){
          const code = codes[c];
          if (code === 13 || code === 14 || code === 15 || code === 16 || code === 17 || code === 19){
            const n = (code === 13 || code === 14) ? 2 : code === 15 ? 6 : 4;
            if (code === 19){
              const x = px(p), y = py(p), w = co[p + 2] * ctm[0], h = co[p + 3] * ctm[3];
              seg(x, y, x, y + h); seg(x + w, y, x + w, y + h);
            } else if (c > 0 && codes[c - 1] !== 18){
              seg(px(p - 2), py(p - 2), px(p), py(p));
            }
            p += n;
          } else if (code !== 18) break;
          if (p > co.length) break;
        }
      }
    }
  } catch (e) { /* 테두리가 없어도 글자만으로 읽는다 */ }
  return { items: items, vlines: v34Cluster(raw, 1.6), w: view[2] - view[0], h: view[3] - view[1] };
}

/* 글자 조각 → 줄(같은 높이) */
function v34LinesOf(items){
  const s = items.slice().sort(function(a, b){ return a.y - b.y || a.x - b.x; });
  const lines = [];
  s.forEach(function(it){
    const ln = lines[lines.length - 1];
    if (ln && Math.abs(it.y - ln.y) <= 1.8) ln.items.push(it);
    else lines.push({ y: it.y, items: [it] });
  });
  lines.forEach(function(ln){ ln.items.sort(function(a, b){ return a.x - b.x; }); });
  return lines;
}

/* 줄 안에서 서로 붙은 글자 조각을 한 덩어리로 (칸 경계는 띄어 쓴 빈칸보다 멀다) */
function v34Runs(line){
  const runs = [];
  line.items.forEach(function(it){
    const r = runs[runs.length - 1];
    const gap = r ? it.x - r.x1 : 0;
    if (r && gap <= Math.max(1.1, it.fs * 0.34)){
      r.items.push(it);
      r.x1 = Math.max(r.x1, it.x + it.w);
    } else runs.push({ y: line.y, fs: it.fs, x0: it.x, x1: it.x + it.w, items: [it] });
  });
  return runs;
}

/* 줄 묶음 → 칸: 위아래 줄이 x에서 겹치면 같은 칸 */
function v34BlocksFromLines(lines){
  const blocks = [];
  lines.forEach(function(ln){
    v34Runs(ln).forEach(function(run){
      let best = null, bestRatio = 0;
      blocks.forEach(function(bl){
        if (ln.y - bl.y1 > Math.max(9, run.fs * 2.8)) return;
        const ov = Math.min(run.x1, bl.x1) - Math.max(run.x0, bl.x0);
        if (ov <= 0) return;
        const ratio = ov / Math.min(run.x1 - run.x0, bl.x1 - bl.x0);
        if (ratio > 0.16 && ratio > bestRatio){ best = bl; bestRatio = ratio; }
      });
      if (best){
        best.items = best.items.concat(run.items);
        best.x0 = Math.min(best.x0, run.x0);
        best.x1 = Math.max(best.x1, run.x1);
        best.y1 = Math.max(best.y1, ln.y);
      } else blocks.push({ x0: run.x0, x1: run.x1, y0: ln.y, y1: ln.y, fs: run.fs, items: run.items.slice() });
    });
  });
  blocks.forEach(function(bl){
    bl.items.sort(function(a, b){ return a.y - b.y || a.x - b.x; });
    bl.text = bl.items.map(function(it){ return it.s; }).join(' ');
    bl.cy = (bl.y0 + bl.y1) / 2;
  });
  return blocks;
}

/* 한 행(반) 안의 글자 → 칸 묶음. 경계에 걸친 줄은 양쪽 행이 조금씩 나눠 갖는다 */
function v34BlocksInBand(items, top, bot){
  return v34BlocksFromLines(v34LinesOf(items.filter(function(it){
    const cy = it.y - it.fs * 0.35;
    return cy >= top && cy < bot;
  })));
}

/* 값 목록을 tol 안에서 묶어 대표값 배열로 */
function v34Cluster(vals, tol){
  const s = vals.slice().sort(function(a, b){ return a - b; });
  const out = [];
  s.forEach(function(v){
    const last = out[out.length - 1];
    if (last && Math.abs(v - last.sum / last.n) <= tol){ last.sum += v; last.n++; }
    else out.push({ sum: v, n: 1 });
  });
  return out.map(function(g){ return g.sum / g.n; });
}

const V34_ROOM = /^(?:[A-Z]\s?\d{3,4}|미래관\s?\d{0,3}|\d{3,4})$/;

function v34DateList(text){
  const out = [];
  const re = /(\d{1,2})\s*\/\s*(\d{1,2})/g;
  let m;
  while ((m = re.exec(String(text || '')))){
    const mo = +m[1], d = +m[2];
    if (mo >= 1 && mo <= 12 && d >= 1 && d <= 31) out.push({ m: mo, d: d });
  }
  return out;
}

function v34PeriodOf(text){
  const t = String(text || '');
  let m = /(\d{1,2})\s*교시\s*[-~]\s*(\d{1,2})/.exec(t);
  if (m) return Math.min(11, +m[1]);
  m = /(\d{1,2})\s*교시/.exec(t);
  if (m) return Math.min(11, +m[1]);
  m = /(?:^|\s)(\d{1,2})\s*시간(?:\s|$)/.exec(t);
  if (m) return Math.min(11, +m[1]);
  return 0;
}

function v34RoomOf(text){
  const tok = String(text || '').split(/[\s|,/·]+/);
  for (let i = tok.length - 1; i >= 0; i--) if (V34_ROOM.test(tok[i])) return tok[i].replace(/\s+/g, '');
  return '';
}

function v34Norm(s){ return String(s == null ? '' : s).replace(/\([^)]*\)/g, '').replace(/[\s·,.\-:/|]/g, '').toLowerCase(); }

function v34Near(vals, x, dir){
  let best = null;
  for (let i = 0; i < vals.length; i++){
    const v = vals[i];
    if (dir < 0 && v <= x + 1.2 && (best === null || v > best)) best = v;
    if (dir > 0 && v >= x - 1.2 && (best === null || v < best)) best = v;
  }
  return best;
}

/* 표 형식: 날짜 머리줄 + 교시 숫자줄 → 날짜·교시 열, 반 이름 → 행 */
function v34Table(pg){
  const items = pg.items;
  if (items.length < 24) return null;
  const lines = v34LinesOf(items);
  let dateLine = null;
  for (let i = 0; i < Math.min(lines.length, 14); i++){
    const txt = lines[i].items.map(function(it){ return it.s; }).join(' ');
    if (v34DateList(txt).length >= 2){ dateLine = lines[i]; break; }
  }
  if (!dateLine) return null;
  const dates = v34DateList(dateLine.items.map(function(it){ return it.s; }).join(' '));

  let perLine = null;
  for (let i = 0; i < lines.length; i++){
    const ln = lines[i];
    if (ln.y <= dateLine.y || ln.y > dateLine.y + Math.max(18, dateLine.items[0].fs * 3.4)) continue;
    const digits = ln.items.filter(function(it){ return /^\d{1,2}$/.test(it.s.trim()); });
    if (digits.length >= Math.max(4, dates.length * 2)){ perLine = { y: ln.y, digits: digits }; break; }
  }
  if (!perLine) return null;

  /* 날짜별 교시 묶음: 숫자가 다시 1로 돌아가는 자리에서 끊는다 */
  const bands = [];
  let cur = [];
  perLine.digits.slice().sort(function(a, b){ return a.x - b.x; }).forEach(function(it){
    const n = +it.s.trim();
    if (cur.length && n <= cur[cur.length - 1].n){ bands.push(cur); cur = []; }
    cur.push({ n: n, x: it.x, w: it.w });
  });
  if (cur.length) bands.push(cur);
  if (bands.length < 2) return null;

  const cols = [];
  bands.forEach(function(b, bi){
    const xs = b.map(function(t){ return t.x + t.w / 2; });
    const bounds = [xs[0] - (xs.length > 1 ? (xs[1] - xs[0]) / 2 : 8)];
    for (let k = 1; k < xs.length; k++) bounds.push((xs[k - 1] + xs[k]) / 2);
    bounds.push(xs[xs.length - 1] + (xs.length > 1 ? (xs[xs.length - 1] - xs[xs.length - 2]) / 2 : 8));
    cols.push({ date: dates[bi] || null, bounds: bounds });
  });
  const headY = perLine.y + perLine.digits[0].fs;
  const body = items.filter(function(it){ return it.y - it.fs * 0.35 > headY; });
  if (body.length < 8) return null;

  /* 반 이름(A~F) 열: 한 글자 조각이 가장 많이 모인 x */
  const letters = body.filter(function(it){ return /^[A-F]$/.test(it.s.trim()) && it.fs < 12; });
  let banX = null, bestN = 0;
  if (letters.length){
    v34Cluster(letters.map(function(it){ return it.x + it.w / 2; }), 4).forEach(function(x){
      const n = letters.filter(function(it){ return Math.abs(it.x + it.w / 2 - x) < 4; }).length;
      if (n > bestN){ bestN = n; banX = x; }
    });
    if (bestN < 3) banX = null;
  }
  const rows = [];
  if (banX != null){
    const marks = letters.filter(function(it){ return Math.abs(it.x + it.w / 2 - banX) < 4; })
      .sort(function(a, b){ return a.y - b.y; });
    marks.forEach(function(it, i){
      const cy = it.y - it.fs * 0.35;
      const prevCy = i ? marks[i - 1].y - marks[i - 1].fs * 0.35 : cy - it.fs * 2.6;
      const nextCy = i + 1 < marks.length ? marks[i + 1].y - marks[i + 1].fs * 0.35 : cy + it.fs * 2.6;
      rows.push({ ban: it.s.trim(), top: (prevCy + cy) / 2, bot: (cy + nextCy) / 2 });
    });
  }
  if (!rows.length){
    const ys = v34Cluster(body.map(function(it){ return it.y; }), 3);
    for (let i = 0; i + 1 < ys.length; i++) rows.push({ ban: '', top: ys[i], bot: ys[i + 1] });
  }

  const loc = function(x){
    for (let i = 0; i < cols.length; i++){
      const bs = cols[i].bounds;
      if (x < bs[0] - 1 || x >= bs[bs.length - 1] + 1) continue;
      for (let k = 0; k + 1 < bs.length; k++) if (x >= bs[k] && x < bs[k + 1]) return { band: i, per: k + 1, date: cols[i].date };
    }
    return null;
  };

  const vl = pg.vlines || [];
  const cells = [];
  rows.forEach(function(r){
    const slack = Math.max(10, r.bot - r.top) * 0.22;
    v34BlocksInBand(body, r.top - slack, r.bot + slack).forEach(function(bl){
      /* 칸의 실제 좌우 테두리가 있으면 그것으로 병합 칸의 시작 교시를 잡는다 */
      let left = v34Near(vl, bl.x0, -1), right = v34Near(vl, bl.x1, 1);
      if (left === null || right === null || right - left < 4 || right - left > pg.w * 0.9){ left = bl.x0; right = bl.x1; }
      const at = loc(left + 1.5) || loc(bl.x0 + 0.6) || loc((bl.x0 + bl.x1) / 2);
      if (!at || !at.date) return;
      const endAt = loc(right - 1.5) || loc(bl.x1 - 0.6);
      cells.push({
        text: bl.text,
        norm: v34Norm(bl.text),
        date: at.date,
        per: at.per,
        perEnd: endAt && endAt.band === at.band ? Math.max(at.per, endAt.per) : at.per,
        room: v34RoomOf(bl.text),
        ban: r.ban || '',
        kind: 'table'
      });
    });
  });
  return cells.length ? cells : null;
}

/* v41-12 — 학교의 '날짜 한 장' 시험 시간표 PDF
   (2026-2 중간·기말고사 공지: 페이지 머리 '(10/29)', 왼쪽 교시 숫자 행, 학과 묶음 열,
    칸 안에 학년/반 · 인원 · 과목 · 출제교수). 날짜가 페이지마다 하나라 v34Table(날짜 열 여러 개)로는 읽히지 않는다. */
function v34DeptPage(pg){
  const items = pg.items || [];
  if (items.length < 40 || !pg.w || !pg.h) return null;

  /* ① 날짜: 페이지 머리(위 14%)의 (10/29) 같은 표기 */
  let date = null;
  items.forEach(function(it){
    if (date || it.y >= pg.h * 0.14) return;
    const m = String(it.s).match(/(\d{1,2})\s*[\/.월]\s*(\d{1,2})/);
    if (m && +m[1] >= 1 && +m[1] <= 12 && +m[2] >= 1 && +m[2] <= 31) date = { m: +m[1], d: +m[2] };
  });
  if (!date) return null;

  /* ② 교시 행: 왼쪽 띠(폭 8% 안)에 있는 1~9 숫자의 y */
  const perY = {};
  items.forEach(function(it){
    const t = String(it.s).trim();
    if (it.x < pg.w * 0.08 && /^[1-9]$/.test(t)) perY[+t] = it.y + it.fs * 0.35;
  });
  const pers = Object.keys(perY).map(Number).sort(function(a, b){ return a - b; });
  if (pers.length < 3) return null;

  /* ③ 학과 묶음 열: '학년' 머리글 x 로 경계를 나누고 묶음 안 '출제' 머리글 x 를 찾는다 */
  const heads = items.filter(function(it){ return String(it.s).trim() === '학년'; })
    .map(function(it){ return { x: it.x, y: it.y, fs: it.fs }; })
    .sort(function(a, b){ return a.x - b.x; });
  if (heads.length < 2) return null;
  const headY = heads[0].y;
  const groups = heads.map(function(h, i){
    const left = i ? (heads[i - 1].x + h.x) / 2 : 0;
    const right = i + 1 < heads.length ? (h.x + heads[i + 1].x) / 2 : pg.w;
    const profs = items.filter(function(it){
      return Math.abs(it.y - headY) < it.fs * 2.4 && it.x >= left && it.x < right && String(it.s).trim() === '출제';
    }).sort(function(a, b){ return a.x - b.x; });
    return { left: left, right: right, profX: profs.length ? profs[0].x : null };
  }).filter(function(g){ return g.right - g.left > 20; });
  if (!groups.length) return null;

  /* ④ 칸 읽기: 반 이름(1E·2C1)과 같은 줄 오른쪽의 과목 — 교시는 가장 가까운 왼쪽 숫자로 */
  const out = [];
  groups.forEach(function(g){
    const inG = items.filter(function(it){ return it.x >= g.left && it.x < g.right; });
    const hi = g.profX != null ? g.profX - 3 : g.right;
    inG.forEach(function(ban){
      const bt = String(ban.s).trim();
      if (!/^[1-3][A-F]\d?$/.test(bt)) return;
      const cy = ban.y + ban.fs * 0.35;
      let per = 0, best = 1e9;
      pers.forEach(function(n){ const dd = Math.abs(perY[n] - cy); if (dd < best){ best = dd; per = n; } });
      if (!per || best > 32) return;             /* 교시 행에서 너무 떨어진 글자(제목·합계)는 뺀다 */
      const same = inG.filter(function(it){
        return Math.abs(it.y - ban.y) <= ban.fs * 0.7 && it.x > ban.x + 12 && it.x < hi
          && /[가-힣A-Za-z]/.test(String(it.s)) && String(it.s).trim().length >= 2;
      }).sort(function(a, b){ return String(b.s).length - String(a.s).length; });
      if (!same.length) return;
      const name = same[0];
      /* 강의실 열이 따로 있는 공지(최종 시간표) — 같은 줄의 호실 표기(A207·L204) */
      const roomCell = inG.filter(function(it){
        return Math.abs(it.y - ban.y) <= ban.fs * 0.7 && it !== ban && it !== name
          && /^[A-Z]{1,2}\d{3}$/.test(String(it.s).trim());
      })[0];
      out.push({ text: String(name.s).trim(), norm: v34Norm(name.s),
                 date: { m: date.m, d: date.d }, per: per, perEnd: per,
                 room: v34RoomOf(name.s) || (roomCell ? String(roomCell.s).trim() : ''),
                 ban: bt.replace(/^\d/, ''), kind: 'dept' });
    });
  });
  return out.length ? out : null;
}

/* 줄글·목록 형식: 줄마다 날짜·교시·강의실을 찾는다 */
function v34PlainLines(pg){
  const out = [];
  v34LinesOf(pg.items).forEach(function(ln){
    let text = '', prev = null;
    ln.items.forEach(function(it){
      if (prev && it.x - prev.x1 > Math.max(1.1, it.fs * 0.26)) text += ' ';
      text += it.s;
      prev = { x1: it.x + it.w };
    });
    const ds = v34DateList(text);
    if (!ds.length) return;
    out.push({ text: text, norm: v34Norm(text), date: { m: ds[0].m, d: ds[0].d }, per: v34PeriodOf(text),
               perEnd: 0, room: v34RoomOf(text), ban: '', kind: 'plain' });
  });
  return out;
}

/* 두 문자열의 최장 공통 부분열 길이 */
function v34Lcs(a, b){
  const n = a.length, m = b.length;
  if (!n || !m) return 0;
  let prev = new Array(m + 1).fill(0), cur = new Array(m + 1).fill(0);
  for (let i = 1; i <= n; i++){
    for (let j = 1; j <= m; j++){
      cur[j] = a.charCodeAt(i - 1) === b.charCodeAt(j - 1) ? prev[j - 1] + 1 : Math.max(prev[j], cur[j - 1]);
    }
    const t = prev; prev = cur; cur = t;
    cur.fill(0);
  }
  return prev[m];
}

/* 칸 글자와 내 과목 이름의 일치 정도: 3 완전 · 2 대부분 · 1 일부(확인 필요) · 0 없음
   시험시간표 PDF는 칸이 좁아 과목명이 잘려 보이는 경우가 많다('바른인 성', '정신'). */
function v34Hit(cellText, cellNorm, subjNorm){
  if (!cellNorm || !subjNorm) return 0;
  if (cellNorm.indexOf(subjNorm) >= 0) return 3;
  const lcs = v34Lcs(cellNorm, subjNorm);
  if (lcs >= 4 && lcs / subjNorm.length >= 0.62) return 2;
  const tok = String(cellText || '').split(/[\s|,/·]+/).map(v34Norm);
  for (let i = 0; i < tok.length; i++){
    const t = tok[i];
    if (t.length < 2 || t.length >= subjNorm.length || V34_ROOM.test(t)) continue;
    if (subjNorm.indexOf(t) === 0 || subjNorm.lastIndexOf(t) === subjNorm.length - t.length) return 1;
  }
  return 0;
}

/* 읽은 칸 ↔ 내 과목 맞추기: 그 칸에서 가장 잘 맞는 과목만, 같으면 내 반 → 교시·강의실 */
function v34Match(cands, subs, myBan){
  const keep = [];
  cands.forEach(function(c, ci){
    c._i = ci;
    subs.forEach(function(sub){
      const k = v34Norm(sub);
      if (k.length < 2) return;
      const hit = v34Hit(c.text, c.norm, k);
      if (hit) keep.push({ subject: sub, cand: c, hit: hit });
    });
  });
  const bestOfCell = {};
  keep.forEach(function(h){ bestOfCell[h.cand._i] = Math.max(bestOfCell[h.cand._i] || 0, h.hit); });
  const bySub = {};
  keep.forEach(function(h){
    if (h.hit < bestOfCell[h.cand._i]) return;
    /* 반 이름이 읽힌 표에서는 내 반 줄만 본다 — 다른 반의 같은 이름 과목을 끌어오지 않게 */
    if (h.cand.ban && myBan && h.cand.ban !== myBan) return;
    const score = h.hit * 100 + ((h.cand.ban && myBan && h.cand.ban === myBan) ? 250 : 0)
      + (h.cand.per ? 5 : 0) + (h.cand.room ? 3 : 0) + Math.min(9, v34Lcs(h.cand.norm, v34Norm(h.subject)));
    const prev = bySub[h.subject];
    if (!prev){ bySub[h.subject] = { score: score, hit: h.hit, cand: h.cand, dups: 0 }; return; }
    prev.dups += 1;
    if (score > prev.score) bySub[h.subject] = { score: score, hit: h.hit, cand: h.cand, dups: prev.dups };
  });
  return Object.keys(bySub).map(function(k){
    const v = bySub[k];
    return { subject: k, date: v.cand.date, per: v.cand.per, perEnd: v.cand.perEnd || v.cand.per,
             room: v.cand.room, ban: v.cand.ban, hit: v.hit, text: v.cand.text, dups: v.dups };
  });
}

/* PDF 파일 → { rows, pages, picked } */
async function v34PdfExam(file, subs, myBan){
  const lib = await v34PdfLib();
  const buf = new Uint8Array(await file.arrayBuffer());
  let doc;
  try {
    doc = await lib.getDocument({ data: buf, isEvalSupported: false }).promise;
  } catch (e){
    throw new Error(/password/i.test(String(e && e.message || e)) ? 'pdf_locked' : 'pdf_open');
  }
  const pages = [];
  const n = Math.min(doc.numPages || 1, V34.MAX_PAGES);
  let textLen = 0;
  for (let i = 1; i <= n; i++){
    let pg;
    try { pg = await v34ReadPage(await doc.getPage(i)); } catch (e) { continue; }
    textLen += pg.items.reduce(function(a, it){ return a + it.s.trim().length; }, 0);
    pages.push(pg);
  }
  if (!pages.length) throw new Error('pdf_open');
  if (textLen < 20) throw new Error('pdf_scan');
  const cands = [];
  pages.forEach(function(pg){
    const t = v34Table(pg);
    if (t) cands.push.apply(cands, t);
    else {
      const d = v34DeptPage(pg);          /* v41-12 — '날짜 한 장' 학과 표 */
      if (d) cands.push.apply(cands, d);
      else cands.push.apply(cands, v34PlainLines(pg));
    }
  });
  return { rows: cands.length, pages: pages.length, picked: v34Match(cands, subs || [], myBan || '') };
}
