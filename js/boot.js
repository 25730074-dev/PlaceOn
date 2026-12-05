/* js/boot.js — JSON(data/)을 먼저 불러온 뒤 JS를 순서대로 로드 (전역 변수 공유하는 일반 스크립트) */
const V = '27';                              // 파일을 고친 뒤 브라우저 캐시를 갱신하려면 이 값만 올리세요 (index.html 의 ?v= 도 같이)
const JS = ['data', 'store', 'reco', 'ui', 'pages', 'render', 'home', 'actions', 'settings', 'main'];
const SUPABASE_SDK = 'https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.49.4/dist/umd/supabase.min.js';   // config.json 에 supabase 키가 있을 때만 로드
const loadJS = src => new Promise((ok, no) => { const s = document.createElement('script'); s.src = src; s.onload = ok; s.onerror = no; document.body.append(s); });
(async () => {
  const get = u => fetch(u + '?v=' + V).then(r => { if (!r.ok) throw new Error(u); return r.json(); });
  [window.APP_CONFIG, window.APP_STORES, window.APP_TAGS] = await Promise.all(['config', 'stores', 'place_tags'].map(n => get('data/' + n + '.json')));
  const sb = window.APP_CONFIG.supabase || {};
  if (sb.url && sb.anonKey) await loadJS(SUPABASE_SDK).catch(() => {});   // 못 받아도 앱은 실행 (로그인·가입만 '서버 연결 실패' 안내)
  for (const f of JS) await loadJS('js/' + f + '.js?v=' + V);
})().catch(e => {
  const c = document.getElementById('content');
  c.innerHTML = '<div style="padding:40px 24px;text-align:center;line-height:1.6"><p style="font-weight:700;margin-bottom:8px">앱을 불러오지 못했어요</p><p style="color:#777;font-size:14px;margin-bottom:20px">'
    + (location.protocol === 'file:' ? '파일을 직접 열면 동작하지 않아요. Live Server 또는 Pages 주소로 열어 주세요.' : '인터넷 연결을 확인한 뒤 다시 시도해 주세요.')
    + '</p><button type="button" onclick="location.reload()" style="padding:10px 22px;border-radius:10px;border:1px solid #ccc;background:#fff;font-size:14px">다시 시도</button></div>';
  console.error(e);
});
