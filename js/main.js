/* js/main.js — 입력 · 폼 제출 · 초기화 */
/* ───────── 입력 · 폼 제출 ───────── */
const setPath = (p, v) => { const k = p.split('.'); k.reduce((o, key, j) => j === k.length - 1 ? (o[key] = v) : o[key], S); };
const syncForm = f => f.querySelectorAll('[data-in]').forEach(i => setPath(i.dataset.in, i.value));   // 자동완성처럼 input 이벤트 없이 채워진 값도 반영
document.addEventListener('input', e => {
  const p = e.target.dataset.in; if (!p) return;
  const k = p.split('.'); setPath(p, e.target.value);
  if (k[0] === 'signup') { if (S.signup.state !== 'busy') S.signup.state = 'idle'; if (k[1] === 'nick') checkNick(); paintSignup(); }
});
const FORM = {
  async login() {
    const L = S.login; if (L.busy) return;
    L.err = {};
    if (!S.loginNick.trim()) L.err.nick = '닉네임을 입력해 주세요.';
    if (!L.pw) L.err.pw = '비밀번호를 입력해 주세요.';
    if (L.err.nick || L.err.pw) return render();
    L.busy = true; render();
    let acct = null, failed = false;
    try { acct = await DB.login(S.loginNick, L.pw); } catch { failed = true; }   // 서버 모드에서 네트워크 오류
    L.busy = false; L.pw = '';
    if (!acct) { L.err.pw = failed ? '서버에 연결하지 못했어요. 잠시 후 다시 시도해 주세요.' : '닉네임 또는 비밀번호가 올바르지 않아요.'; return render(); }
    loginAs(acct);
    const to = S.after || '04', pend = S.pending; S.after = null; S.pending = null;
    if (pend) S.saved.add(pend);
    nav(to); flash(pend ? '로그인했어요. 즐겨찾기에 저장했어요.' : '로그인했어요. 저장한 취향을 불러왔어요.');
  },
  async signup() {
    const g = S.signup;
    if (g.state === 'busy') return;
    const miss = signupMissing(g);
    if (miss.length) {                       // 안내는 버튼 위 '남은 항목' 한 줄만 (빨간색으로 강조) + 첫 번째 빈 칸으로 이동
      const need = $('[data-hint=need]'); if (need) need.classList.add('err');
      const field = { '닉네임': 'signup.nick', '비밀번호': 'signup.pw', '비밀번호 확인': 'signup.pw2' }[miss[0]];
      const el = field && $(`[data-in="${field}"]`);
      if (el) el.focus(); else if (need) need.scrollIntoView({ block: 'center', behavior: 'smooth' });
      return;
    }
    g.state = 'busy'; g.msg = ''; paintSignup();
    const timeout = new Promise((_, no) => setTimeout(() => no(new Error('timeout')), 20000));   // 서버가 응답하지 않아도 '만드는 중…'에 멈추지 않게
    let r; try { r = await Promise.race([DB.signup(g.nick, g.pw), timeout]); } catch (e) { r = e.message === 'timeout' ? { err: 'timeout' } : { err: 'server', msg: e.message }; }
    if (r.err === 'server' && /fetch|network|timed? ?out|abort|load failed/i.test(r.msg || '')) r = { err: 'offline' };   // 연결 문제는 기술 메시지 대신 쉬운 안내로
    if (r.err) {
      g.state = 'fail';
      if (r.err === 'dup') g.chk = { nick: g.nick, status: 'dup' };               // 닉네임 칸 안내도 '이미 사용 중'으로
      g.msg = { dup: '이미 사용 중인 닉네임이에요. 다른 닉네임으로 시도해 주세요.',
        storage: '브라우저 저장소에 저장하지 못했어요. 시크릿 모드나 저장 공간을 확인해 주세요.',
        timeout: '서버가 20초 동안 응답하지 않았어요. 인터넷 연결을 확인하고 다시 시도해 주세요.',
        offline: '서버에 연결하지 못했어요. 인터넷 연결을 확인한 뒤 새로고침해 주세요.',
        db: `서버 DB 설정 때문에 계정을 만들지 못했어요. Supabase SQL Editor에서 supabase/setup.sql 을 다시 실행해 주세요.${r.msg ? ` (${r.msg})` : ''}`,
        confirm: '서버 설정에서 이메일 확인(Confirm email)을 꺼야 가입할 수 있어요. (supabase/README.md 참고)',
        provider: '서버 설정에서 Email 로그인 방식(Enable Email provider)을 켜야 가입할 수 있어요. (supabase/README.md 참고)' }[r.err]
        || `서버에 계정을 만들지 못했어요. 잠시 후 다시 시도해 주세요.${r.msg ? ` (${r.msg})` : ''}`;
      paintSignup(); return;
    }
    Object.assign(S.signup, { nick: '', pw: '', pw2: '', terms: false, priv: false, state: 'idle', msg: '', chk: null });
    S.after = null; S.pending = null;                                              // 가입으로 왔으면 로그인 대기 상태는 버림
    loginAs(r.acct); nav('17'); flash('계정을 만들었어요. 취향 설문을 시작해요.');           // 가입 직후 자동 로그인 → 취향 설문
  },
  search() {
    if (!S.search.query.trim() && !fcount(S.applied)) { S.err = '검색어를 입력하거나 필터로 업종을 골라 주세요.'; return render(); }
    S.err = ''; S.shown.search = 1; render();
  }
};
document.addEventListener('submit', e => e.preventDefault());          // 브라우저 기본 제출은 쓰지 않음
document.addEventListener('keydown', e => {                             // Enter 로 제출 (한글 조합 중 Enter 는 무시)
  if (e.key !== 'Enter' || e.isComposing || !e.target.matches || !e.target.matches('input')) return;
  const f = e.target.closest('form[data-form]'); if (!f) return;
  e.preventDefault(); syncForm(f); FORM[f.dataset.form]?.();
});
document.addEventListener('change', e => { const f = e.target.closest && e.target.closest('form[data-form]'); if (f) { syncForm(f); if (S.screen === '03') { checkNick(); paintSignup(); } } });   // 자동완성으로 채워진 닉네임도 확인

(async () => {                              // (LOCAL) 시연 계정 준비 → 같은 탭에서 로그인 중이었다면 복원 → 첫 렌더
  init(); applyTheme(0);
  $('#content').textContent = '불러오는 중…';
  let acct = null;
  try { await DB.seed(); acct = await Promise.race([DB.restore(), new Promise(ok => setTimeout(() => ok(null), 12000))]); } catch {}   // 서버에 연결하지 못해도 비로그인 상태로 시작
  if (acct) { loginAs(acct); S.screen = '04'; }
  render(true);
  if (DB === OFFLINE) flash('서버에 연결하지 못했어요. 둘러보기·검색은 그대로 쓸 수 있어요.');
})();
