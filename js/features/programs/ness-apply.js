/* js/features/programs/ness-apply.js — 뉴칼라 비교과 목록 조회와 신청 확인 */

/* v11 — 탭(모집중 | 전체 | 내 신청)이 필요로 하는 목록을 메모리에서 고른다.
   이미 받아 둔 목록이면 서버(뉴칼라 SSO 로그인·크롤링)를 다시 부르지 않고 그대로 쓴다. 없으면 null. */
function nessList(view){
  const n = ACAD.ness || null;
  if (view === 'my'){
    if (Array.isArray(ACAD.myApps)) return ACAD.myApps;
    if (n && n.tab === 'my' && Array.isArray(n.programs)) return n.programs;
    return null;
  }
  if (Array.isArray(ACAD.nessAll)) return ACAD.nessAll;
  if (n && n.tab !== 'my' && Array.isArray(n.programs)) return n.programs;
  return null;
}

/* 내 신청 내역과 목록 카드 매칭 — pgdx 은 탭마다 달라질 수 있어 제목으로도 맞춘다 */
function nessNormTitle(s){
  return String(s || '').replace(/[\s\u00a0\u3000]+/g, '').replace(/[()\[\]{}]/g, '').toLowerCase();
}

function nessApplied(p){
  const list = ACAD.myApps || [];
  if (!list.length || !p) return null;
  if (p.pgdx){
    const byId = list.find(function(m){ return m.pgdx && String(m.pgdx) === String(p.pgdx); });
    if (byId) return byId;
  }
  const key = nessNormTitle(p.title);
  if (!key) return null;
  const exact = list.find(function(m){ return nessNormTitle(m.title) === key; });
  if (exact) return exact;
  const strip = function(t){ return nessNormTitle(t).replace(/(\d+)(기|차|분반|회)$/, ''); };
  const k2 = strip(p.title);
  if (!k2) return null;
  return list.find(function(m){ return strip(m.title) === k2; }) || null;
}

/* 2026-11-27: 시트를 열면 제출 없이 '신청 가능 여부'만 먼저 확인한다.
   Worker v1.4.1 이 open/applied/ended/not_open/button_missing/session_lost 를 구분해 준다. */
function nessPreviewProbe(p){
  const msg = $('#nessMsg');
  const btn = $('#nessGo');
  if (!msg) return;
  const c = ACAD.creds;
  if (!c || !c.username){
    msg.style.color = 'var(--accent-text)';
    msg.textContent = '학사 연동에서 학번·비밀번호를 먼저 입력해 주세요.';
    return;
  }
  const phone = (($('#nessPhone') || {}).value || '').trim();
  const myId = (ACAD.probeN = (ACAD.probeN || 0) + 1);
  msg.style.color = 'var(--muted)';
  msg.textContent = '신청 가능 여부를 확인하는 중…';
  if (btn) btn.disabled = true;
  ycPost('/api/yc/ness/preview', {
    username:c.username, password:c.password,
    pgdx:String(p.pgdx), subnum:String(p.subnum || 1), phone:phone, title:p.title || ''
  }).then(function(pre){
    if (myId !== ACAD.probeN) return;          // 그새 신청을 눌렀으면 무시
    ACAD.lastPreview = pre;
    if (pre.applied){
      msg.style.color = 'var(--greenink)';
      msg.textContent = pre.message || '이미 신청한 프로그램입니다.';
      if (btn){ btn.textContent = '신청완료'; btn.disabled = true; }
      return;
    }
    if (pre.applyState === 'open'){
      msg.style.color = 'var(--greenink)';
      msg.textContent = '지금 신청할 수 있습니다'
        + (pre.period && pre.period.text ? ' (' + pre.period.text + ')' : '')
        + '. 휴대폰 번호를 확인하고 신청 확정을 눌러 주세요.';
      if (btn) btn.disabled = false;
      return;
    }
    msg.style.color = 'var(--accent-text)';
    msg.textContent = pre.message || acadErr(pre);
    if (btn) btn.disabled = true;               // 열리지 않으면 확정 버튼을 막는다
  }).catch(function(e){
    if (myId !== ACAD.probeN) return;
    msg.style.color = 'var(--accent-text)';
    msg.textContent = '신청 가능 여부를 확인하지 못했습니다: ' + String(e && e.message || e);
    if (btn) btn.disabled = false;
  });
}

/* 뉴칼라 신청 — 확인 창을 거쳐 confirm:true 로 한 번만 보낸다 */
function openNessApply(p){
  const done = nessApplied(p);
  if (done){
    const body0 = '<div style="font-size:15px;font-weight:800;color:var(--head);line-height:1.42">' + esc(p.title) + '</div>'
      + '<div class="note" style="padding:8px 0 0">이미 신청한 프로그램입니다. 중복 신청되지 않았습니다.</div>'
      + '<dl class="dl" style="margin:10px 0 12px">'
      + '<dt>신청 상태</dt><dd>' + esc(done.status || '신청완료') + (done.cancelable ? ' · 취소 가능' : (done.certified ? ' · 이수 완료' : '')) + '</dd>'
      + '<dt>신청기간</dt><dd>' + fmtDate(done.applyFrom || p.applyFrom) + ' ~ ' + fmtDate(done.applyTo || p.applyTo) + '</dd>'
      + '</dl>'
      + '<div class="btnrow"><a class="pill dark" href="' + esc(done.detailUrl || p.detailUrl || 'https://ness.yc.ac.kr/') + '" target="_blank" rel="noopener">뉴칼라에서 신청서·취소</a></div>'
      + '<div class="note" style="padding:10px 0 0">신청 취소나 신청서 출력은 뉴칼라 화면에서만 됩니다.</div>';
    openSheet('이미 신청한 프로그램', body0);
    return;
  }
  const apply = (p.applyFrom || p.applyTo)
    ? esc(p.applyFrom || '-') + ' ~ ' + esc(p.applyTo || '-') : '공고 참고';
  const body = '<div style="font-size:15px;font-weight:800;color:var(--head);line-height:1.42">' + esc(p.title) + '</div>'
    + '<dl class="dl" style="margin:10px 0 12px">'
    + '<dt>신청기간</dt><dd>' + apply + '</dd>'
    + '<dt>마일리지</dt><dd>' + (p.mileage ? p.mileage + '점' : '없음') + '</dd>'
    + '</dl>'
    + '<div class="form">'
    + '<div><label>휴대폰 번호 (신청 폼 필수)</label><input id="nessPhone" type="tel" inputmode="tel" autocomplete="tel" placeholder="010-0000-0000" value="' + esc(ACAD.phone) + '"></div>'
    + '<div class="fmsg" id="nessMsg"></div>'
    + '<button class="btn block" type="button" id="nessGo">신청 확정</button>'
    + '<button class="btn line block" type="button" id="nessCancel">취소</button>'
    + '</div>'
    + '<div class="note" style="padding:10px 0 0">신청은 되돌릴 수 없습니다. 프로그램명·신청기간·휴대폰 번호를 확인한 뒤 눌러 주세요. '
    + '첨부파일이 필요한 프로그램은 앱에서 낼 수 없어 뉴칼라로 이동합니다.</div>';
  openSheet('비교과 신청 확인', body);
  $('#nessCancel').addEventListener('click', closeSheet);
  nessPreviewProbe(p);   // 제출 전에 신청 가능 여부만 먼저 확인(신청은 아래 버튼으로)
  $('#nessGo').addEventListener('click', async function(){
    const phone = ($('#nessPhone').value || '').trim();
    const msg = $('#nessMsg');
    if (phone.replace(/[^0-9]/g, '').length < 10){ msg.textContent = '휴대폰 번호를 정확히 입력해 주세요.'; return; }
    ACAD.phone = phone; acadSave();
    const btn = $('#nessGo');
    btn.disabled = true; btn.textContent = '전송 중…';
    msg.style.color = 'var(--muted)'; msg.textContent = '신청 폼을 확인하는 중…';
    const c = ACAD.creds;
    if (!c){ msg.style.color = 'var(--accent-text)'; msg.textContent = '계정이 없습니다. 학사 연동에서 학번·비밀번호를 먼저 입력해 주세요.'; btn.disabled = false; btn.textContent = '신청 확정'; return; }
    try {
      ACAD.probeN = (ACAD.probeN || 0) + 1;   // 진행 중인 확인 응답이 뒤늦게 덮어쓰지 않게
      const pre = await ycPost('/api/yc/ness/preview', { username:c.username, password:c.password, pgdx:String(p.pgdx), subnum:String(p.subnum || 1), phone:phone, title:p.title || '' });
      if (pre.applied){
        msg.style.color = 'var(--greenink)';
        msg.textContent = pre.message || '이미 신청한 프로그램입니다.';
        btn.textContent = '신청완료';
        if (pre.title) ACAD.msg = '이미 신청한 프로그램: ' + pre.title;
        return;
      }
      if (!pre.ok || !pre.formUrl){
        msg.style.color = 'var(--accent-text)';
        msg.textContent = pre.message || acadErr(pre);      // 하드코딩 문구 대신 Worker 안내문
        btn.disabled = false; btn.textContent = '신청 확정'; return;
      }
      msg.textContent = '신청을 보내는 중…';
      const r = await ycPost('/api/yc/ness/apply', { username:c.username, password:c.password, pgdx:String(p.pgdx), subnum:String(p.subnum || 1), phone:phone, title:p.title || '', confirm:true });
      if (r.ok){
        msg.style.color = 'var(--greenink)';
        msg.textContent = '신청이 접수되었습니다.' + (r.alert ? ' (' + r.alert + ')' : '');
        btn.textContent = '신청 완료';
      } else {
        msg.style.color = 'var(--accent-text)';
        msg.textContent = acadErr(r) + (r.alert ? ' · ' + r.alert : '');
        btn.disabled = false; btn.textContent = '신청 확정';
      }
    } catch (e){
      msg.style.color = 'var(--accent-text)';
      msg.textContent = '연결하지 못했습니다: ' + String(e && e.message || e);
      btn.disabled = false; btn.textContent = '신청 확정';
    }
  });
}
