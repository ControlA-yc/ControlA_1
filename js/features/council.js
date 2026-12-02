/* js/features/council.js — 학생회 안내 */

/* ---------- v23 ⑥ 학생회 참고 ---------- */
function openCouncilSheet(){
  const c = COUNCIL;
  let h = '<div class="v7-note" style="padding:0 0 10px">확정 전 참고용입니다. 학교·총학생회 공개 페이지에서 확인한 내용만 담았습니다(확인 ' + esc(c.checkedAt) + ').</div>'
    + '<div class="v7-card" style="padding:12px 14px">'
    + '<div style="font-size:13.5px;font-weight:800">총학생회</div>'
    + '<div class="v7-note" style="padding-top:4px">' + esc(c.names) + '</div>'
    + '<div class="row" style="padding-top:8px;flex-wrap:wrap;gap:6px">'
    + '<a class="pill" href="' + esc(c.site) + '" target="_blank" rel="noopener">총학생회 사이트 ↗</a>'
    + '<a class="pill" href="' + esc(c.school) + '" target="_blank" rel="noopener">학교 학생자치기구 ↗</a>'
    + '<a class="pill" href="tel:0557512000">055-751-2000</a></div></div>'
    + '<div class="sect-h" style="padding:14px 0 6px"><h2>조직</h2></div>'
    + '<div class="card" style="padding:2px 14px"><dl class="dl" style="padding:6px 0">'
    + '<dt>총학생회</dt><dd>' + v36List(c.org.total, 'tight') + '</dd>'
    + '<dt>학회협의회</dt><dd>' + v36List(c.org.council, 'tight') + '</dd>'
    + '</dl></div>'
    + '<div class="sect-h" style="padding:14px 0 6px"><h2>사이트에서 되는 일</h2></div>'
    + '<div class="card" style="padding:10px 14px">' + v36List(c.services, 'tight') + '</div>'
    + '<div class="v7-note" style="padding-top:10px">' + esc(c.note) + '</div>';
  openSheet('학생회 · 학회', h);
}
