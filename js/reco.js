/* js/reco.js — 취향 매칭 점수 · 추천 근거 / 실패 가능성 / 동선 추천 */
const radiusText = v => v < 1000 ? v + 'm' : v / 1000 + 'km';
const priceScale = c => D.priceScales[c] || D.priceScales._default;      // 카테고리별 가격대 단계 [값, 문구]
const priceLabel = (v, c) => (priceScale(c).find(x => x[0] === v) || [0, ''])[1];
const distLabel = v => (D.distances.find(x => x[0] === v) || [0, '상관없음'])[1];
const personal = () => S.user && S.settings.consent.personal;            // 취향 정보 이용에 동의한 로그인 사용자만 맞춤 추천
const wa = s => /[가-힣]$/.test(s) && (s.charCodeAt(s.length - 1) - 44032) % 28 ? '과' : '와';   // 와/과
const quote = a => a.map(t => `'${t}'`).join(', ');
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

/* ───────── 취향 = 카테고리별 슬라이더 (설정: data/config.json 의 taste) ─────────
   pr.cats: 고른 카테고리 · pr.cat[카테고리] = { mood, style, party, price, clean, service, space, crowd: 슬라이더 칸 번호(null = 상관없음), genre: 장르[] }
   pr.fac: 꼭 필요한 시설 · pr.dist / pr.radius: 선호 거리 · 검색 반경 · pr.v: 형식 버전 */
const TS = D.taste, AX = TS.axes;
const AXTAG = { mood: '분위기', style: '매장 스타일', clean: '위생', service: '응대', space: '매장 규모', crowd: '혼잡도' };   // 슬라이더 ↔ 장소 태그 그룹
const STEP = {                               // 태그 → 슬라이더 칸 위치
  mood: { '조용함': 0, '편안함': 1.5, '감성적임': 2, '활발함': 4 }, space: { '좁음': .5, '보통': 2, '넓음': 3.5 }, crowd: { '여유로움': .5, '보통': 2, '혼잡함': 3.5 },
  clean: { '보통': 1, '청결함': 2, '매우 청결함': 3 }, service: { '편안함': 0, '신속함': 1, '친절함': 2 },
  style: Object.fromEntries(AX.style.steps.map((t, i) => [t, i])) };
const avg = a => a.length ? a.reduce((n, v) => n + v, 0) / a.length : null;
const tagAvg = (p, a) => avg((p.tags[AXTAG[a]] || []).map(t => STEP[a][t]).filter(v => v != null));
const placeAxes = p => p._ax ||= { ...Object.fromEntries(Object.keys(AXTAG).map(a => [a, tagAvg(p, a)])), party: p.party, price: p.price || null, genre: p.tags['장르'] || [] };   // 장소의 슬라이더 위치
const catCfg = c => TS.cats[c] || { main: [], extra: [] };
const axesOf = c => [...catCfg(c).main, ...catCfg(c).extra];                         // 이 카테고리에서 쓰는 슬라이더
const hasParty = c => axesOf(c).includes('party');
const axSteps = (a, c) => a === 'price' ? priceScale(c).map(x => x[1]) : AX[a].steps;
const axMin = a => a === 'party' || a === 'price' ? 1 : 0;
const axLabel = (a, c, v) => axSteps(a, c)[Math.round(v) - axMin(a)] || '';
const partyText = ([lo, hi]) => lo === hi ? (lo === 1 ? '혼자' : lo >= 5 ? '5인 이상' : lo + '인')      // [1,2] → 1~2인 · [3,5] → 3인 이상 · [1,5] → 혼자부터 단체까지
  : hi >= 5 ? (lo === 1 ? '혼자부터 단체까지' : `${lo}인 이상`) : `${lo}~${hi}인`;
const catPref = (pr, c) => (pr.cat || {})[c] || {};
function axisFit(a, want, have, c) {         // 0~1: 슬라이더 위치와 장소가 가까울수록 1 (null = 비교하지 않음)
  if (want == null || have == null) return null;
  if (a === 'party') { const [lo, hi] = have; return want >= lo && want <= hi ? 1 : Math.max(0, 1 - Math.min(Math.abs(want - lo), Math.abs(want - hi)) / 2); }
  const span = axSteps(a, c).length - 1 || 1;
  if (AX[a].atLeast) return have >= want ? 1 : Math.max(0, 1 - (want - have) / span * 2);   // 청결: 원하는 수준 이상이면 만족
  return Math.max(0, 1 - Math.abs(want - have) / span * (a === 'price' ? 1.6 : 1.3));
}
const MERGE = { '편의점': '편의점/마트', '슈퍼/마트': '편의점/마트' };
function normPrefs(pr) {                     // 예전 형식 → 현재 형식 (체크박스 태그 → 슬라이더, 3칸 공간·붐빔 → 5칸, 편의점·마트 병합)
  const old = pr.tags || {}, gAll = old['이용 목적'] || [], pAll = pr.prices || [];
  const conv = (g, tags) => { const v = avg(tags.map(t => STEP[g][t]).filter(x => x != null)); return v == null ? null : Math.round(v); };
  const P = { '혼밥': 1, '카공': 1, '데이트': 2, '대화': 2, '모임': 4 };
  pr.cat = pr.cat || {}; pr.fac = pr.fac || old['시설'] || [];
  pr.cats = [...new Set(pr.cats.map(c => MERGE[c] || c))];
  Object.keys(MERGE).forEach(c => { if (pr.cat[c]) { pr.cat[MERGE[c]] ||= pr.cat[c]; delete pr.cat[c]; } });
  pr.cats.forEach(c => { const cp = pr.cat[c] || {};
    if (!('goals' in cp || 'prices' in cp || !Object.keys(cp).length)) return;    // 이미 슬라이더 형식
    const goals = cp.goals || gAll, prices = cp.prices || pAll;
    pr.cat[c] = { mood: conv('mood', old['분위기'] || []), party: hasParty(c) && goals.length ? Math.round(avg(goals.map(g => P[g] || 2))) : null,
      price: prices.length ? Math.round(avg(prices)) : null, space: conv('space', old['매장 규모'] || []), crowd: conv('crowd', old['혼잡도'] || []) };
  });
  if (!(pr.v >= 2)) Object.values(pr.cat).forEach(cp => ['space', 'crowd'].forEach(a => { if (cp[a] != null && !('goals' in cp)) cp[a] = Math.min(4, cp[a] * 2); }));
  pr.v = 2; delete pr.tags; delete pr.prices;
  return pr;
}
function fitsOf(p, pr = S.prefs) {           // 이 장소에서 각 기준이 얼마나 맞는지 [[축, 0~1], …] (장르 포함)
  if (!pr.cats.includes(p.category)) return [];
  const cp = catPref(pr, p.category), ax = placeAxes(p);
  const out = axesOf(p.category).map(a => [a, axisFit(a, cp[a], ax[a], p.category)]).filter(([, f]) => f != null);
  if (catCfg(p.category).genre && (cp.genre || []).length) out.push(['genre', ax.genre.some(g => cp.genre.includes(g)) ? 1 : 0]);
  return out;
}
/* ───────── 추천 점수 = 취향 + 거리 + 저장 기반 − 주의 감점 (각 0~1, 가중치는 data/config.json 의 reco · taste.weights) ───────── */
const RC = D.reco;
const weights = () => RC.weights.filter(w => S.saved.size >= w.minSaved).at(-1);           // 저장이 많을수록 실제 행동(저장 기반)을 더 믿음
const meDist = p => { const q = pinPos(p); return q ? dist(ME, q) : Infinity; };
const feats = p => [`c:${p.category}`, ...Object.entries(p.tags).flatMap(([g, a]) => a.map(t => `t:${g}|${t}`))];   // 카테고리 + (그룹|태그)
function tasteScore(p, pr = S.prefs) {       // 카테고리 + 슬라이더 일치도 + 필요한 시설 (정한 항목만 반영)
  const W = TS.weights, parts = fitsOf(p, pr).map(([a, f]) => [W[a], f]), fac = pr.fac || [];
  if (pr.cats.length) parts.push([W.cat, pr.cats.includes(p.category) ? 1 : 0]);
  if (fac.length) parts.push([W.fac, fac.filter(t => (p.tags['시설'] || []).includes(t)).length / fac.length]);
  const w = parts.reduce((n, x) => n + x[0], 0);
  return w ? parts.reduce((n, x) => n + x[0] * x[1], 0) / w : 0;
}
const distScore = (p, c = ME) => { const q = pinPos(p); return q ? Math.max(0, 1 - dist(c, q) / (S.user ? S.prefs.radius : 1000)) : 0; };   // 기준점(c)에 가까울수록 1, 검색 반경 끝에서 0
let PROF = { key: null };
function behaviorProfile() {                 // 저장(1점)·최근 본 장소(0.3점, 오래될수록 감소)를 카테고리·태그별로 합산
  const key = [...S.saved].join() + '|' + S.history.map(h => h.id + ':' + h.at).join();
  if (PROF.key === key) return PROF;
  const B = RC.behavior, m = new Map(), add = (p, w) => { if (p && w) feats(p).forEach(f => m.set(f, (m.get(f) || 0) + w)); };
  S.saved.forEach(id => add(place(id), B.saved));
  S.history.forEach(h => add(place(h.id), B.viewed * 0.5 ** ((Date.now() - h.at) / 864e5 / B.halfLifeDays)));
  const vals = pre => [...m].filter(([k]) => k.startsWith(pre)).map(([, v]) => v).sort((a, b) => b - a);
  return PROF = { key, m, catMax: vals('c:')[0] || 0, tagVals: vals('t:') };
}
function behaviorScore(p) {                  // 내가 저장·조회한 장소들과 카테고리·태그가 얼마나 비슷한지
  const P = behaviorProfile(); if (!P.m.size) return 0;
  const own = feats(p).filter(f => f.startsWith('t:')), top = P.tagVals.slice(0, own.length).reduce((n, v) => n + v, 0);
  const cat = P.catMax ? (P.m.get('c:' + p.category) || 0) / P.catMax : 0;
  const tag = top ? own.reduce((n, f) => n + (P.m.get(f) || 0), 0) / top : 0;
  return (cat + tag) / 2;
}
const riskPenalty = p => Math.min(RC.riskMax, risksOf(p).length * RC.riskEach);
const scoreOf = (p, c = ME) => { if (!personal()) return 0; const w = weights();   // c: 거리 기준점 (홈은 지도 화면 중심, 그 외는 내 위치)
  return w.taste * tasteScore(p) + w.dist * distScore(p, c) + w.behav * behaviorScore(p) - riskPenalty(p); };
const orderText = () => personal() ? '취향·거리 맞춤순' : '가까운 순';
function diversify(list, n) {                // 같은 카테고리가 몰리지 않게: 직전 window곳과 카테고리가 같으면 점수를 penalty만큼 깎고 다시 비교
  const { window: k, penalty } = RC.diversity, pool = list.slice(), out = [];
  while (pool.length && out.length < n) {
    const recent = out.slice(-k).map(o => o.p.category);
    let bi = 0, bv = -Infinity;
    pool.forEach((o, i) => { const v = o.s * (recent.includes(o.p.category) ? 1 - penalty : 1); if (v > bv) { bv = v; bi = i; } });
    out.push(pool.splice(bi, 1)[0]);
  }
  return out;
}
function savedLike(p) {                      // 저장한 장소 중 이 장소와 가장 비슷한 곳 (추천 근거용)
  const own = new Set(feats(p)); let best = null;
  S.saved.forEach(id => { const s = place(id); if (!s || s.id === p.id) return;
    const shared = feats(s).filter(f => f.startsWith('t:') && own.has(f)).map(f => f.split('|')[1]).filter(t => t !== '보통');
    const n = shared.length + (s.category === p.category ? 1 : 0);
    if (shared.length && n >= 2 && (!best || n > best.n)) best = { s, shared, n }; });
  return best;
}

function reasonsOf(p) {                      // 추천 근거
  if (!personal()) return [];
  const pr = S.prefs, c = p.category, cp = catPref(pr, c), ax = placeAxes(p), out = [];
  fitsOf(p).filter(([, f]) => f >= .75).forEach(([a]) => {
    if (a === 'genre') return out.push(`좋아하는 장르 '${ax.genre.filter(g => cp.genre.includes(g))[0]}'예요`);
    if (a === 'clean') return out.push(`청결 기준을 만족해요 (위생 '${(p.tags['위생'] || [])[0]}')`);
    const want = axLabel(a, c, cp[a]);
    if (a === 'party') out.push(`${want === '혼자' ? '혼자' : want + '이'} 가기 좋아요 (${partyText(ax.party)})`);
    else if (a === 'price') out.push(ax.price === cp.price ? `선호 가격대 '${want}'${wa(want)} 일치` : `선호 가격대에 가까워요 (${priceLabel(ax.price, c)})`);
    else out.push(`원하는 ${AX[a].label} '${want}'에 가까워요`);
  });
  const fac = (pr.fac || []).filter(t => (p.tags['시설'] || []).includes(t));
  if (fac.length) out.push(`필요한 시설 ${quote(fac)} 있어요`);
  const q = pinPos(p); if (pr.dist > 0 && q && dist(ME, q) <= pr.dist) out.push(`선호 거리(${distLabel(pr.dist)}) 이내 · 내 위치에서 ${distText(p)}`);
  const like = weights().behav ? savedLike(p) : null;         // 저장 기반 점수가 실제로 반영될 때만 표시
  if (like) out.push(`저장한 '${like.s.name}'${wa(like.s.name)} 비슷해요 (${quote(like.shared.slice(0, 2))})`);
  if (pr.cats.includes(c)) out.push(`선호 카테고리 '${c}'${wa(c)} 일치`);   // 카드에는 첫 줄만 나오므로 구체적인 근거를 앞에
  return out;
}
function risksOf(p, mine = false) {          // 실패 가능성 (mine: 내 기준과 어긋나는 것만 — 카드 한 줄용)
  const out = [], T = p.tags, pr = S.prefs, c = p.category, cp = catPref(pr, c), ax = placeAxes(p), crowd = (T['혼잡도'] || [])[0];
  if (crowd === '혼잡함') out.push(`${p.peak || '피크 시간'}에 혼잡할 가능성이 높아요.`);
  else if (crowd === '보통' && p.peak) out.push(`${p.peak}에는 다소 붐빌 수 있어요.`);
  if (p.floors.length === 1 && p.floors[0] === '지하') out.push('지하 매장이라 찾아가기 어려울 수 있어요.');
  if (!personal()) return mine ? [] : out;
  const gen = out.length;
  fitsOf(p).filter(([, f]) => f < .45).forEach(([a]) => {
    if (a === 'genre') return out.push(`고른 장르(${cp.genre.slice(0, 2).join('·')})와 달라요 (${ax.genre.join('·')}).`);
    if (a === 'clean') return out.push(`청결 기준에는 조금 아쉬울 수 있어요 (위생 '${(p.tags['위생'] || [])[0]}').`);
    const want = axLabel(a, c, cp[a]);
    if (a === 'party') out.push(cp.party > ax.party[1] ? `${want}에게는 좁을 수 있어요 (${partyText(ax.party)}에게 좋아요).` : `${want === '혼자' ? '혼자' : want} 방문보다 ${partyText(ax.party)} 방문에 어울려요.`);
    else if (a === 'price') { if (ax.price > cp.price) out.push(`선호 가격대보다 높은 편이에요 (${priceLabel(ax.price, c)}).`); }
    else out.push(`원하는 ${AX[a].label}${wa(AX[a].label)} 조금 달라요 ('${axLabel(a, c, ax[a])}' 쪽이에요).`);
  });
  const fac = (pr.fac || []).filter(t => T['시설'] && !T['시설'].includes(t));
  if (fac.length) out.push(`필요한 시설 ${quote(fac)} 정보가 없어요.`);
  const q = pinPos(p); if (pr.dist > 0 && q && dist(ME, q) > pr.dist) out.push(`선호 거리(${distLabel(pr.dist)})보다 멀어요 (${distText(p)}).`);
  return mine ? out.slice(gen) : out;
}
const NEXT = { '카페/디저트': ['음식점'], '음식점': ['카페/디저트'], '뷰티/미용': ['카페/디저트', '음식점'], '쇼핑': ['카페/디저트', '음식점'],
  '문화/여가': ['음식점', '카페/디저트'], '편의점/마트': ['카페/디저트'] };
function nextPlaces(p) {                     // 동선 추천: 이 장소 다음에 갈 만한 근처 장소 (최대 2곳)
  const pos = pinPos(p), lim = personal() && S.prefs.dist ? S.prefs.dist : 500, cats = NEXT[p.category] || [];
  const all = STORES.filter(s => s.id !== p.id && cats.includes(s.category)).map(s => { const q = pinPos(s); return { s, d: pos && q ? dist(pos, q) : null }; });
  let near = all.filter(o => o.d !== null && o.d <= lim);
  if (!near.length) near = all.filter(o => o.d === null && o.s.area === p.area);       // 좌표를 아직 모르면 같은 행정동
  const rank = (a, b) => scoreOf(b.s) - scoreOf(a.s) || (a.d ?? 0) - (b.d ?? 0), by = c => near.filter(o => o.s.category === c).sort(rank);
  return cats.length === 1 ? by(cats[0]).slice(0, 2) : cats.map(c => by(c)[0]).filter(Boolean);
}
function explain(p) {
  let reasons = reasonsOf(p);
  if (!reasons.length) reasons = [!S.user ? '로그인하고 취향을 설정하면 일치하는 선호 조건을 알려드려요.'
    : !personal() ? '취향 정보 이용에 동의하면 선호 조건과 일치하는 이유를 알려드려요.'
    : `설정한 취향과 직접 일치하는 항목은 없어요.${pinPos(p) ? ` 내 위치에서 ${distText(p)}로 가까워서 추천했어요.` : ''}`];
  return { reasons, risks: risksOf(p), next: nextPlaces(p) };
}
const li = a => `<ul class="ex">${a.map(x => `<li>${esc(x)}</li>`).join('')}</ul>`;      // 문장에 장소명·태그가 들어가므로 항상 esc
function explainHtml(p) {
  const e = explain(p), walk = d => d === null ? '' : ` · 도보 ${Math.max(1, Math.round(d / 70))}분 (${Math.round(d / 10) * 10}m)`;
  return `<hr><p class="h2">추천 설명</p>
    <div class="box"><p class="lbl">추천 근거</p>${li(e.reasons)}</div>
    <div class="box"><p class="lbl">실패 가능성</p>${e.risks.length ? li(e.risks) : '<p class="sub">눈에 띄는 주의사항은 없어요.</p>'}</div>
    <div class="box"><p class="lbl">동선 추천</p>${e.next.length ? `<p class="sub">이 장소 다음에 이어서 가기 좋은 근처 장소예요.</p>` + e.next.map(({ s, d }) =>
      `<button type="button" class="rt" data-a="place:${s.id}"><span class="nm">${esc(s.name)}</span><span class="sub">${esc(s.category)}${walk(d)}</span></button>`).join('')
      : '<p class="sub">근처에서 이어서 갈 만한 장소를 찾지 못했어요.</p>'}</div>`;
}
function tagsHtml(p) {                       // 내 기준과 맞는 태그는 진하게
  const sel = new Set(personal() ? [...fitsOf(p).filter(([a, f]) => f >= .75 && AXTAG[a]).flatMap(([a]) => p.tags[AXTAG[a]] || []), ...(S.prefs.fac || [])] : []);
  const all = Object.values(p.tags).flat();
  return !all.length ? '' : `<p class="lbl">태그</p><div class="row">${all.map(t => `<span class="badge ${sel.has(t) ? '' : 'tag'}">${esc(t)}</span>`).join('')}</div>`;
}
function cardNote(p) {                       // 카드에는 근거 한 줄(강조) + 내 기준과 어긋나는 점이 있을 때만 한 줄 — 혼잡 시간 같은 일반 주의는 상세에서
  if (!personal()) return '';
  const r = reasonsOf(p)[0], k = risksOf(p, true)[0];
  return r || k ? `<div class="note">${r ? `<div class="sub ok"><i aria-hidden="true">✓</i>${esc(r)}</div>` : ''}${k ? `<div class="sub warn"><i aria-hidden="true">!</i>${esc(k)}</div>` : ''}</div>` : '';
}
