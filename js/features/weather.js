/* js/features/weather.js — 날씨(진주 가좌동) */

/* v23 — 날씨(진주 가좌동) : Worker /api/weather (Open-Meteo) */
const WEATHER = { data:null, busy:false, err:'', at:'' };

const WX_ICON = function(code, isDay){
  const c = Number(code) || 0;
  if (c === 0) return isDay === false ? '🌙' : '☀️';
  if (c <= 2) return isDay === false ? '🌙' : '⛅';
  if (c === 3) return '☁️';
  if (c >= 45 && c <= 48) return '🌫️';
  if (c >= 51 && c <= 67) return '🌧️';
  if (c >= 71 && c <= 77) return '🌨️';
  if (c >= 80 && c <= 82) return '🌦️';
  if (c >= 85 && c <= 86) return '🌨️';
  if (c >= 95) return '⛈️';
  return '🌤️';
};

function wxTemp(v){ return v == null ? '-' : (Math.round(Number(v) * 10) / 10) + '°'; }

function v23WxHTML(compact){
  /* v30 — 홈 머리 한 줄에 맞는 알약형(아이콘·기온·날씨) */
  if (compact == null){
    const box = document.getElementById('homeWx');
    compact = !!(box && box.dataset && box.dataset.compact === '1');
  }
  if (WEATHER.busy && !WEATHER.data) return compact ? '<div class="v7-note" style="padding:2px 0">날씨 …</div>' : '<div class="v7-note" style="padding-top:4px">날씨 불러오는 중…</div>';
  const d = WEATHER.data;
  if (!d || d.error) return '';
  const n = d.now || {}, t = d.today || {};
  if (compact){
    return '<div data-wxopen="1" role="button" tabindex="0" aria-label="날씨 자세히" style="display:inline-flex;align-items:center;gap:5px;padding:4px 9px;border:1px solid var(--v7line);border-radius:999px;background:var(--card);cursor:pointer;white-space:nowrap">'
      + '<span style="font-size:14px;line-height:1">' + WX_ICON(n.code, n.isDay) + '</span>'
      + '<b style="font-size:12.5px;font-weight:800;color:var(--v7ink)">' + esc(wxTemp(n.temp)) + '</b>'
      + '<span style="font-size:11px;font-weight:700;color:var(--v7sub)">' + esc(n.text || '') + '</span></div>';
  }
  return '<div data-wxopen="1" role="button" tabindex="0" style="display:flex;align-items:center;gap:7px;padding:5px 9px;border:1px solid var(--v7line);border-radius:9px;background:var(--card);cursor:pointer">'
    + '<span style="font-size:16px;line-height:1">' + WX_ICON(n.code, n.isDay) + '</span>'
    + '<span style="font-size:13.5px;font-weight:800">' + esc(wxTemp(n.temp)) + '</span>'
    + '<span style="font-size:11.5px;font-weight:700;color:var(--v7sub)">' + esc(n.text || '') + '</span>'
    + '<span style="flex:1;min-width:0;font-size:11.5px;color:var(--v7sub);text-align:right;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">'
    + (t.min != null ? '최저 ' + esc(wxTemp(t.min)) + ' · 최고 ' + esc(wxTemp(t.max)) : '')
    + (n.precipProb != null ? ' · 강수 ' + esc(String(n.precipProb)) + '%' : '') + ' 진주</span>'
    + '<span style="color:var(--v7muted);font-size:15px;line-height:1">›</span></div>';
}

function weatherLoad(force){
  if (WEATHER.busy) return;
  WEATHER.busy = true;
  const paint = function(){
    const box = document.getElementById('homeWx');
    if (box){ box.innerHTML = v23WxHTML(); bindWx(); }
  };
  paint();
  fetch(HONEY_API + '/api/weather' + (force ? '?refresh=1' : ''), { cache: 'no-store' })
    .then(function(r){ return r.json(); })
    .then(function(d){
      WEATHER.busy = false;
      if (d && d.ok){ WEATHER.data = d; WEATHER.err = ''; WEATHER.at = d.updatedAt || ''; }
      else { WEATHER.data = null; WEATHER.err = (d && d.message) || '날씨를 받지 못했어요.'; }
      paint();
      const g = document.getElementById('homeGreet');
      if (g) g.textContent = v7Greeting(v7NowNext(), v7TodayBlocks().filter(function(b){ return v7ClassState(b) !== 'past'; }).length);
    })
    .catch(function(){ WEATHER.busy = false; WEATHER.err = '날씨를 받지 못했어요.'; paint(); });
}

function bindWx(){
  $$('#homeWx [data-wxopen]').forEach(function(el){
    const open = function(){ openWeatherSheet(); };
    el.addEventListener('click', open);
    el.addEventListener('keydown', function(ev){ if (ev.key === 'Enter' || ev.key === ' '){ ev.preventDefault(); open(); } });
  });
}

function openWeatherSheet(){
  const d = WEATHER.data;
  if (!d){ if (!WEATHER.busy) weatherLoad(true); openSheet('날씨', '<div class="v7-empty">날씨를 불러오는 중입니다…</div>'); return; }
  const n = d.now || {}, t = d.today || {};
  let h = '<div class="v7-note" style="padding:0 0 10px">진주시 가좌동(연암공대) · ' + esc(d.source || 'Open-Meteo') + ' · ' + esc(String(d.updatedAt || '').slice(0, 16).replace('T', ' ')) + ' 기준</div>'
    + '<div class="v7-card" style="padding:14px 15px;display:flex;align-items:center;gap:12px">'
    + '<span style="font-size:38px;line-height:1">' + WX_ICON(n.code, n.isDay) + '</span>'
    + '<div style="flex:1;min-width:0"><div style="font-size:26px;font-weight:800">' + esc(wxTemp(n.temp)) + '</div>'
    + '<div class="sub">' + esc(n.text || '') + (n.feels != null ? ' · 체감 ' + esc(wxTemp(n.feels)) : '') + '</div>'
    + '<div class="sub">최저 ' + esc(wxTemp(t.min)) + ' · 최고 ' + esc(wxTemp(t.max)) + (n.precipProb != null ? ' · 강수 ' + esc(String(n.precipProb)) + '%' : '') + '</div></div></div>';
  if (d.hourly && d.hourly.length){
    h += '<div class="sect-h" style="padding:14px 0 6px"><h2>시간대별</h2><span class="sub">앞으로 12시간</span></div>'
      + '<div class="card" style="padding:2px 12px">'
      + d.hourly.slice(0, 12).map(function(x){
          return '<div style="display:flex;align-items:center;gap:8px;padding:7px 0;border-top:1px solid var(--v7line);font-size:12.5px">'
            + '<span style="min-width:44px;font-weight:700;font-variant-numeric:tabular-nums">' + esc(String(x.time || '').slice(11, 16)) + '</span>'
            + '<span style="font-size:16px">' + WX_ICON(x.code, true) + '</span>'
            + '<span style="flex:1;min-width:0" class="sub">' + esc(x.text || '') + '</span>'
            + '<span style="font-weight:800">' + esc(wxTemp(x.temp)) + '</span>'
            + '<span style="min-width:42px;text-align:right" class="sub">' + (x.precipProb != null ? esc(String(x.precipProb)) + '%' : '') + '</span></div>';
        }).join('') + '</div>';
  }
  if (d.daily && d.daily.length){
    h += '<div class="sect-h" style="padding:14px 0 6px"><h2>주간 예보</h2><span class="sub">' + d.daily.length + '일</span></div>'
      + '<div class="card" style="padding:2px 12px">'
      + d.daily.map(function(x){
          const ds = String(x.date || '');
          const wd = ds ? dayName(new Date(ds + 'T00:00:00').getDay()) : '';
          return '<div style="display:flex;align-items:center;gap:8px;padding:8px 0;border-top:1px solid var(--v7line);font-size:12.5px">'
            + '<span style="min-width:54px;font-weight:700">' + esc(ds.slice(5)) + ' ' + esc(wd) + '</span>'
            + '<span style="font-size:16px">' + WX_ICON(x.code, true) + '</span>'
            + '<span style="flex:1;min-width:0" class="sub">' + esc(x.text || '') + '</span>'
            + '<span style="min-width:44px;text-align:right" class="sub">' + (x.precipProb != null ? esc(String(x.precipProb)) + '%' : '') + '</span>'
            + '<span style="min-width:76px;text-align:right"><span class="sub">' + esc(wxTemp(x.min)) + '</span> / <b>' + esc(wxTemp(x.max)) + '</b></span></div>';
        }).join('') + '</div>';
  }
  h += '<div class="row" style="padding-top:10px"><button class="btn line sm" type="button" id="wxRefresh">새로고침</button></div>'
    + '<div class="v7-note" style="padding-top:10px">날씨는 30분마다 새로 받아 옵니다. 기상 특보는 기상청 날씨알리미에서 확인하세요.</div>';
  openSheet('날씨', h);
  const rf = $('#wxRefresh');
  if (rf) rf.addEventListener('click', function(){ WEATHER.data = null; weatherLoad(true); closeSheet(); openWeatherSheet(); });
}
