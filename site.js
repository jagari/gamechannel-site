// 다운로드 버튼: 최신 릴리스의 DMG로 바로 연결합니다. 확인에 실패하면 릴리스 페이지 링크가 그대로 쓰입니다.
fetch('https://api.github.com/repos/jagari/gamechannel-releases/releases/latest')
  .then(r => (r.ok ? r.json() : null))
  .then(release => {
    const dmg = release?.assets?.find(a => a.name.endsWith('.dmg'));
    if (!dmg) return;
    document.querySelectorAll('[data-download]').forEach(a => (a.href = dmg.browser_download_url));
    document.querySelector('[data-version]').textContent = release.tag_name.replace(/^v/, '');
  })
  .catch(() => {});

// 실행 단계 체험
const app = document.querySelector('.app');
const play = app.querySelector('[data-play]');
const status = app.querySelector('[data-status]');
const labels = app.querySelectorAll('[data-kicker], [data-recent]');
const steps = [...app.querySelectorAll('[data-step]')];
const plan = [
  ['prepare', 1300, '게임 환경을 확인하고 있습니다.'],
  ['steam', 3600, null],
  ['start', 1700, '게임을 시작했습니다. 창이 뜨기를 기다립니다.'],
  ['run', 0, '게임 창이 떴습니다.'],
];
let timer;

function show(phase, text) {
  app.dataset.phase = phase;
  const now = steps.findIndex(s => s.dataset.step === phase);
  steps.forEach((s, i) => {
    s.classList.toggle('done', i < now);
    s.classList.toggle('now', i === now);
  });
  labels.forEach(l => (l.textContent = now < 0 ? '설치됨' : steps[now].textContent));
  play.textContent = phase === 'idle' ? '플레이' : phase === 'run' ? '중지' : '취소';
  status.textContent = text;
}

function advance(i) {
  const [phase, wait, text] = plan[i];
  show(phase, text ?? 'Steam에 연결하고 있습니다. 보통 10~60초 걸립니다.');
  if (wait) timer = setTimeout(() => advance(i + 1), wait);
}

play.addEventListener('click', () => {
  const phase = app.dataset.phase;
  clearTimeout(timer);
  if (phase === 'idle') advance(0);
  else show('idle', phase === 'run' ? '게임을 종료했습니다.' : '실행을 취소했습니다.');
});

// 명령 복사
const copy = document.querySelector('[data-copy]');
copy.addEventListener('click', async () => {
  try {
    await navigator.clipboard.writeText(document.getElementById('cmd').textContent);
    copy.textContent = '복사했습니다';
  } catch {
    getSelection().selectAllChildren(document.getElementById('cmd'));
    copy.textContent = '⌘C를 누르세요';
  }
  setTimeout(() => (copy.textContent = '복사'), 2000);
});

// 내려가면 부드럽게 나타나기, 실행 예시는 처음 보일 때 한 번 저절로 재생
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const items = document.querySelectorAll('.reveal');
if (calm || !('IntersectionObserver' in window)) {
  items.forEach(el => el.classList.add('in'));
} else {
  const seen = new IntersectionObserver(entries => {
    entries.forEach(e => {
      if (!e.isIntersecting) return;
      e.target.classList.add('in');
      seen.unobserve(e.target);
    });
  }, { rootMargin: '0px 0px -10% 0px' });
  items.forEach(el => seen.observe(el));

  const demo = new IntersectionObserver(entries => {
    if (!entries[0].isIntersecting) return;
    demo.disconnect();
    setTimeout(() => { if (app.dataset.phase === 'idle') advance(0); }, 700);
  }, { threshold: 0.6 });
  demo.observe(app);
}
