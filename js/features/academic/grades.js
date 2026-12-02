/* js/features/academic/grades.js — 성적·장학금·등록금 조회와 성적 바로 보기 화면 */

/* ==================================================================== */
/* v20 — ① 학사행정 성적 · 장학금  ② 모바일 학생증(바코드)               */
/*       ③ 시험 시간표 엑셀(.xlsx) 읽기                                 */
/* ==================================================================== */

function v20Stamp(){
  return new Date().toLocaleString('ko-KR', { month:'2-digit', day:'2-digit', hour:'2-digit', minute:'2-digit' });
}

function v20Num(n){
  if (n === null || n === undefined || n === '') return '';
  const v = Number(n);
  return Number.isFinite(v) ? v.toLocaleString('ko-KR') : String(n);
}

/* ---------- ①-1 성적 ---------- */
/* v41-9 — 조회만 따로 뺐다. 학사 연동 화면(acadGrades)과 성적 바로 보기(v419Load)가 같은 규칙을 쓰도록. */
async function acadGradesFetch(c){
  const d = await ycPost('/api/yc/ncs/grades', { username:c.username, password:c.password, studId:c.username });
  if (!d || !d.ok){
    acadVerifiedClear();
    return { ok:false, err: acadErr(d) || '성적을 불러오지 못했어요.' };
  }
  acadVerifiedSet({ username: c.username, name: d.name || d.studentName });   /* v22 */
  ACAD.grades = d;
  ACAD.gradesAt = v20Stamp();
  ACAD.gradesCached = false;
  acadCachePut('grades', d);   /* v30 */
  return { ok:true, d:d };
}

function acadGrades(){
  const c = acadEnsureCreds();
  if (!c){ ACAD.msg = '학번과 비밀번호를 입력해 주세요.'; ACAD.msgOk = false; renderAcademic(); return; }
  acadRun('grades', async function(){
    ACAD.msgKind = 'grades';
    const r = await acadGradesFetch(c);
    ACAD.msg = r.ok ? '성적을 불러왔어요.' : r.err;
    ACAD.msgOk = !!r.ok;
  });
}

function acadGradesHTML(){
  const g = ACAD.grades;
  if (!g){
    return '<div class="card"><div class="row"><div><div style="font-size:13.5px;font-weight:700">성적 불러오기</div>'
      + '<div class="sub">포털 계정으로 학사행정에 들어가 학기별·과목별 성적을 가져옵니다.</div></div>'
      + '<button class="btn sm dark" type="button" id="acadGradesLoad"' + (ACAD.busy ? ' disabled' : '') + '>'
      + (ACAD.busy === 'grades' ? '불러오는 중…' : '성적 불러오기') + '</button></div></div>';
  }
  const t = g.total || {};
  let h = '<div class="card" style="padding-top:8px">'
    + '<div style="display:flex;gap:14px;flex-wrap:wrap;padding:2px 0 6px">'
    + '<div><div class="sub">총 취득학점</div><div style="font-size:20px;font-weight:800">' + (t.earned == null ? '-' : v20Num(t.earned)) + '<span style="font-size:12px;font-weight:600;color:var(--v7sub)"> / ' + (t.applied == null ? '-' : v20Num(t.applied)) + ' 신청</span></div></div>'
    + '<div><div class="sub">평점평균</div><div style="font-size:20px;font-weight:800">' + (t.gpa == null ? '-' : Number(t.gpa).toFixed(2)) + '<span style="font-size:12px;font-weight:600;color:var(--v7sub)"> / 4.5</span></div></div>'
    + '<div><div class="sub">등급</div><div style="font-size:20px;font-weight:800">' + esc(t.grade || '-') + '</div></div>'
    + (t.rankDept ? '<div><div class="sub">누계 학과 석차</div><div style="font-size:20px;font-weight:800">' + v20Num(t.rankDept) + '<span style="font-size:12px;font-weight:600;color:var(--v7sub)"> / ' + v20Num(t.rankDeptOf) + '</span></div></div>' : '')
    + '</div>';
  const cr = (t.credits || {});
  h += '<div class="v7-note" style="padding:2px 0 8px">교양 ' + v20Num(cr.general || 0) + ' · 전공 ' + v20Num(cr.major || 0)
    + (cr.pnf ? ' · P/N ' + v20Num(cr.pnf) : '') + (cr.free ? ' · 일선 ' + v20Num(cr.free) : '') + '학점</div>';
  if (g.semesters && g.semesters.length){
    h += '<div style="border-top:1px solid var(--v7line)">'
      + g.semesters.map(function(s){
          const rank = s.rankDept ? ' · 학기 석차 ' + v20Num(s.rankDept) + '/' + v20Num(s.rankDeptOf) : '';
          return '<div data-gsem="1" style="display:flex;align-items:center;gap:8px;padding:8px 0;border-bottom:1px solid var(--v7line)">'
            + '<div style="flex:1;min-width:0"><div style="font-size:13px;font-weight:700">' + esc(s.term) + '</div>'
            + '<div class="sub">' + (s.earned == null ? '-' : v20Num(s.earned)) + '학점 · 평점평균 ' + (s.gpa == null ? '-' : Number(s.gpa).toFixed(2)) + rank + '</div></div>'
            + '<span class="badge-soft">' + esc(s.grade || '-') + '</span></div>';
        }).join('')
      + '</div>';
  }
  if (g.courses && g.courses.length){
    h += '<details style="padding-top:8px"><summary style="cursor:pointer;font-size:13px;font-weight:700">과목별 성적 ' + g.courses.length + '과목</summary>'
      + g.courses.map(function(c2){
          return '<div data-gcourse="1" style="display:flex;align-items:center;gap:8px;padding:6px 0;border-bottom:1px solid var(--v7line)">'
            + '<div style="flex:1;min-width:0"><div style="font-size:12.5px;font-weight:600;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">' + esc(c2.name) + '</div>'
            + '<div class="sub">' + esc(c2.term) + ' · ' + v20Num(c2.credits) + '학점 · ' + (c2.score == null ? '-' : v20Num(c2.score)) + '점</div></div>'
            + '<span style="font-size:13px;font-weight:800">' + esc(c2.grade || '-') + '</span></div>';
        }).join('')
      + '</details>';
  }
  h += '<div style="display:flex;justify-content:flex-end;padding-top:8px">'
    + '<button class="btn line sm" type="button" id="acadGradesLoad"' + (ACAD.busy ? ' disabled' : '') + '>'
    + (ACAD.busy === 'grades' ? '불러오는 중…' : '새로고침') + '</button></div></div>';
  return h;
}

/* ---------- ①-2 장학금 ---------- */
async function acadSchFetch(c){
  const d = await ycPost('/api/yc/ncs/scholarship', { username:c.username, password:c.password, studId:c.username });
  if (!d || !d.ok) return { ok:false, err: acadErr(d) || '장학금 내역을 불러오지 못했어요.' };
  ACAD.sch = d;
  ACAD.schAt = v20Stamp();
  ACAD.schCached = false;
  acadCachePut('sch', d);   /* v30 */
  return { ok:true, d:d };
}

function acadScholarship(){
  const c = acadEnsureCreds();
  if (!c){ ACAD.msg = '학번과 비밀번호를 입력해 주세요.'; ACAD.msgOk = false; renderAcademic(); return; }
  acadRun('sch', async function(){
    ACAD.msgKind = 'sch';
    const r = await acadSchFetch(c);
    ACAD.msg = r.ok ? '장학금 수혜내역을 불러왔어요.' : r.err;
    ACAD.msgOk = !!r.ok;
  });
}

function acadSchHTML(){
  const s = ACAD.sch;
  if (!s){
    return '<div class="card"><div class="row"><div><div style="font-size:13.5px;font-weight:700">장학금 수혜내역 불러오기</div>'
      + '<div class="sub">학기별 지급 내역과 합계를 학사행정에서 가져옵니다.</div></div>'
      + '<button class="btn sm dark" type="button" id="acadSchLoad"' + (ACAD.busy ? ' disabled' : '') + '>'
      + (ACAD.busy === 'sch' ? '불러오는 중…' : '장학금 불러오기') + '</button></div></div>';
  }
  let h = '<div class="card" style="padding-top:8px">'
    + '<div style="display:flex;align-items:baseline;gap:8px;padding:2px 0 8px">'
    + '<div style="font-size:20px;font-weight:800">' + v20Num(s.totalAmount || 0) + '원</div>'
    + '<div class="sub">' + (s.count || 0) + '건 합계</div></div>';
  (s.semesters || []).forEach(function(g){
    h += '<div data-schsem="1" style="padding:8px 0;border-top:1px solid var(--v7line)">'
      + '<div style="display:flex;align-items:baseline;gap:8px"><div style="flex:1;font-size:13px;font-weight:700">' + esc(g.term) + '</div>'
      + '<div style="font-size:13px;font-weight:800">' + v20Num(g.total) + '원</div></div>'
      + (g.items || []).map(function(it){
          return '<div data-schitem="1" style="display:flex;gap:8px;padding:4px 0 0;font-size:12.5px">'
            + '<div style="flex:1;min-width:0"><span style="font-weight:600">' + esc(ttSpaced(it.name)) + '</span>'
            + (it.division ? ' <span class="sub">' + esc(it.division) + '</span>' : '')
            + (it.afterPay ? ' <span class="badge-soft">후지급</span>' : '') + '</div>'
            + '<div style="font-weight:700">' + v20Num(it.amount) + '원</div></div>';
        }).join('')
      + '</div>';
  });
  h += '<div style="display:flex;justify-content:flex-end;padding-top:8px">'
    + '<button class="btn line sm" type="button" id="acadSchLoad"' + (ACAD.busy ? ' disabled' : '') + '>'
    + (ACAD.busy === 'sch' ? '불러오는 중…' : '새로고침') + '</button></div></div>';
  return h;
}

/* ---------- ①-3 등록금 납부 내역 (v41-16) ---------- */
/* 사용자 #33012 "장학금 밑에 등록금 납부 내역도 추가".
   학사행정 0원 등록처리(SDR1601E)가 학기별로 주는 값을 그대로 보여 준다:
   수업료(tutnAmt) · 감면·장학(regEflnAmt) · 실납부(regTotAmt) · 납부상태·납부일자.
   등록금 감면액은 장학수혜내역(장학금)과 집계 기준이 달라 합쳐서 계산하지 않는다. */
async function acadTuitionFetch(c){
  const d = await ycPost('/api/yc/ncs/tuition', { username:c.username, password:c.password, studId:c.username });
  if (!d || !d.ok){
    /* v41-17 — 왜 안 나오는지 섹션 안에서 바로 보이게 이유를 남긴다(541·세션·권한). */
    ACAD.tuiErr = acadErr(d) || '등록금 내역을 불러오지 못했어요.';
    return { ok:false, err: ACAD.tuiErr };
  }
  ACAD.tui = d;
  ACAD.tuiErr = '';
  ACAD.tuiAt = v20Stamp();
  ACAD.tuiCached = false;
  acadCachePut('tuition', d);   /* v30 — 기기 캐시에 함께 둔다 */
  return { ok:true, d:d };
}

/* ==================================================================== */
/* v41-9 — 성적 · 장학금 바로 보기 (더보기 · 홈 한 줄 → 이 화면)            */
/*   · 사용자 v41 요청 2순위 9번: 성적이더라도 더보기 › 학사 연동 화면 깊숙이 */
/*     들어가 버튼을 다시 눌러야 했고, 이미 연동돼 있어도 단계가 많았다.        */
/*   · 연동돼 있고 기기에 저장된 조회 결과(v30 캐시)가 있으면 누르는 즉시 보여 */
/*     주고, 결과가 없을 때만 한 번 자동으로 불러온다. [새로고침]은 성적·장학금 */
/*     을 함께 받는다. 학사행정이 준 값은 계산하지 않고 그대로 보여 준다.       */
/*   · 저장 키·학번 처리 방식은 그대로(yc.acad.v1 · yc.acad.cache.v1).            */
/* ==================================================================== */
const V419 = { autoUser: '' };

function v419GpaTxt(v){ return (v === null || v === undefined || v === '') ? '-' : Number(v).toFixed(2); }

/* 학기 순서는 학사행정 semesters 순서, 그 목록에 없는 학기의 과목은 뒤에 붙인다. */
function v419TermList(g){
  const out = [];
  const byTerm = {};
  (g.semesters || []).forEach(function(s){
    const k = String(s.term || '');
    const row = { term: k, s: s, list: [] };
    byTerm[k] = row; out.push(row);
  });
  (g.courses || []).forEach(function(c2){
    const k = String(c2.term || '');
    if (!byTerm[k]){ byTerm[k] = { term: k, s: null, list: [] }; out.push(byTerm[k]); }
    byTerm[k].list.push(c2);
  });
  return out;
}

/* 석차는 'N/M' — 분모(인원)가 비어 있으면 숫자만 쓴다. */
function v419RankTxt(a, b){
  const n = v20Num(a);
  if (!n) return '';
  const m = v20Num(b);
  return m ? n + '/' + m : n;
}

/* v41-16 — 상단 학과 석차 칸을 위한 값.
   전체(최종) 석차가 있으면 그것을, 없으면 가장 최근 학기 석차를 '최근 학기 석차'로 쓴다.
   둘 다 없을 때만 null — 그때는 칸을 빼고 안내 줄에 '석차 정보 없음'을 남긴다.
   v41-17 — 사용자 #33285 "1학년 전체로 하게되면 과가 섞여서 의미없게 되는데":
   학사행정의 학년 석차(479명)·전체 석차(969명)는 학과가 섞인 값이라 화면에서 뺀다. 학과 석차만 보여 준다. */
function v419RankOf(g, terms){
  const t = (g && g.total) || {};
  /* v46 — 학사행정 '최종' 줄의 누계 석차와 학기별 석차를 이름으로 가른다.
     예전에는 둘 다 '학과 석차'라 40등(누계)과 27등(그 학기)이 같은 값처럼 보였다.
     위는 누계, 아래는 그 학기다. */
  if (t.rankDept) return { kind: 'total', label: '누계 학과 석차', v: v419RankTxt(t.rankDept, t.rankDeptOf), term: '' };
  const recent = (terms && terms.length) ? (terms[0].s || null) : null;
  if (recent && recent.rankDept) return { kind: 'term', label: '최근 학기 석차', v: v419RankTxt(recent.rankDept, recent.rankDeptOf),
                                          term: String(recent.term || '') };
  return null;
}

/* v46 — 위 '누계 학과 석차'와 아래 '학기 석차'가 왜 다른지, 모수(석차를 매기는 인원)가 왜 흔들리는지.
   375px 카드에서 3줄로 끝나도록 <br> 없이 두 문장을 이어 쓴다(keep-all 이라 단어 중간에서 끊기지 않는다). */
function v419RankGuide(rank, termRanks){
  if (!rank) return '';
  /* '신청·이수' 의 가운뎃점에서 줄이 끊기지 않도록 학점 이야기를 문장 뒤쪽에 둔다(375px 에서 6줄). */
  const why = '같은 성적이라도 학교 전산이 매기는 석차 인원은 신청·이수 학점(특별학점 등)과 복학 시점에 따라 '
    + '달라질 수 있어요.';
  if (rank.kind === 'total'){
    const head = termRanks
      ? '위 누계 학과 석차는 전체 누적, 아래는 학기별 석차예요.'
      : '위 누계 학과 석차는 전체 누적 순위예요.';
    return head + ' ' + why;
  }
  return '위는 가장 최근 학기 석차, 아래는 학기별 석차예요. ' + why;
}

function v419GradesCard(g){
  const t = g.total || {};
  const cr = (t.credits || {});
  const terms = v419TermList(g);
  const rank = v419RankOf(g, terms);
  let h = '<div class="v7-card" style="padding:13px 15px">'
    + '<div class="v419-sum' + (rank ? ' four' : '') + '">'
    + '<div class="it"><div class="k">평점평균</div><div class="v">' + v419GpaTxt(t.gpa) + '<span>/4.5</span></div></div>'
    + '<div class="it"><div class="k">취득학점</div><div class="v">' + (t.earned == null ? '-' : v20Num(t.earned)) + '<span>학점</span></div></div>'
    + '<div class="it"><div class="k">등급</div><div class="v">' + esc(t.grade || '-') + '</div></div>'
    + (rank ? '<div class="it"><div class="k">' + rank.label + '</div><div class="v">'
        + rank.v.replace('/', '<span>/</span>') + '</div></div>' : '')
    + '</div>'
    + '<div class="v7-note" style="padding:7px 0 0">교양 ' + v20Num(cr.general || 0) + ' · 전공 ' + v20Num(cr.major || 0)
    + (cr.pnf ? ' · P/N ' + v20Num(cr.pnf) : '') + (cr.free ? ' · 일선 ' + v20Num(cr.free) : '') + '학점'
    + (t.applied != null ? ' · 신청 ' + v20Num(t.applied) + '학점' : '')
    + (rank && rank.term ? ' · ' + esc(rank.term) + ' 기준' : '')
    + (!rank ? ' · 석차 정보 없음' : '')
    + '<br>학사행정 개인성적조회 기준 · 평점 4.5 만점'
    + (rank ? ' · 석차는 내 학과(전공) 안에서의 순위' : '')
    + (rank ? '<br>' + v419RankGuide(rank, terms.filter(function(tt){ return tt.s && tt.s.rankDept; }).length) : '')
    + '</div>'
    + '</div>';

  h += '<div class="v7-h" style="padding:14px 2px 0"><h2>학기별 성적표 <span>' + terms.length + '학기</span></h2></div>';
  if (!terms.length){
    return h + '<div class="v7-card"><div class="v7-empty">학기별 성적 내역이 아직 없어요.</div></div>';
  }
  h += '<div class="v7-card" style="padding:4px 15px 12px">';
  terms.forEach(function(tt){
    const s = tt.s || {};
    const sub = [];
    if (tt.s){
      if (s.earned != null) sub.push(v20Num(s.earned) + '학점');
      if (s.gpa != null) sub.push('평점 ' + v419GpaTxt(s.gpa));
      /* v46 — 위 카드의 '누계 학과 석차'와 헷갈리지 않게 이 줄은 그 학기 석차라고 이름 붙인다. */
      if (s.rankDept) sub.push('학기 석차 ' + v419RankTxt(s.rankDept, s.rankDeptOf));
    } else if (tt.list.length){
      sub.push(tt.list.length + '과목');
    }
    h += '<div class="v419-term">'
      + '<div class="v419-term-h"><b>' + esc(tt.term || '학기 미지정') + '</b>'
      + (tt.s && s.grade ? '<span>등급 ' + esc(s.grade) + '</span>' : '') + '</div>'
      + (sub.length ? '<div class="v7-note" style="padding:2px 0 6px">' + sub.join(' · ') + '</div>' : '');
    if (!tt.list.length){
      h += '<div class="v7-note" style="padding:0 0 4px">과목별 내역이 없어요.</div>';
    } else {
      h += '<div class="v419-tbl">'
        + '<div class="th">과목</div><div class="th r">학점</div><div class="th r">등급</div>';
      tt.list.forEach(function(c2, i){
        const last = (i === tt.list.length - 1) ? ' last' : '';
        h += '<div class="nm' + (c2.pnf ? ' pnf' : '') + last + '">' + esc(ttSpaced(c2.name || '')) + '</div>'
          + '<div class="cr' + last + '">' + (c2.credits == null ? '-' : v20Num(c2.credits)) + '</div>'
          + '<div class="gr' + last + '">' + esc(c2.grade || '-') + '</div>';
      });
      h += '</div>';
    }
    h += '</div>';
  });
  h += '</div>';
  return h;
}

function v419TuiCard(t){
  const list = Array.isArray(t.terms) ? t.terms : [];
  const tot = t.total || {};
  const won = function(n){ return v20Num(n || 0) + '원'; };
  const minus = function(n){ return n ? '-' + won(n) : won(0); };
  const row = function(k, v){
    return '<div class="v419-schrow"><div class="nm">' + k + '</div><div class="am">' + v + '</div></div>';
  };
  let h = '<div class="v7-card" style="padding:13px 15px">';
  if (!list.length){
    /* v41-18 — 왜 비었는지 응답의 debug(개인정보 없는 단계 정보)로 알린다. */
    const dbg = t.debug || {};
    const why = dbg.source === 'sdr' ? '학사행정 0원등록처리에 이 학기 등록 행이 없습니다.'
      : (dbg.regErr ? '등록사항 조회가 막혔습니다(' + dbg.regErr + ').'
        : (dbg.sdrErr ? '등록금 조회가 막혔습니다(' + dbg.sdrErr + ').' : '학사행정이 이 학기의 등록금 행을 주지 않았습니다.'));
    return h + '<div class="v7-empty">등록금 납부 내역이 아직 없어요.</div>'
      + '<div class="v7-note" style="padding-top:6px">' + esc(why) + ' 학사행정에서 직접 확인하거나 잠시 뒤 [새로고침]을 눌러 주세요.</div></div>';
  }
  /* 장학금 카드와 같은 머리 — 실납부 합계를 큰 숫자로, 그 아래 학기별 내역 */
  h += '<div style="display:flex;align-items:baseline;gap:8px;flex-wrap:wrap">'
    + '<div style="font-size:20px;font-weight:800;color:var(--v7ink);font-variant-numeric:tabular-nums">' + won(tot.paid) + '</div>'
    + '<div class="v7-note" style="padding:0">실납부 합계 · ' + list.length + '학기</div></div>';
  h += row('등록금 합계', won(tot.tuition))
    + (Number(tot.admission) ? row('입학금 합계', won(tot.admission)) : '')
    + row('감면·장학 합계', (tot.reductionKnown === 0 ? '확인 필요' : minus(tot.reduction)));
  list.forEach(function(x){
    const bits = [];
    if (x.paidAt) bits.push(x.paidAt);
    if (x.bank) bits.push(x.bank);
    if (x.method) bits.push(x.method);
    if (x.complete) bits.push(x.complete);
    if (x.regStatus) bits.push(x.regStatus);
    h += '<div class="v419-term">'
      + '<div class="v419-term-h"><b>' + esc(x.term || '') + '</b><span>'
      + esc(x.status || (x.paidYn === false ? '미납' : '')) + '</span></div>'
      + row('등록금', won(x.tuition))
      + (Number(x.admission) ? row('입학금', won(x.admission)) : '')
      + (Number(x.extra) ? row('기타(기성회비·실습비)', won(x.extra)) : '')
      + row('감면·장학', (x.reduction == null ? '확인 필요' : minus(x.reduction)))
      + '<div class="v419-schrow"><div class="nm"><b>실납부</b></div><div class="am">' + won(x.paid) + '</div></div>'
      + (bits.length ? '<div class="v7-note" style="padding:3px 0 0">' + esc(bits.join(' · ')) + '</div>' : '')
      + '</div>';
  });
  h += '<div class="v7-note" style="padding-top:9px">학사행정 등록사항(0원 등록처리 화면) 기준 · 납부일자·납부은행·등록상태까지 그대로 보여 드립니다. '
    + '등록금 감면액은 장학금 수혜내역과 집계 기준이 달라 금액이 다를 수 있어요.</div></div>';
  return h;
}

function v419SchCard(s){
  let h = '<div class="v7-card" style="padding:13px 15px">'
    + '<div style="display:flex;align-items:baseline;gap:8px;flex-wrap:wrap">'
    + '<div style="font-size:20px;font-weight:800;color:var(--v7ink);font-variant-numeric:tabular-nums">' + v20Num(s.totalAmount || 0) + '원</div>'
    + '<div class="v7-note" style="padding:0">' + (s.count || 0) + '건 합계</div></div>';
  (s.semesters || []).forEach(function(g2){
    h += '<div class="v419-term">'
      + '<div class="v419-term-h"><b>' + esc(g2.term || '') + '</b><span>' + v20Num(g2.total) + '원</span></div>'
      + (g2.items || []).map(function(it){
          return '<div class="v419-schrow"><div class="nm">' + esc(ttSpaced(it.name || ''))
            + (it.division ? ' <i>' + esc(it.division) + '</i>' : '')
            + (it.afterPay ? ' <span class="badge-soft">후지급</span>' : '') + '</div>'
            + '<div class="am">' + v20Num(it.amount) + '원</div></div>';
        }).join('')
      + '</div>';
  });
  h += '<div class="v7-note" style="padding-top:9px">학사행정 장학수혜내역(학비감면·후지급 포함)입니다. 한국장학재단 앱의 근로장학금 지급액과는 표시 기준이 달라요.</div></div>';
  return h;
}

/* 성적·장학금을 한 번에 — 새로고침은 둘 다, 자동 조회는 아직 없는 것만 받는다. */
function v419Load(force){
  const c = acadEnsureCreds();
  if (!c){
    ACAD.msg = '학번과 비밀번호를 입력해 주세요.'; ACAD.msgOk = false; ACAD.msgKind = 'grades';
    if (state.view === 'grades') renderGrades();
    return;
  }
  acadRun('grades', async function(){
    ACAD.msgKind = 'grades';
    const jobs = [];
    if (force || !ACAD.grades) jobs.push('grades');
    if (force || !ACAD.sch) jobs.push('sch');
    if (force || !ACAD.tui) jobs.push('tui');
    if (!jobs.length) jobs.push('grades');
    let err = '';
    for (let i = 0; i < jobs.length; i++){
      const r = (jobs[i] === 'grades') ? await acadGradesFetch(c)
        : (jobs[i] === 'sch' ? await acadSchFetch(c) : await acadTuitionFetch(c));
      /* v41-17 — 등록금 실패는 등록금 섹션 안(ACAD.tuiErr)에만 남긴다.
         성적 제목 아래에 등록금 오류가 섞여 '성적 오류'처럼 보이던 것을 바로잡는다. */
      if (!r.ok && !err && jobs[i] !== 'tui') err = r.err;
    }
    const done = [];
    if (jobs.indexOf('grades') >= 0) done.push('성적');
    if (jobs.indexOf('sch') >= 0) done.push('장학금');
    if (jobs.indexOf('tui') >= 0) done.push('등록금');
    if (!done.length) done.push('성적');
    ACAD.msg = err || ((done.length > 1 ? done.join('·') : done[0]) + '을 불러왔어요.');
    ACAD.msgOk = !err;
  });
}

function renderGrades(){
  const el = $('#view-grades');
  if (!el) return;
  const c = ACAD.creds;
  const g = ACAD.grades;
  const s = ACAD.sch;
  const busy = ACAD.busy === 'grades';

  let html = '<div class="v7" style="padding-top:14px"><div class="v7-note" style="padding:0">'
    + '학사행정의 학기별·과목별 성적, 장학수혜내역과 등록금 납부 내역을 그대로 보여 드립니다. '
    + '조회 결과는 이 기기에만 남고, 학번이 바뀌면 지워집니다.</div></div>';

  if (!c){
    html += '<div class="v7-sec"><div class="v7-card" style="padding:14px 15px">'
      + '<div style="font-size:14px;font-weight:800;color:var(--v7ink)">성적을 보려면 학번을 연결해 주세요</div>'
      + '<div class="v7-note" style="padding-top:4px">학사 연동에서 학번·비밀번호를 한 번 넣으면 학기별 성적표·평점평균과 장학금 수혜내역을 여기서 바로 봅니다.</div>'
      + '<div class="btnrow" style="padding-top:10px"><button class="pill dark" type="button" id="v419GoAcad">학사 연동</button></div>'
      + '<div class="v7-note" style="padding-top:9px">' + ACAD_PRIVACY + '</div></div></div>';
    el.innerHTML = html;
    const ga = el.querySelector('#v419GoAcad');
    if (ga) ga.addEventListener('click', function(){ go('academic'); });
    return;
  }

  /* 성적 */
  const stamp = ACAD.gradesAt ? esc(ACAD.gradesAt) + ' 기준' + (ACAD.gradesCached ? ' · 기기 저장' : '') : '학사행정';
  html += '<div class="v7-sec"><div class="v7-h"><h2>성적 <span>' + stamp + '</span></h2>'
    + '<button class="pill" type="button" id="v419Refresh"' + (ACAD.busy ? ' disabled' : '') + '>' + (busy ? '불러오는 중…' : '새로고침') + '</button></div>';
  if (ACAD.msg && ACAD.msgKind === 'grades'){
    html += '<div class="v7-note" style="padding:0 2px 8px;font-weight:700;color:' + (ACAD.msgOk ? 'var(--green-text)' : 'var(--red-text)') + '">' + esc(ACAD.msg) + '</div>';
  }
  if (g){
    html += v419GradesCard(g);
  } else if (busy){
    html += '<div class="v7-card"><div class="v7-empty">성적을 불러오는 중이에요…</div></div>';
  } else {
    html += '<div class="v7-card" style="padding:14px 15px">'
      + '<div style="font-size:13.5px;font-weight:800;color:var(--v7ink)">성적을 아직 불러오지 않았어요</div>'
      + '<div class="v7-note" style="padding-top:3px">학번 ' + esc(c.username) + '으로 학사행정 개인성적조회를 한 번 불러옵니다.</div>'
      + '<div class="btnrow" style="padding-top:10px"><button class="pill dark" type="button" id="v419LoadGrades">성적 불러오기</button></div></div>';
  }
  html += '</div>';

  /* 장학금 */
  html += '<div class="v30-sep"></div>';
  html += '<div class="v7-sec"><div class="v7-h"><h2>장학금 <span>'
    + (ACAD.schAt ? esc(ACAD.schAt) + ' 기준' + (ACAD.schCached ? ' · 기기 저장' : '') : '학사행정') + '</span></h2></div>';
  if (s){
    html += v419SchCard(s);
  } else if (busy){
    html += '<div class="v7-card"><div class="v7-empty">장학금 내역을 불러오는 중이에요…</div></div>';
  } else {
    html += '<div class="v7-card" style="padding:14px 15px">'
      + '<div style="font-size:13.5px;font-weight:800;color:var(--v7ink)">장학금 내역을 아직 불러오지 않았어요</div>'
      + '<div class="btnrow" style="padding-top:10px"><button class="pill" type="button" id="v419LoadSch">장학금 불러오기</button></div></div>';
  }
  html += '<div class="v7-note" style="padding:12px 16px 6px">성적 정정·이의신청, 장학금 문의는 학사행정 원문과 학교 공지에서 확인해 주세요. '
    + '<a href="https://portal.yc.ac.kr/ezPortal/MainPage/Index" target="_blank" rel="noopener" style="color:inherit;font-weight:800;text-decoration:underline">포털 열기</a>'
    + ' · <button class="v419-jump" type="button" id="v419GoAcad2">학번·비밀번호 바꾸기</button></div></div>';

  /* 등록금 — 장학금 아래(v41-16, 사용자 #33012). 장학금과 똑같이 자동으로 불러오고 같은 모양으로 보여 준다. */
  html += '<div class="v30-sep"></div>';
  html += '<div class="v7-sec"><div class="v7-h"><h2>등록금 <span>'
    + (ACAD.tuiAt ? esc(ACAD.tuiAt) + ' 기준' + (ACAD.tuiCached ? ' · 기기 저장' : '') : '학사행정') + '</span></h2></div>';
  if (ACAD.tui){
    html += v419TuiCard(ACAD.tui);
  } else if (busy){
    html += '<div class="v7-card"><div class="v7-empty">등록금 내역을 불러오는 중이에요…</div></div>';
  } else {
    html += '<div class="v7-card" style="padding:14px 15px">'
      + '<div style="font-size:13.5px;font-weight:800;color:var(--v7ink)">등록금 내역을 아직 불러오지 않았어요</div>'
      + (ACAD.tuiErr ? '<div class="v7-note" style="padding-top:4px;font-weight:700;color:var(--red-text)">' + esc(ACAD.tuiErr) + '</div>'
                     : '<div class="v7-note" style="padding-top:3px">학번 ' + esc(c.username) + '으로 학사행정 0원 등록처리를 한 번 불러옵니다.</div>')
      + '<div class="btnrow" style="padding-top:10px"><button class="pill" type="button" id="v419LoadTui">등록금 불러오기</button></div></div>';
  }
  html += '</div>';

  el.innerHTML = html;
  const rf = el.querySelector('#v419Refresh');
  if (rf) rf.addEventListener('click', function(){ v419Load(true); });
  const lg = el.querySelector('#v419LoadGrades');
  if (lg) lg.addEventListener('click', function(){ v419Load(false); });
  const ls = el.querySelector('#v419LoadSch');
  if (ls) ls.addEventListener('click', function(){ v419Load(false); });
  const lt = el.querySelector('#v419LoadTui');
  if (lt) lt.addEventListener('click', function(){ v419Load(false); });
  const ga2 = el.querySelector('#v419GoAcad2');
  if (ga2) ga2.addEventListener('click', function(){ go('academic'); });

  /* 캐시가 없을 때만 한 번 자동 조회 — 캐시가 있으면 기다리지 않고 바로 보여 준다. */
  if ((!ACAD.grades || !ACAD.sch || !ACAD.tui) && V419.autoUser !== c.username && !ACAD.busy){
    V419.autoUser = c.username;
    setTimeout(function(){ if (state.view === 'grades' && !ACAD.busy) v419Load(false); }, 40);
  }
}

/* 홈 한 줄 — 연동돼 있을 때만. 평점·취득학점이 있으면 숫자까지 바로 보인다. */
function v419HomeCard(){
  if (!ACAD.creds) return '';
  const t = (ACAD.grades && ACAD.grades.total) || null;
  const mini = (t && (t.gpa != null || t.earned != null))
    ? (t.gpa != null ? '<span class="mini"><b>' + v419GpaTxt(t.gpa) + '</b><span>평점</span></span>' : '')
      + (t.earned != null ? '<span class="mini"><b>' + v20Num(t.earned) + '</b><span>취득학점</span></span>' : '')
    : '';
  return '<div class="v7-sec" style="padding-top:10px"><div class="v7-card" style="padding:0">'
    + '<button type="button" class="v419-home" data-go="grades" aria-label="성적 · 장학금 · 등록금 바로 보기">'
    + '<div style="flex:1;min-width:0"><div class="t">성적 · 장학금</div><div class="s">'
    + (t ? '성적표 · 장학금 · 등록금 납부' : '학번이 연결돼 있어요 · 누르면 바로 불러와요')
    + '</div></div>' + mini + '<span class="ar">›</span></button></div></div>';
}
