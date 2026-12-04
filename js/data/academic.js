// 학사일정은 서버(/w/api/academic)가 학교 홈페이지에서 받아 와 채워요.
// 수기 목록은 두지 않아요. 못 받으면 마지막으로 받은 캐시(ycl.academic)를 쓰고, 그것도 없으면 안내 문구를 보여 줘요.
let ACADEMIC_SOURCE = '';
const ACADEMIC = [];
const ACAD = { loading:false, error:false };
