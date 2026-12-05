const objJosa = w => { const c = (w || '').charCodeAt(w.length - 1) - 0xAC00; return c >= 0 && c < 11172 && c % 28 ? '을' : '를'; };   // 받침 있으면 '을', 없으면 '를'
/* js/settings.js — 설정 메뉴 · 취향 편집/설문 · 사용자 정보 · 테마 · 약관 · 이용 동의 · 회원 탈퇴 */
const newUinfo = () => ({ nick: '', pw0: '', pw1: '', pw2: '', err: {}, ok: '' });
const newDel = () => ({ pw: '', ok: false, err: '' });
const MENU = [['12', '사용자 정보 설정', '닉네임·비밀번호 변경'], ['13', '테마 설정', '앱 색상 변경'],
  ['15', '이용 동의 설정', '약관 보기 · 위치·취향 정보 이용'], ['18', '데이터 초기화', '즐겨찾기 · 최근 본 장소 지우기'],
  ['16', '회원 탈퇴', '계정과 저장된 데이터 삭제']];
const fld = (label, path, val, type = 'text', err = '') =>
  `<p class="lbl">${label}</p><div><input data-in="${path}" type="${type}" value="${esc(val)}" autocomplete="off"></div>${err ? `<p class="err">! ${err}</p>` : ''}`;
const sw = (on, a, label) => `<button type="button" class="sw ${on ? 'on' : ''}" role="switch" aria-checked="${on}" aria-label="${label}" data-a="${a}"><i></i></button>`;
/* ───────── 취향 슬라이더 (취향 탭 · 취향 설문 공통) ───────── */
const tHost = () => S.screen === '17' ? S.pdraft : S.prefs;          // 설문은 초안에, 취향 탭은 바로 저장
const eul = s => /[가-힣]$/.test(s) && (s.charCodeAt(s.length - 1) - 44032) % 28 ? '을' : '를';
const PHRASE = {                             // 요약 문장 조각 (슬라이더 칸 순서와 같음, null = 문장에 넣지 않음)
  mood: ['조용하고', '차분하고', '편안하고', '경쾌하고', '활기차고'], style: ['시장 느낌의', '로드샵 느낌의', '편집숍 같은', '브랜드 매장 같은', '백화점 같은'],
  space: ['아담하고', '작은 편이고', '적당한 크기에', '넓은 편이고', '아주 넓고'], crowd: ['한적한', '여유로운', '적당히 붐비는', '조금 붐비는', '북적이는'],
  clean: [null, '기본은 깨끗한', '깔끔한', '아주 깨끗한'], service: ['간섭 없이 편한', '빠르고 간단한', '친절하게 챙겨 주는'] };
const LAST = { '조용하고': '조용한', '차분하고': '차분한', '편안하고': '편안한', '경쾌하고': '경쾌한', '활기차고': '활기찬', '아담하고': '아담한',
  '작은 편이고': '작은 편인', '적당한 크기에': '적당한 크기의', '넓은 편이고': '넓은 편인', '아주 넓고': '아주 넓은' };
function tasteSentence(c, cp) {              // 슬라이더 위치 → 한 줄 요약 ("조용하고 혼자 가기 좋은 1만원 이하의 카페를 좋아해요")
  const w = [], n = TS.nouns[c] || c, has = a => axesOf(c).includes(a) && cp[a] != null;
  if (catCfg(c).genre && (cp.genre || []).length) w.push(`${cp.genre.slice(0, 3).join('·')} 같은`);
  ['mood', 'style', 'space', 'crowd', 'clean', 'service'].forEach(a => { if (has(a) && PHRASE[a][cp[a]]) w.push(PHRASE[a][cp[a]]); });
  if (has('party')) w.push(cp.party === 1 ? '혼자 가기 좋은' : `${cp.party >= 5 ? '5명 이상' : cp.party + '명'}이 가기 좋은`);
  if (has('price')) w.push(`${priceLabel(cp.price, c)}의`);
  if (!w.length) return `${n}${eul(n) === '을' ? '이라면' : '라면'} 어디든 좋아요`;
  w[w.length - 1] = LAST[w.at(-1)] || w.at(-1);
  return `${w.join(' ')} ${n}${eul(n)} 좋아해요`;
}
function sliderRow(c, a, cp) {               // 오른쪽 위 값을 누르면 '상관없음'으로, 슬라이더를 움직이면 다시 기준으로
  const steps = axSteps(a, c), mn = axMin(a), v = cp[a], off = v == null, k = `${esc(c)}|${a}`;
  return `<div class="ax ${off ? 'off' : ''}" data-axrow="${k}">
    <div class="bt"><span class="lbl">${AX[a].label}${a === 'price' ? ' <small class="sub">1인 기준</small>' : ''}</span>
      <button type="button" class="axv" data-a="toff:${k}" aria-label="${esc(c)} ${AX[a].label} ${off ? '기준 정하기' : '상관없음으로 바꾸기'}">${off ? '상관없음' : esc(axLabel(a, c, v)) + ' <i aria-hidden="true">✕</i>'}</button></div>
    <input type="range" min="${mn}" max="${mn + steps.length - 1}" step="1" value="${off ? mn + Math.floor((steps.length - 1) / 2) : v}" data-ax="${k}" aria-label="${esc(c)} ${AX[a].label}">
    <div class="ends"><span>${esc(steps[0])}</span><span>${esc(steps.at(-1))}</span></div></div>`;
}
function tastePreview(c, pr) {               // 내 기준에 가까운 곳 3곳 (지도 화면 근처 우선) — 옆으로 넘기는 작은 카드, 개수는 보여주지 않음
  const C = center(), all = STORES.filter(p => p.category === c && pinPos(p)), R = Math.max(1500, pr.radius || 0);
  const near = all.filter(p => dist(C, pinPos(p)) <= R);                 // 지도 화면 근처(검색 반경, 최소 1.5km)에서 먼저 고르고, 3곳이 안 되면 전체에서
  return (near.length >= 3 ? near : all).map(p => ({ p, s: tasteScore(p, pr) * .88 + distScore(p, C) * .12 }))
    .sort((a, b) => b.s - a.s).slice(0, 3).map(({ p }) => `<button type="button" class="pvc" data-a="place:${p.id}"><b>${esc(p.name)}</b>
      <small>${[p.area, axesOf(c).includes('price') && priceLabel(p.price, c), hasParty(c) && p.party && partyText(p.party), catCfg(c).genre && p.tags['장르']?.join('·')].filter(Boolean).map(esc).join(' · ')}</small></button>`).join('');
}
function tasteCard(c, pr, survey) {
  const cp = catPref(pr, c), { main, extra, genre } = catCfg(c);
  const showExtra = (S.tmore || {})[c] || extra.some(a => cp[a] != null);
  return `<div class="box stk tc">
    <div class="bt"><p class="h2">${esc(c)}</p>${survey ? '' : `<button type="button" class="s" data-a="tdel:${esc(c)}" aria-label="${esc(c)} 빼기">빼기</button>`}</div>
    <p class="tsum" data-sum="${esc(c)}">${esc(tasteSentence(c, cp))}</p>
    ${genre ? `<p class="lbl">좋아하는 장르 <small class="sub">여러 개 골라도 돼요</small></p><div class="row">${TS.genres.map(g => chip(g, (cp.genre || []).includes(g), `tgenre:${c}|${g}`)).join('')}</div>` : ''}
    ${main.map(a => sliderRow(c, a, cp)).join('')}
    ${showExtra ? extra.map(a => sliderRow(c, a, cp)).join('') : `<button type="button" class="txtbtn sm" data-a="tmore:${esc(c)}">세부 기준 더보기 · ${extra.map(a => AX[a].label).join(' · ')}</button>`}
    ${survey ? '' : `<p class="lbl">내 기준에 가까운 곳</p><div data-pv="${esc(c)}">${tastePreview(c, pr)}</div>
      <button type="button" class="txtbtn" data-a="tmap:${esc(c)}">지도에서 보기 →</button>`}</div>`;
}
function fitLevel(pr) {                      // 설문: 맞는 장소 '수' 대신 정도로 표현
  if (!pr.cats.length) return '찾는 곳을 고르면 얼마나 잘 맞는지 알려드려요.';
  const n = STORES.filter(p => tasteScore(p, pr) >= .7).length;
  return n >= 40 ? '선택지가 넉넉해요' : n >= 12 ? '선택지가 적당해요' : n ? '조금 까다로운 기준이에요' : '맞는 곳이 없어요. 기준을 조금 풀어 보세요.';
}
function paintAx(c, a) {                     // 슬라이더를 끄는 동안: 화면 전체를 다시 그리지 않고 해당 카드만 갱신
  const host = tHost(), cp = host.cat[c] || {}, q = s => document.querySelector(s);
  const row = q(`[data-axrow="${CSS.escape(c + '|' + a)}"]`);
  if (row) { row.classList.toggle('off', cp[a] == null); row.querySelector('.axv').innerHTML = cp[a] == null ? '상관없음' : esc(axLabel(a, c, cp[a])) + ' <i aria-hidden="true">✕</i>'; }
  const sum = q(`[data-sum="${CSS.escape(c)}"]`); if (sum) sum.textContent = tasteSentence(c, cp);
  const pv = q(`[data-pv="${CSS.escape(c)}"]`); if (pv) pv.innerHTML = tastePreview(c, host);
  const fit = q('.svcount'); if (fit && S.screen === '17') fit.textContent = fitLevel(host);
}
document.addEventListener('input', e => { const k = e.target.dataset.ax; if (!k) return;
  const i = k.lastIndexOf('|'), c = k.slice(0, i), a = k.slice(i + 1), host = tHost();
  (host.cat[c] ||= {})[a] = +e.target.value; paintAx(c, a); });
document.addEventListener('change', e => { if (e.target.dataset.ax && S.screen === '20') { S.nearCat = ''; persist(); } });
const consentWarn = () => S.settings.consent.personal ? '' : '<div class="box"><p class="err">취향 정보 이용에 동의하지 않아 추천에는 반영되지 않아요. (설정 > 이용 동의 설정)</p></div>';
function tasteTab() {                        // 취향 탭 첫 화면: 카테고리별 한 줄 요약 (누르면 상세)
  if (!S.user) return `<p class="h1">나의 취향</p><p class="sub">카페에선 조용한 곳, 식당에선 시끌벅적한 곳. 카테고리마다 다른 기준으로 추천해요.</p>
    ${empty('아직 정한 기준이 없어요', '로그인하면 카테고리마다 나만의 기준을 정할 수 있어요.', btn('로그인하고 내 기준 만들기', 'login', 'p sm'))}`;
  const pr = S.prefs, rest = CATS.filter(c => !pr.cats.includes(c));
  return `<p class="h1">나의 취향</p><p class="sub">카테고리를 누르면 기준을 바꿀 수 있어요.</p>${consentWarn()}
    ${pr.cats.length ? CATS.filter(c => pr.cats.includes(c)).map(c => `<button type="button" class="tcard" data-a="topen:${esc(c)}">
      <span><b>${esc(c)}</b><small>${esc(tasteSentence(c, catPref(pr, c)))}</small></span><i aria-hidden="true">›</i></button>`).join('')
      : empty('아직 정한 기준이 없어요', '아래에서 카테고리를 추가하거나 취향 설문을 해 보세요.', btn('취향 설문 하기', 'go:17', 'sm'))}
    <button type="button" class="tcard edit" data-a="go:22"><span><b>카테고리 수정</b><small>${rest.length ? `${rest.slice(0, 3).join(' · ')}${rest.length > 3 ? ' 등을' : objJosa(rest[Math.min(2, rest.length - 1)])} 추가하거나, 관심 없는 카테고리를 빼요` : '관심 없는 카테고리를 빼요'}</small></span><i aria-hidden="true">›</i></button>
    <div class="menu gap"><button type="button" class="mi" data-a="go:21"><span><b>모든 카테고리 공통</b><small>꼭 필요한 시설 · 선호 거리 · 검색 반경</small></span><i aria-hidden="true">›</i></button>
      <button type="button" class="mi" data-a="go:17"><span><b>취향 설문 다시 하기</b><small>질문에 답하며 처음부터 정해요</small></span><i aria-hidden="true">›</i></button></div>`;
}
function tasteDetail() {                     // 카테고리 하나의 슬라이더 화면
  const c = S.tcat, pr = S.prefs;
  if (!S.user || !pr.cats.includes(c)) return tasteTab();
  const cp = catPref(pr, c), { main, extra, genre } = catCfg(c), showExtra = (S.tmore || {})[c] || extra.some(a => cp[a] != null);
  return `<div class="tdetail">
    <div class="bt"><p class="h1">${esc(c)}</p><button type="button" class="txtbtn sm" data-a="treset:${esc(c)}">초기화</button></div>
    ${consentWarn()}
    <p class="tsum" data-sum="${esc(c)}">${esc(tasteSentence(c, cp))}</p>
    ${genre ? `<div><p class="lbl">좋아하는 장르 <small class="sub">여러 개 골라도 돼요</small></p><div class="row">${TS.genres.map(g => chip(g, (cp.genre || []).includes(g), `tgenre:${c}|${g}`)).join('')}</div></div>` : ''}
    <div class="axes">${main.map(a => sliderRow(c, a, cp)).join('')}${showExtra ? extra.map(a => sliderRow(c, a, cp)).join('') : ''}</div>
    ${showExtra ? '' : `<button type="button" class="txtbtn sm" data-a="tmore:${esc(c)}">세부 기준 더보기 · ${extra.map(a => AX[a].label).join(' · ')}</button>`}
    <div><div class="bt"><p class="lbl">내 기준에 가까운 곳</p><button type="button" class="txtbtn sm" data-a="tmap:${esc(c)}">지도에서 보기 →</button></div>
      <div class="pvrow" data-pv="${esc(c)}">${tastePreview(c, pr)}</div></div></div>`;
}
function tasteEdit() {                       // 카테고리 수정: 모든 카테고리를 같은 요약 카드로, 스위치로 넣고 빼기 (뺐다가 다시 넣으면 이전 기준이 돌아옴)
  const pr = S.prefs;
  return `<div><p class="h1">카테고리 수정</p><p class="sub">추천받고 싶은 카테고리를 켜 주세요.</p></div>
    ${CATS.map(c => { const on = pr.cats.includes(c);
      return `<button type="button" class="tcard ${on ? '' : 'off'}" data-a="ttoggle:${esc(c)}" role="switch" aria-checked="${on}">
        <span><b>${esc(c)}</b><small>${on ? esc(tasteSentence(c, catPref(pr, c))) : '아직 기준이 없어요'}</small></span><i class="sw ${on ? 'on' : ''}" aria-hidden="true"><i></i></i></button>`; }).join('')}`;
}
function tasteCommon() {                     // 모든 카테고리 공통 기준
  const pr = S.prefs;
  return `<div class="tdetail"><div><p class="h1">공통 기준</p><p class="sub">모든 카테고리 추천에 똑같이 적용돼요.</p></div>
    <div><p class="lbl">꼭 필요한 시설</p><div class="row">${D.tagGroups['시설'].map(t => chip(t, (pr.fac || []).includes(t), 'tfac:' + t)).join('')}</div></div>
    <div><p class="lbl">선호 거리</p><div class="row">${D.distances.map(([v, l]) => chip(l, pr.dist === v, 'pdist:' + v)).join('')}</div></div>
    <div><p class="lbl">검색 반경</p><p class="sub">홈의 주변 추천에서 이 거리 안의 장소만 보여줘요.</p>
      <div class="row">${D.radii.map(v => chip(radiusText(v), pr.radius === v, 'pradius:' + v)).join('')}</div></div></div>`;
}
const savePrefs = () => { S.prefs = structuredClone(S.pdraft); S.nearCat = ''; persist(); };
const prefsEmpty = pr => !pr.cats.length && !(pr.fac || []).length && !pr.dist;

/* ───────── 취향 설문 (가입 직후 · 홈 배너에서 진입): 3단계 — 카테고리 → 카테고리별 슬라이더 → 시설·거리 ───────── */
const SV_N = 3;
const surveyTip = () => S.user && S.settings.consent.personal && S.settings.surveyTip && prefsEmpty(S.prefs)   // 홈 배너: 취향을 아직 안 알려준 사용자
  ? `<div class="tip"><button type="button" class="tipgo" data-a="go:17">취향을 알려주면 추천이 정확해져요 →</button><button type="button" class="tipx" data-a="tipoff" aria-label="안내 닫기">×</button></div>` : '';
const svQ = (t, s) => `<p class="h1">${t}</p><p class="sub">${s}</p>`;
function surveyBody() {
  const d = S.pdraft, st = S.survey.step, last = st === SV_N;
  const prog = `<div class="prog" role="progressbar" aria-valuemin="1" aria-valuemax="${SV_N}" aria-valuenow="${st}">${
    Array.from({ length: SV_N }, (_, i) => `<i class="${i < st ? 'on' : ''}"></i>`).join('')}</div>
    <p class="sub">${st} / ${SV_N}${last ? ' · 선택 사항' : ''}</p>`;
  const main = st === 1
    ? svQ('주로 어떤 곳을 찾으세요?', '하나 이상 골라 주세요. 고른 곳마다 기준을 따로 정해요.') +
      `<div class="row">${CATS.map(c => chip(c, d.cats.includes(c), 'pcat:' + c)).join('')}</div>`
    : st === 2
    ? svQ('어떤 곳이 좋으세요?', '슬라이더로 맞춰 주세요. 정하기 어려운 건 상관없음으로 두어도 돼요.') +
      CATS.filter(c => d.cats.includes(c)).map(c => tasteCard(c, d, true)).join('')
    : svQ('그 밖에 원하는 게 있나요?', '없으면 바로 시작해도 돼요.') +
      `<p class="lbl">꼭 필요한 시설</p><div class="row">${D.tagGroups['시설'].map(t => chip(t, d.fac.includes(t), 'tfac:' + t)).join('')}</div>
      <p class="lbl">얼마나 걸어갈 수 있으세요?</p><div class="row">${D.distances.map(([v, l]) => chip(l, d.dist === v, 'pdist:' + v)).join('')}</div>`;
  const next = last ? btn('저장하고 시작하기', 'psurvey', 'p') : btn('다음', 'svnext', 'p' + (st === 1 && !d.cats.length ? ' off' : ''));
  return `${prog}
    ${S.settings.consent.personal ? '' : '<div class="box"><p class="err">취향 정보 이용에 동의하지 않아 추천에는 반영되지 않아요. (설정 > 이용 동의 설정)</p></div>'}
    ${main}
    <div class="svfoot"><p class="sub svcount">${fitLevel(d)}</p>
      <div class="svnav ${st > 1 ? '' : 'one'}">${st > 1 ? btn('이전', 'svprev') : ''}${next}</div></div>`;
}
const TERMS = [['서비스 이용약관', ['제1조 (목적) 이 약관은 PlaceON이 제공하는 주변 장소 추천 서비스의 이용 조건을 정합니다.',
    '제2조 (서비스) 위치와 취향을 바탕으로 장소를 추천하고, 즐겨찾기와 최근 본 장소를 제공합니다.',
    '제3조 (이용자 의무) 타인의 정보를 도용하거나 서비스 운영을 방해해서는 안 됩니다.',
    '제4조 (책임) 추천 결과는 참고용이며, 영업 여부·혼잡도는 실제와 다를 수 있습니다.']],
  ['개인정보 수집·이용', ['수집 항목: 닉네임, 비밀번호(해시), 취향 설정, 즐겨찾기, 최근 본 장소, 설정 값',
    '이용 목적: 계정 인증, 맞춤 추천, 저장 장소 관리',
    DB.remote ? '보관 위치: PlaceON 서버 (Supabase). 다른 기기에서도 같은 계정으로 이용할 수 있습니다.' : '보관 위치: 이 기기의 브라우저 저장소 (서버로 전송하지 않음)',
    '보관 기간: 회원 탈퇴 시 즉시 삭제']],
  ['위치정보 이용', ['내 위치는 가까운 장소 추천과 거리 계산에만 사용하며 저장하지 않습니다.', '설정 > 이용 동의 설정에서 언제든 끌 수 있습니다.']]];
const joined = () => new Date(S.createdAt || Date.now()).toLocaleDateString('ko-KR');
const tryPw = async pw => { try { return await DB.checkPw(pw); } catch { return false; } };   // 현재 비밀번호 확인 (네트워크 오류는 불일치로 처리)

Object.assign(TOP, {
  '11': () => backBtn('마이페이지'), '12': () => backBtn('설정'), '13': () => backBtn('설정'), '14': () => backBtn('뒤로'),
  '15': () => backBtn('설정'), '16': () => backBtn('설정'), '18': () => backBtn('설정'),
  '17': () => `<div class="bt toprow"><span class="lbl">취향 설문</span><button type="button" class="txtbtn" data-a="skip">건너뛰기</button></div>`,
  '20': () => backBtn('나의 취향'), '21': () => backBtn('나의 취향'), '22': () => backBtn('나의 취향')
});
Object.assign(BODY, {
  '19': tasteTab, '20': tasteDetail, '21': tasteCommon, '22': tasteEdit,
  '11': () => `<p class="h1">설정</p><p class="sub">계정과 추천 방식을 관리하세요.</p>
    <div class="menu">${MENU.map(([to, t, s]) => `<button type="button" class="mi ${to === '16' ? 'danger' : ''}" data-a="go:${to}"><span><b>${t}</b><small>${s}</small></span><i aria-hidden="true">›</i></button>`).join('')}</div>`,
  '12': () => { const U = S.uinfo; return `
    <p class="h1">사용자 정보 설정</p>
    <div class="box"><div class="kv"><span>닉네임</span><span>${esc(S.loginNick)}</span><span>가입일</span><span>${joined()}</span></div></div>
    <p class="h2">닉네임 변경</p>
    ${fld('새 닉네임', 'uinfo.nick', U.nick, 'text', U.err.nick)}
    ${btn('닉네임 변경', 'unick')}
    <hr><p class="h2">비밀번호 변경</p>
    ${fld('현재 비밀번호', 'uinfo.pw0', U.pw0, 'password', U.err.pw0)}
    ${fld('새 비밀번호', 'uinfo.pw1', U.pw1, 'password', U.err.pw1)}
    <p class="sub">8~20자 · 대문자·숫자·특수문자 포함</p>
    ${fld('새 비밀번호 확인', 'uinfo.pw2', U.pw2, 'password', U.err.pw2)}
    ${btn('비밀번호 변경', 'upw', 'p')}
    ${U.ok ? `<p class="sub">✓ ${U.ok}</p>` : ''}`; },
  '13': () => `<p class="h1">테마 설정</p><p class="sub">앱 전체 색상을 바꿔요. 계정에 저장돼요.</p>
    <div class="swatches">${D.themes.map(([n, c], i) => `<button type="button" class="swatch ${S.settings.theme === i ? 'on' : ''}" data-a="theme:${i}" aria-label="${n}"><i style="background:${c}">${S.settings.theme === i ? '✓' : ''}</i><span>${n}</span></button>`).join('')}</div>
    <div class="box"><p class="lbl">미리보기</p><div class="row"><span class="badge">배지</span><span class="c on">✓ 칩</span><span class="b p sm">버튼</span></div></div>`,
  '14': () => `<p class="h1">이용 약관</p><p class="sub">목업용 예시 문구예요.</p>
    ${TERMS.map(([t, rows]) => `<div class="box"><p class="lbl">${t}</p>${li(rows)}</div>`).join('')}`,
  '15': () => { const c = S.settings.consent; return `<p class="h1">이용 동의 설정</p><p class="sub">동의 항목은 언제든 바꿀 수 있어요.</p>
    <div class="box"><div class="bt"><span><b>서비스 이용약관 (필수)</b></span><button type="button" class="b sm" data-a="view">보기</button></div>
      <div class="bt"><span><b>개인정보 수집·이용 (필수)</b></span><button type="button" class="b sm" data-a="view">보기</button></div>
      <p class="sub">필수 동의를 철회하려면 회원 탈퇴를 진행해 주세요.</p></div>
    ${[['location', '위치 정보 이용', '내 위치 기준 주변 추천·거리 계산에 사용해요.'], ['personal', '취향 정보 이용', '설정한 취향을 추천 근거·정렬에 사용해요.']].map(([k, t, s]) =>
      `<div class="box bt"><span><b>${t}</b><br><span class="sub">${s}</span></span>${sw(c[k], 'consent:' + k, t)}</div>`).join('')}`; },
  '16': () => { const X = S.del; return `<p class="h1">회원 탈퇴</p><p class="sub">탈퇴하면 아래 데이터가 모두 삭제되고 복구할 수 없어요.</p>
    <div class="box">${li(['취향 설정 (선호 카테고리·태그·가격대·거리·검색 반경)', '즐겨찾기와 최근 본 장소', '테마·이용 동의 설정', '계정 정보 (닉네임·비밀번호)'])}</div>
    ${fld('비밀번호 확인', 'del.pw', X.pw, 'password', X.err)}
    <button type="button" class="ckb" data-a="delchk"><span class="ck">${X.ok ? '✓' : ''}</span><span>위 내용을 확인했고 탈퇴에 동의합니다</span></button>
    ${btn('회원 탈퇴', 'delete', 'danger')}`; },
  '17': surveyBody,
  '18': () => `<p class="h1">데이터 초기화</p><p class="sub">지운 기록은 되돌릴 수 없어요. 취향 설정과 계정은 그대로 남아요.</p>
    <div class="box bt"><span><b>즐겨찾기</b><br><span class="sub">저장한 장소 ${S.saved.size}곳</span></span>${S.saved.size ? btn('초기화', 'resetfav', 'sm danger') : '<span class="sub">비어 있음</span>'}</div>
    <div class="box bt"><span><b>최근 본 장소</b><br><span class="sub">기록 ${S.history.length}곳 · 하나씩 지우려면 마이페이지 > 최근 본 장소</span></span>${S.history.length ? btn('초기화', 'resethist', 'sm danger') : '<span class="sub">비어 있음</span>'}</div>`
});
Object.assign(ACT, {
  pcat(a) { S.pdraft.cats = toggle(S.pdraft.cats, a); render(); },                 // 설문 1단계
  topen(c) { S.tcat = c; nav('20'); },
  ttoggle(c) {                               // 카테고리 수정: 켜기/끄기 (기준 값은 남겨 둠)
    const pr = S.prefs; pr.cats = pr.cats.includes(c) ? pr.cats.filter(x => x !== c) : [...pr.cats, c]; pr.cat[c] ||= {}; S.nearCat = ''; render();
  },
  treset(c) {                                // 이 카테고리 기준을 모두 '상관없음'으로
    ask(`${c} 기준을 초기화할까요?`, '모든 기준이 상관없음으로 돌아가요.', '초기화', () => {
      S.prefs.cat[c] = {}; S.tmore = { ...S.tmore, [c]: false }; render(); flash(`${c} 기준을 초기화했어요.`); });
  },
  toff(k) {                                  // 슬라이더 '상관없음' ↔ '기준 정하기'
    const i = k.lastIndexOf('|'), c = k.slice(0, i), a = k.slice(i + 1), cp = tHost().cat[c] ||= {};
    cp[a] = cp[a] == null ? axMin(a) + Math.floor((axSteps(a, c).length - 1) / 2) : null; render();
  },
  tmore(c) { S.tmore = { ...S.tmore, [c]: true }; render(); },
  tgenre(k) { const i = k.lastIndexOf('|'), c = k.slice(0, i), cp = tHost().cat[c] ||= {}; cp.genre = toggle(cp.genre || [], k.slice(i + 1)); render(); },
  tmap(c) { S.nearCat = c; nav('04'); },
  tfac(t) { const h = tHost(); h.fac = toggle(h.fac || [], t); render(); },
  pdist(a) { tHost().dist = +a; render(); },
  pradius(a) { tHost().radius = +a; render(); },
  resetfav() { if (S.saved.size) ask(`즐겨찾기 ${S.saved.size}곳을 모두 지울까요?`, '지운 즐겨찾기는 되돌릴 수 없어요.', '모두 지우기', () => { S.saved = new Set(); render(); flash('즐겨찾기를 초기화했어요.'); }); },
  resethist() { if (S.history.length) ask(`최근 본 장소 ${S.history.length}곳을 모두 지울까요?`, '지운 기록은 되돌릴 수 없어요.', '모두 지우기', () => { S.history = []; render(); flash('최근 본 장소를 초기화했어요.'); }); },
  svnext() {
    const v = S.survey;
    if (v.step === 1) { if (!S.pdraft.cats.length) return flash('찾는 곳을 하나 이상 골라 주세요.'); S.pdraft.cats.forEach(c => S.pdraft.cat[c] ||= {}); }
    v.step = Math.min(SV_N, v.step + 1); render(true);
  },
  svprev() { S.survey.step = Math.max(1, S.survey.step - 1); render(true); },
  psurvey() { savePrefs(); S.settings.surveyTip = false; nav('19'); flash('취향을 저장했어요. 여기서 언제든 바꿀 수 있어요.'); },
  skip() { nav('04'); flash('취향 탭에서 언제든 기준을 정할 수 있어요.'); },   // 고르다 만 초안은 nav 에서 버림
  tipoff() { S.settings.surveyTip = false; render(); },                    // 홈의 설문 안내 배너 닫기
  theme(a) { S.settings.theme = +a; applyTheme(+a); persist(); render(); },
  consent(k) {
    const c = S.settings.consent; c[k] = !c[k];
    if (k === 'location') {
      if (!c[k]) stopWatch();
      else watchMe();
    }
    persist(); render();
  },
  async unick() {
    syncForm($('#content')); const U = S.uinfo; U.err = {}; U.ok = '';
    const h = nickHint(U.nick);
    if (!h.ok) U.err.nick = h.text;
    else {
      let r; try { r = await DB.rename(U.nick); } catch (e) { r = { err: 'server', msg: e.message }; }
      if (r.err) U.err.nick = { dup: '이미 사용 중인 닉네임이에요.', reserved: '사용할 수 없는 닉네임이에요.' }[r.err] || '서버에 저장하지 못했어요. 잠시 후 다시 시도해 주세요.';
      else { S.userKey = r.key; S.loginNick = U.nick.trim(); U.ok = '닉네임을 변경했어요.'; U.nick = ''; }
    }
    render();
  },
  async upw() {
    syncForm($('#content')); const U = S.uinfo; U.err = {}; U.ok = '';
    if (!U.pw0 || !(await tryPw(U.pw0))) U.err.pw0 = '현재 비밀번호가 올바르지 않아요.';
    const h = pwHint(U.pw1); if (!h.ok) U.err.pw1 = h.text;
    if (U.pw1 !== U.pw2) U.err.pw2 = '새 비밀번호가 일치하지 않아요.';
    if (!Object.keys(U.err).length) {
      try { await DB.setPw(U.pw1); Object.assign(U, newUinfo(), { ok: '비밀번호를 변경했어요.' }); }
      catch { U.err.pw1 = '서버에 저장하지 못했어요. 잠시 후 다시 시도해 주세요.'; }
    }
    else if (U.err.pw0) U.pw0 = '';                                     // 틀린 현재 비밀번호는 화면에 남기지 않음
    render();
  },
  delchk() { S.del.ok = !S.del.ok; render(); },
  async delete() {
    syncForm($('#content')); const X = S.del; X.err = '';
    if (!X.pw) X.err = '비밀번호를 입력해 주세요.';
    else if (!X.ok) X.err = '탈퇴 동의에 체크해 주세요.';
    else if (!(await tryPw(X.pw))) { X.err = '비밀번호가 올바르지 않아요.'; X.pw = ''; }
    if (!X.err) try { await DB.remove(); } catch { X.err = '서버에서 계정을 삭제하지 못했어요. 잠시 후 다시 시도해 주세요.'; }
    if (X.err) return render();
    await signOut(false); nav('01'); flash('탈퇴가 완료됐어요. 저장된 데이터를 모두 삭제했어요.');
  }
});
