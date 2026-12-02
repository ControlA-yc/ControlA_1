/* js/features/home/greeting.js — 홈 인사말과 기말고사 D-day */

/* v23 — 인사말을 시간대·요일·수업·날씨·학사일정으로 조합한다(같은 시간대에 문구가 계속 바뀌지 않도록 날짜+시로 고정). */
const GREET = {
  dawn: ['새벽까지 깨어 있네요, 무리하지 마요', '아직 새벽이에요 — 물 한 잔 하고 쉬어요', '이 시간까지 공부했으면 충분히 잘했어요'],
  morning: ['좋은 아침이에요', '아침 잘 열었어요, 오늘도 천천히 시작해요', '상쾌한 아침이에요, 오늘 하루도 응원해요'],
  lunch: ['점심 시간이에요, 밥부터 챙겨요', '점심 먹고 오후 수업 힘내요', '배고플 시간이에요 — 학식 확인해 볼까요'],
  afternoon: ['좋은 오후예요', '오후도 잘 보내고 있어요?', '나른한 오후, 물 한 모금 어때요'],
  evening: ['오늘도 수고 많았어요', '저녁 잘 보내고 있어요?', '하루 마무리 잘 하고 있죠'],
  night: ['늦은 시간까지 고생 많아요', '오늘 하루도 잘 마무리해요', '내일을 위해 슬슬 쉬어도 좋아요'],
  mon: ['월요팅!', '이번 주도 가볍게 시작해요', '월요일, 천천히 힘내요'],
  fri: ['금요일이에요, 한 주 마무리 잘해요', '불금! 오늘까지만 힘내요', '금요일, 주말이 코앞이에요'],
  weekend: ['주말에도 연암에 있네요', '주말 잘 보내고 있어요?', '주말이에요, 푹 쉬어도 좋아요'],
  rain: ['비 소식이 있어요, 우산 챙기세요', '오늘 우산 하나 챙겨요', '비 와요 — 이동할 때 조심해요'],
  snow: ['눈 소식이에요, 길 조심하세요', '눈이 와요, 따뜻하게 입어요'],
  hot: ['더운 날이에요, 물 자주 마셔요', '무더위예요, 그늘로 다니세요'],
  cold: ['쌀쌀해요, 겉옷 챙기세요', '추워요 — 따뜻하게 입고 다녀요'],
  exam: ['기말고사 준비 화이팅', '시험 기간이에요, 컨디션도 챙겨요'],
  classday: ['오늘 수업 N개, 준비됐죠?', '오늘 수업 N개 — 시간표 확인했어요'],
  free: ['오늘은 공강이에요', '수업 없는 날, 하고 싶던 일 해 봐요']
};

function v23Pick(list, seed){
  if (!list || !list.length) return '';
  return list[seed % list.length];
}

function v23Hours(){ return new Date().getHours(); }

function v7Greeting(nn, todo){
  const now = new Date();
  const h = now.getHours();
  const wd = now.getDay();
  const seed = (now.getFullYear() * 372 + (now.getMonth() + 1) * 31 + now.getDate()) * 7 + Math.floor(h / 3);
  const slot = h < 5 ? 'dawn' : h < 11 ? 'morning' : h < 14 ? 'lunch' : h < 17 ? 'afternoon' : h < 21 ? 'evening' : 'night';
  const out = [v23Pick(GREET[slot], seed)];
  /* 두 번째 말은 하나만 고른다(날씨 > 시험 > 수업/공강 > 요일) — 첫 화면을 두 줄 안으로 */
  let extra = '';
  const wx = WEATHER.data;
  if (wx && !wx.error){
    const code = String((wx.now && wx.now.code) || '');
    const rain = Number((wx.now && wx.now.precipProb) || 0);
    const t = (wx.now && wx.now.temp != null) ? Number(wx.now.temp) : null;
    if (/^(71|73|75|77|85|86)$/.test(code)) extra = v23Pick(GREET.snow, seed + 2);
    else if (/^(51|53|55|56|57|61|63|65|66|67|80|81|82|95|96|99)$/.test(code) || rain >= 60) extra = v23Pick(GREET.rain, seed + 2);
    else if (t != null && t >= 28) extra = v23Pick(GREET.hot, seed + 2);
    else if (t != null && t <= 0) extra = v23Pick(GREET.cold, seed + 2);
  }
  const exam = v23ExamDday();
  if (!extra && exam != null && exam >= 0 && exam <= 10) extra = v23Pick(GREET.exam, seed + 3);
  if (!extra && nn && nn.mode !== 'weekend' && wd >= 1 && wd <= 5){
    extra = todo > 0 ? v23Pick(GREET.classday, seed + 4).replace('N', String(todo)) : v23Pick(GREET.free, seed + 4);
  }
  if (!extra){
    if (wd === 1) extra = v23Pick(GREET.mon, seed + 1);
    else if (wd === 5) extra = v23Pick(GREET.fri, seed + 1);
    else if (wd === 0 || wd === 6) extra = v23Pick(GREET.weekend, seed + 1);
  }
  if (extra) out.push(extra);
  return out.join(' · ');
}

/* 기말고사 D-day — 학사일정 원문(2026-12-16~12-22)에서 계산 */
function v23ExamDday(){
  const a = (typeof ACADEMIC !== 'undefined' ? ACADEMIC : []).find(function(x){ return x && x.t && x.t.indexOf('기말고사') >= 0 && String(x.d).split('~')[0] >= '2026-12-01'; });
  if (!a) return null;
  return daysUntil(String(a.d).split('~')[0]);
}
