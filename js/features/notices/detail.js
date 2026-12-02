/* js/features/notices/detail.js — 공지 상세 시트(본문·이미지·첨부파일) */

/* ---------------- 공지 상세 (v13) ---------------- */

function noticeResolve(url){
  if (!url) return '';
  return /^https?:\/\//.test(url) ? url : HONEY_API + url;
}

function noticeMetaHTML(n){
  const dd = noticeDeadlineHTML(n, { title:1, url:n.url });
  return '<div class="nt-meta">'
    + '<span class="tag">' + esc(n.cat || '공지') + '</span>'
    + '<span class="m">' + esc(n.org || '') + (n.date ? ' · ' + fmtDate(n.date) : '') + '</span>'
    + (dd ? '<span class="ddwrap">' + dd + '</span>' : '')
    + '</div>';
}

function noticeSummaryHTML(sum){
  if (!sum || !sum.length) return '';
  return '<div class="nt-sum"><div class="nt-sum-h"><span>핵심 요약</span><span>중요 내용만</span></div>'
    + sum.map(function(s){
        return '<div class="nt-sum-row"><div class="k">' + esc(s.label || '요약') + '</div><div class="v">' + esc(s.text) + '</div></div>';
      }).join('')
    + '</div>';
}

function noticeImagesHTML(images){
  if (!images || !images.length) return '';
  return '<div class="nt-imgs">' + images.map(function(im, i){
      const src = noticeResolve(im.url);
      const fb = (im.url && /^https?:\/\//.test(im.url)) ? ' data-fallback="' + esc(HONEY_API + '/api/notices/image?url=' + encodeURIComponent(im.url)) + '"' : '';
      return '<button type="button" class="nt-img" data-src="' + esc(src) + '" aria-label="공지 이미지 ' + (i + 1) + ' 크게 보기">'
        + '<img src="' + esc(src) + '" alt="' + esc(im.alt || ('공지 이미지 ' + (i + 1))) + '" loading="lazy" decoding="async"' + fb + '>'
        + '</button>';
    }).join('') + '</div>';
}

function noticeFilesHTML(files){
  if (!files || !files.length) return '';
  return '<div class="nt-files"><div class="nt-files-h">첨부파일 ' + files.length + '개</div>' + files.map(function(f){
      return '<a class="nt-file" href="' + esc(f.url || '#') + '" target="_blank" rel="noopener" download>'
        + '<span class="ext">' + esc((f.type || 'file').toUpperCase()) + '</span>'
        + '<span class="nm">' + esc(f.name || f.fileName || '첨부파일') + '</span>'
        + '<span class="go">받기</span></a>';
    }).join('') + '</div>';
}

function noticeBodyHTML(d){
  const body = (d.body || '').trim();
  const hasImg = !!(d.images && d.images.length);
  if (!body){
    return hasImg ? '<div class="nt-hint">공지 내용이 이미지로 제공됩니다. 위 이미지를 누르면 크게 볼 수 있어요.</div>' : '';
  }
  const lines = body.split('\n').length;
  return '<details class="nt-raw"><summary>자세한 원문 보기<span class="n">' + lines + '줄</span></summary>'
    + '<div class="nt-body">' + esc(body) + '</div></details>';
}

function noticeSkeleton(){
  return '<div class="nt-skel"><div class="l w70"></div><div class="l"></div><div class="l w90"></div><div class="b"></div></div>';
}

function ensureImgView(){
  if ($('#imgView')) return;
  const el = document.createElement('div');
  el.id = 'imgView'; el.className = 'imgview';
  el.innerHTML = '<button type="button" class="x" aria-label="닫기">×</button><img alt="">';
  document.body.appendChild(el);
  el.addEventListener('click', closeImgView);
  document.addEventListener('keydown', function(e){ if (e.key === 'Escape') closeImgView(); });
}

function openImgView(src){
  ensureImgView();
  const v = $('#imgView');
  v.querySelector('img').src = src;
  v.classList.add('on');
}

function closeImgView(){
  const v = $('#imgView');
  if (!v) return;
  v.classList.remove('on');
  v.querySelector('img').removeAttribute('src');
}

function bindNoticeDetail(){
  const box = $('#noticeDetail');
  if (!box) return;
  $$('.nt-img', box).forEach(function(btn){
    btn.addEventListener('click', function(){ openImgView(btn.getAttribute('data-src')); });
    const img = btn.querySelector('img');
    if (!img) return;
    img.addEventListener('error', function(){
      const fb = img.getAttribute('data-fallback');
      if (fb && !img.dataset.retried){ img.dataset.retried = '1'; img.src = fb; return; }
      btn.remove();
    });
  });
}

function openNoticeSheet(n){
  const body = noticeMetaHTML(n)
    /* v41-12 — 시험 시간표 공지면 본문 위에 [내 시험 D-day에 가져오기] 카드 */
    + (v4112ExamNotice(n) ? '<div id="v4112Detail">' + v4112DetailCard(n, null) + '</div>' : '')
    + '<div id="noticeDetail">'
    + (n.summary && n.summary.length
        ? '<ul class="nt-static">' + n.summary.map(s => '<li>' + esc(s) + '</li>').join('') + '</ul>'
        : (n.live ? noticeSkeleton() : '<div class="nt-hint">저장된 공지입니다. 자세한 내용은 아래 원문에서 확인하세요.</div>'))
    + '</div>'
    + '<a class="btn block" href="' + esc(n.url || ('https://www.yc.ac.kr/www/yc-notice.do?mode=view&articleNo=' + n.no)) + '" target="_blank" rel="noopener">' + esc(n.urlLabel || '학교 공지 원문 열기') + '</a>';
  openSheet(n.title, body);
  $('#sheetBody').scrollTop = 0;
  if (v4112ExamNotice(n)) v4112BindDetail($('#sheetBody'));
  if (n.live) loadNoticeDetail(n, true);
}

async function loadNoticeDetail(n, live){
  const no = typeof n === 'object' ? n.no : n;
  const staticNotice = (typeof n === 'object') ? n : null;
  let d = null;
  try {
    const res = await fetch(HONEY_API + '/api/notices/' + encodeURIComponent(no), { cache: 'no-store' });
    const j = await res.json();
    d = j && j.notice;
  } catch (e){ d = null; }
  const box = $('#noticeDetail');
  if (!box) return;
  if (!d){
    if (!staticNotice || !staticNotice.summary){
      box.innerHTML = '<div class="nt-hint">본문을 불러오지 못했습니다. 아래 원문에서 확인하세요.</div>';
    }
    return;
  }
  /* v41-12 — 상세를 받으면 시험 시간표 카드에 첨부 형식까지 채워 넣는다 */
  if (v4112ExamNotice(d) || v4112ExamNotice(staticNotice)){
    const gate = $('#v4112Detail');
    if (gate){ gate.innerHTML = v4112DetailCard(d, d); v4112BindDetail(gate); }
  }
  const summary = d.summary && d.summary.length ? d.summary : [];
  let html = noticeSummaryHTML(summary)
    + noticeImagesHTML(d.images)
    + noticeFilesHTML(d.attachments)
    + noticeBodyHTML(d);
  if (!html){
    html = '<div class="nt-hint">본문이 없습니다. 학교 공지 원문에서 확인하세요.</div>';
  } else if (!summary.length && (d.body || '').trim().length > 40){
    html += '<div class="nt-hint">핵심 항목을 자동으로 추리지 못했습니다. ‘자세한 원문 보기’를 펼쳐 확인하세요.</div>';
  }
  box.innerHTML = html;
  bindNoticeDetail();
  noticeDetailMetaSync(d);
}

/* v28 — 상세 응답의 날짜(본문 기준)가 목록 표기(제목 기준)와 다르면 시트 머리도 같이 고친다 */
function noticeDetailMetaSync(d){
  if (!d) return;
  const wrap = $('#sheetBody .nt-meta .ddwrap');
  if (!wrap) return;
  const n = { end: d.deadline || '', dday: (typeof d.dday === 'number' ? d.dday : null),
              ddayLabel: d.ddayLabel || null, kind: d.deadlineKind || '',
              url: d.url || '' };
  const html = noticeDeadlineHTML(n, { title:1, url:n.url });
  wrap.innerHTML = html;
  if (!html) wrap.remove();
}
