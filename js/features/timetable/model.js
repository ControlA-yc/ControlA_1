/* js/features/timetable/model.js — 시간표 블록 계산, 개인 일정(국가근로·동아리·알바), 과목명 줄바꿈 보정 */

/* v33 — 학교 개설강좌 데이터는 과목명을 붙여 쓴다('냉장고구동원리'). 그대로 두면 좁은 시간표 칸에서
   '냉장고구동 / 원리'처럼 음절 중간이 끊겨 읽기 나쁘다(사용자 #29354). 원본 문자열·과목 ID·색 매칭은
   그대로 두고 **화면에 보이는 이름만** 띄어 쓴다 — 매칭이 깨지지 않게 표시 전용 맵으로 둔다. */
const TT_NAME_SPACED = {
  'C프로그래밍응용':'C프로그래밍 응용', 'AI개론':'AI 개론', '시스템반도체기초':'시스템반도체 기초', '기초전자기학':'기초 전자기학',
  'PLC기초':'PLC 기초', '교류회로이론':'교류회로 이론', '논리회로설계응용':'논리회로 설계응용', '창업과기업가정신':'창업과 기업가정신',
  '디지털문해':'디지털 문해', '항공드론AI':'항공드론 AI', '기계와물리':'기계와 물리', 'CAD응용제도및설계':'CAD 응용 제도 및 설계',
  'AI실습과응용':'AI 실습과 응용', '유공압제어및실습':'유공압 제어 및 실습', '냉동및공기조화':'냉동 및 공기조화', '제어및드론활용':'제어 및 드론 활용',
  '기계진동기본':'기계진동 기본', '진동소음실습':'진동소음 실습', '치공구설계':'치공구 설계', '전동기설계':'전동기 설계',
  '생산/품질관리':'생산/품질 관리', '전기자동차공학':'전기자동차 공학', '산업전기응용':'산업 전기응용', '전력전자응용':'전력전자 응용',
  '전자회로응용':'전자회로 응용', '응용전자기학':'응용 전자기학', '반도체회로응용':'반도체회로 응용', '반도체시스템설계':'반도체시스템 설계',
  '반도체품질관리응용':'반도체 품질관리 응용', '신재생에너지변환실습':'신재생에너지 변환실습', '스마트그리드설비':'스마트그리드 설비', '스마트제어응용':'스마트 제어응용',
  '정보처리공학':'정보처리 공학', 'ABAP프로그래밍심화':'ABAP 프로그래밍 심화', 'JAVA프로그래밍심화':'JAVA 프로그래밍 심화', 'JAVA심화':'JAVA 심화',
  'JavaScript실습':'JavaScript 실습', 'SAP ABAP프로젝트':'SAP ABAP 프로젝트', '3DCADPRO/E':'3D CAD PRO/E', '임베디드프로그래밍':'임베디드 프로그래밍',
  '데이터베이스실습':'데이터베이스 실습', '자료구조실습':'자료구조 실습', '소프트웨어테스팅':'소프트웨어 테스팅', '클라우드컴퓨팅':'클라우드 컴퓨팅',
  '리눅스실습':'리눅스 실습', 'IoT설계실습':'IoT 설계실습', 'AI비즈니스모델':'AI 비즈니스모델', 'AI융합캡스톤디자인':'AI 융합 캡스톤디자인',
  'AI활용':'AI 활용', 'Fiori기초':'Fiori 기초', 'PLC응용':'PLC 응용', 'PLC응용실습':'PLC 응용실습',
  'AI전산유체':'AI 전산유체', 'CATIA응용':'CATIA 응용', '스마트팩토리개론':'스마트팩토리 개론', '스마트생산기술':'스마트 생산기술',
  '스마트공장자동화응용':'스마트 공장자동화 응용', '신소재공학및실습':'신소재공학 및 실습', '로봇제어및실습':'로봇 제어 및 실습', '도면독해및활용':'도면독해 및 활용',
  '기업과경영2':'기업과 경영2', '의사소통과문제해결':'의사소통과 문제해결', '냉장고구동원리':'냉장고 구동원리', '산업재해및사전예방':'산업재해 및 사전예방',
  '산업재해와사전예방':'산업재해와 사전예방', '서비스경영':'서비스 경영', '세탁기구동원리':'세탁기 구동원리', '에어컨구동원리':'에어컨 구동원리',
  '고객응대실무기초':'고객응대 실무기초', '시스템에어컨제어':'시스템에어컨 제어', '시스템에어컨실습':'시스템에어컨 실습', '공업화학기초':'공업화학 기초',
  '산업보건환경':'산업보건 환경', 'AI‧MRO융합캡스톤디자인':'AI‧MRO 융합 캡스톤디자인', '항공드론기초전기전자':'항공드론 기초 전기전자', '항공드론창의설계':'항공드론 창의설계',
  '항공드론시스템구조':'항공드론 시스템구조', '전극제조공정이해':'전극 제조공정 이해', '전극제조설비실무':'전극 제조설비 실무', '조립제조공정이해':'조립 제조공정 이해',
  '조립제조설비실무':'조립 제조설비 실무', '팩제조설비실무':'팩 제조설비 실무', '활성화제조공정이해':'활성화 제조공정 이해', '활성화제조설비실무':'활성화 제조설비 실무',
  '냉동공조기초실무':'냉동공조 기초실무',
};

function ttSpaced(name){
  const s = String(name == null ? '' : name);
  return TT_NAME_SPACED[s] || s;
}

/* v33 — 표시명에서 가장 긴 단어 길이로 글자 크기를 한 단계 낮춘다(단어 중간 줄바꿈 방지) */
function ttNameSizeClass(name){
  const words = ttSpaced(name).split(' ');
  let maxLen = 0;
  words.forEach(function(w){ maxLen = Math.max(maxLen, w.length); });
  if (maxLen >= 6) return ' xlng';
  if (maxLen === 5) return ' lng';
  return '';
}

/* ---------------- 시간표 데이터 ---------------- */
function parseBlock(line){
  const parts = line.split('|');
  const [k, name, prof, room] = parts;
  const [d, a, b] = k.split('-');
  return { day:+d, start:+a, end:+b, span:(+b - +a + 1), name:name, prof:prof || '', room:room || '', id:name + '|' + (prof || ''), added:false };
}

function baseBlocks(){
  return (TT_RAW[editKey()] || []).map(parseBlock);
}

function myBlocks(){
  const e = myEdit();
  const base = baseBlocks().filter(b => e.drop.indexOf(b.id) < 0);
  const add = e.add.map((a, i) => ({
    day:a.day, start:a.start, end:a.end, span:(a.end - a.start + 1), name:a.name, prof:a.prof || '',
    room:a.room || '', id:'add:' + (a.uid || i), added:true
  }));
  return base.concat(add);
}

/* 개인 일정(국가근로·동아리·알바·개인) — 이 기기에 저장, 학과·반과무관하게 공통 */
const PERS_KINDS = ['국가근로','동아리','알바','개인'];

const PERS_KIND_TONE = { '국가근로':'work', '동아리':'club', '알바':'part', '개인':'own' };

let PERS = store.get('yc_my_events_v8', []);

function persSave(){ store.set('yc_my_events_v8', PERS); }

function persSorted(){
  return PERS.filter(p => p && p.day >= 1 && p.day <= 5 && p.title)
    .slice().sort((a, b) => (+a.day) - (+b.day) || (+a.start) - (+b.start));
}

function persBlocks(){
  return persSorted().map(p => ({
    day:+p.day, start:+p.start, end:+p.end, span:(+p.end - +p.start + 1),
    name:p.title, prof:p.memo || '', room:p.room || '',
    id:'pers:' + p.id, pers:true, kind:p.kind || '개인', tone:PERS_KIND_TONE[p.kind] || 'own', uid:p.id, added:false
  }));
}

function persToday(){
  const dow = new Date().getDay();
  return persBlocks().filter(b => b.day === dow).sort((a, b) => a.start - b.start);
}

function persStartLabel(b){ return PERIODS[Math.min(b.start, PERIODS.length) - 1][1].slice(0, 5); }

function persEndLabel(b){ return PERIODS[Math.min(b.end, PERIODS.length) - 1][2].slice(0, 5); }

function groupCourses(blocks){
  const map = {};
  blocks.forEach(b => {
    if (!map[b.id]) map[b.id] = { id:b.id, name:b.name, prof:b.prof, room:b.room, blocks:[], added:b.added };
    map[b.id].blocks.push(b);
  });
  return Object.keys(map).map(k => map[k]).sort((a, b) => {
    const ab = a.blocks.slice().sort((x, y) => x.day - y.day || x.start - y.start);
    const bb = b.blocks.slice().sort((x, y) => x.day - y.day || x.start - y.start);
    return ab[0].day - bb[0].day || ab[0].start - bb[0].start;
  });
}

function timeRange(e){ return PERIODS[e.start - 1][1] + '~' + PERIODS[e.end - 1][2]; }

function periodLabel(e){ return e.start === e.end ? (e.start + '교시') : (e.start + '~' + e.end + '교시'); }

function roomOf(code){ return ROOMS[code] || null; }

function shortRoom(n){ return String(n).split(' (')[0]; }

function roomText(code){
  const r = roomOf(code);
  if (!r) return code ? code : '강의실 미표기';
  return code + ' · ' + r.b + ' ' + r.f + ' ' + shortRoom(r.n);
}

function nextClass(list){
  const now = new Date();
  const curDay = now.getDay();
  const curMin = now.getHours() * 60 + now.getMinutes();
  const weekday = curDay >= 1 && curDay <= 5;
  const startIdx = weekday ? curDay - 1 : 0;
  for (let off = 0; off < 6; off++){
    const day = startIdx + off + 1;
    if (day > 5) break;
    const items = list.filter(e => e.day === day).sort((a, b) => a.start - b.start);
    for (const e of items){
      const st = toMin(PERIODS[e.start - 1][1]);
      const en = toMin(PERIODS[e.end - 1][2]);
      const isToday = (off === 0 && weekday);
      if (isToday && en <= curMin) continue;
      return Object.assign({}, e, { live:(isToday && st <= curMin && curMin < en), isToday:isToday });
    }
  }
  return null;
}
