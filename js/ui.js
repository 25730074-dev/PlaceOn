/* js/ui.js — 공통 조각(버튼·카드·이미지) · 앱바 */
/* ───────── 공통 조각 ───────── */
const btn = (label, a, cls = '') => `<button type="button" class="b ${cls}" data-a="${esc(a)}">${label}</button>`;     // label 은 코드에서 만든 문구만 (데이터 값은 esc 후 전달)
const chip = (label, on, a) => `<button type="button" class="c ${on ? 'on' : ''}" data-a="${esc(a)}" aria-pressed="${on}">${esc(label)}</button>`;   // 선택은 색으로만 (체크 표시 없이 → 크기가 바뀌지 않음)
const IMG_BASE = 'assets/Image/';            // 폴더·파일 이름은 대소문자까지 실제와 같아야 함 (GitHub Pages 는 대소문자 구분)
const IMG = {                                 // 이미지 묶음 (모두 가로 1000px JPG)
  cafe: ['Cafe/Cafe_Exterior_1', 'Cafe/Cafe_Exterior_2', 'Cafe/Cafe_Interior_1', 'Cafe/Cafe_Interior_2', 'Cafe/Cafe_Interior_3'],
  food: ['restuarant/Restaurant_Exterior_1', 'restuarant/Restaurant_Exterior_2', 'restuarant/Restaurant_Interior_1', 'restuarant/Restaurant_Interior_2', 'restuarant/Restaurant_Interior_3', 'restuarant/Restaurant_Interior_4'],
  bar: ['restuarant/Restaurant_Detail_1'],
  hair: ['beauty_cosmetology/Beauty_1', 'beauty_cosmetology/Beauty_2', 'beauty_cosmetology/Beauty_3'],
  nail: ['beauty_cosmetology/Nail_1', 'beauty_cosmetology/Nail_2'], sauna: ['beauty_cosmetology/Sauna'], derm: ['beauty_cosmetology/Dermatology'],
  dept: ['beauty_cosmetology/Cosmetology_1'], workshop: ['Cafe/Cafe_Interior_1', 'Cafe/Cafe_Interior_2', 'Cafe/Cafe_Interior_3'],
  cosme: ['beauty_cosmetology/Cosmetology_1', 'beauty_cosmetology/Cosmetology_3'],
  goods: ['shoping/LineFriendsSquareMyeongdong_interior', 'beauty_cosmetology/Cosmetology_2'],
  flower: ['shoping/Shopping_1', 'shoping/Myeongdong_Flower_Shop_Exterior', 'shoping/Myeongdong_Flower_Shop_Interior', 'shoping/Veronica_Flower_Shop_Interior'],
  bowling: ['entertainment/Entertainment_1'], arcade: ['entertainment/Entertainment_2'], climbing: ['entertainment/Entertainment_3'],
  comic: ['entertainment/Entertainment_4', 'entertainment/Entertainment_5'], billiards: ['entertainment/Entertainment_6'],
  karaoke: ['entertainment/Karaoke_1', 'entertainment/Karaoke_2'], library: ['entertainment/Library'], cinema: ['entertainment/Theater'],
  conv: ['convenience_store/convenience_1', 'convenience_store/convenience_2'], market: ['convenience_store/market_1', 'convenience_store/market_2'] };
function photoKey(p) {                        // 세부 업종 → 이미지 묶음 (모든 장소에 비슷한 이미지가 나오도록, 기본값까지 지정)
  const n = p.name, t = p.type, g = (p.tags['장르'] || [])[0];
  switch (p.category) {
    case '카페/디저트': return 'cafe';
    case '음식점': return t === '바' || t === '주점/호프' ? 'bar' : 'food';
    case '뷰티/미용': return { '미용실': 'hair', '네일샵': 'nail', '목욕탕/사우나': 'sauna' }[t] || 'derm';   // 마사지·피부관리·피부과·성형외과·체형관리 → 관리실
    case '쇼핑': return /플라워|화원|꽃|Flower/i.test(n) || t === '꽃집' ? 'flower' : /화장품/.test(t) ? 'cosme' : /서적|문고|서원|책방/.test(n) ? 'library'
      : t === '백화점' || t === '귀금속·주얼리' ? 'dept' : 'goods';                                          // 잡화·의류·편집숍·레코드샵 → 소품 매장
    case '문화/여가': return /클라이밍/.test(n) ? 'climbing' : /당구/.test(n) ? 'billiards' : /볼링/.test(n) ? 'bowling' : /노래|뮤직박스/.test(n) ? 'karaoke'
      : { '만화카페': 'comic', '게임': 'arcade', '책·도서관': 'library', '전시·갤러리': 'library', '영화': 'cinema', '공연': 'cinema',
          '노래·음악': 'bar', '공방·클래스': 'workshop', '운동': 'climbing' }[g] || 'arcade';
    case '편의점/마트': return t === '슈퍼/마트' ? 'market' : 'conv';
  }
  return null;
}
const photoOf = p => { const e = IMG[photoKey(p)]; if (!e) return '';
  return `${IMG_BASE}${e[Math.floor(((p.id * 2654435761) >>> 0) / 4294967296 * e.length)]}.jpg`; };
const thumb = (p, cls = '') => { const src = photoOf(p);   // 이미지가 없거나 불러오지 못하면 아래 흑백 플레이스홀더가 그대로 보임
  return `<div class="thumb ${cls}" aria-hidden="true"><span>${cls === 'h' ? '장소 이미지' : '이미지'}</span>${src ? `<img src="${src}" alt="" loading="lazy" onload="this.style.opacity=1" onerror="this.remove()">` : ''}</div>`; };
const img = (t, cls = '') => `<div class="img ${cls}"><span>${t}</span></div>`;
const fmtDay = t => new Date(t).toLocaleDateString('ko-KR', { month: 'long', day: 'numeric' });   // 12월 1일
const fmtTime = t => new Date(t).toLocaleTimeString('ko-KR', { hour: 'numeric', minute: '2-digit' });
const dayDiff = t => { const a = new Date(t), b = new Date(); a.setHours(0, 0, 0, 0); b.setHours(0, 0, 0, 0); return Math.round((b - a) / 864e5); };
const dirty = () => JSON.stringify(S.pdraft) !== JSON.stringify(S.prefs);
const empty = (t, s, b = '') => `<div class="dash"><p>${t}</p><p>${s}</p>${b}</div>`;
const moreBtn = (key, total) => total > pageOf(S.shown[key]) ? btn(`더 보기 (${total - pageOf(S.shown[key])}곳 남음)`, 'more:' + key, 'sm') : '';

function pcard(p, { mode = 'list', time = '' } = {}) {      // 장소 데이터는 모두 esc 해서 넣음
  const saved = S.saved.has(p.id);
  const top = mode === 'list' || mode === 'fav' ? `<button type="button" class="s ${saved ? 'on' : ''}" data-a="save:${p.id}">${saved ? '저장됨' : '저장'}</button>`
    : '';
  const del = mode === 'recent' ? `<button type="button" class="s" data-a="histdel:${p.id}" aria-label="${esc(p.name)} 기록 삭제">삭제</button>` : '';   // 최근 본 장소: 카드 우측 상단
  const foot = '';
  return `<div class="card" data-a="place:${p.id}">${thumb(p)}<div class="bd">
    ${time || del ? `<div class="bt"><span class="sub">${time}</span>${del}</div>` : ''}<div class="bt"><span class="nm">${esc(p.name)}</span>${top}</div>
    <div class="row meta"><span class="badge">${esc(p.category)}</span><span class="sub">${esc(p.type || '업태 정보 없음')}</span></div>
    <div class="sub">내 위치에서 ${distText(p)} · ${esc(p.area || '지역 정보 없음')} · ${esc(floorText(p))}</div>${cardNote(p)}${foot}</div></div>`;
}

const GEAR = '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z"/></svg>';
const userBlock = seg => `
  <div class="bt"><div class="user">${img('')}<div class="g"><p class="h2">${esc(S.loginNick || '사용자')}님</p></div></div>
    <button type="button" class="b sm" data-a="go:11">${GEAR}설정</button></div>
  <div class="sg">${[['09', '즐겨찾기'], ['10', '최근 본 장소']].map(([k, l]) =>
    `<button type="button" class="${seg === k ? 'on' : ''}" data-a="seg:${k}">${l}</button>`).join('')}</div>`;

/* ───────── 앱바 ───────── */
const logo = `<button type="button" class="logo" data-a="go:04" aria-label="홈으로">PlaceON</button>`;
const auth = () => S.user
  ? `<button type="button" class="auth" data-a="logout">로그아웃</button>`
  : `<button type="button" class="auth on" data-a="login">로그인</button>`;
const mainBar = () => `${logo}<span class="t"></span>${auth()}`;           // 로고 + 로그인/로그아웃 (로그인 상태에 따라 변경)
const backBtn = t => `<button type="button" class="backrow" data-a="back"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 6l-6 6 6 6"/></svg>${t}</button>`;
/* 헤더는 모든 화면에서 홈과 같게 고정 (로고 + 로그인/로그아웃). 화면마다 필요한 뒤로·건너뛰기·초기화는 본문 맨 위 줄(TOP)에 */
const TOP = {
  '01': () => `<div class="bt toprow"><span></span><button type="button" class="txtbtn" data-a="go:04">둘러보기 →</button></div>`,
  '02': () => backBtn('처음으로'), '03': () => backBtn('처음으로'),
  '06': () => `<div class="bt toprow">${backBtn('검색')}<button type="button" class="txtbtn" data-a="freset">초기화</button></div>`,
  '07': () => backBtn('뒤로')
};

/* ───────── 확인 팝업 (브라우저 confirm 대신) ───────── */
let ASK = null;
function ask(title, sub, okLabel, fn) {
  ASK = fn; document.querySelector('#dlg')?.remove();
  $('#phone').insertAdjacentHTML('beforeend', `<div class="pop" id="dlg" role="dialog" aria-modal="true" aria-labelledby="dlgt"><div class="popbg" data-a="dlgno"></div>
    <div class="popbox"><p class="h2" id="dlgt">${esc(title)}</p>${sub ? `<p class="sub">${esc(sub)}</p>` : ''}
      <div class="dlgbt">${btn('취소', 'dlgno', 'sm')}${btn(esc(okLabel), 'dlgok', 'sm danger')}</div></div></div>`);
}
const closeAsk = () => { ASK = null; document.querySelector('#dlg')?.remove(); };
