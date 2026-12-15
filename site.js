// 공통: 다운로드 버튼을 최신 릴리스 DMG로, 버전 표시, 헤더 경계선, 부드럽게 나타나기
const RELEASES = 'https://api.github.com/repos/jagari/gamechannel-releases/releases';

fetch(RELEASES + '/latest')
  .then(r => (r.ok ? r.json() : null))
  .then(release => {
    const dmg = release?.assets?.find(a => a.name.endsWith('.dmg'));
    if (!dmg) return;
    document.querySelectorAll('[data-download]').forEach(a => (a.href = dmg.browser_download_url));
    document.querySelectorAll('[data-version]').forEach(v => (v.textContent = release.tag_name.replace(/^v/, '')));
  })
  .catch(() => {});

const header = document.querySelector('.top');
const onScroll = () => header.classList.toggle('scrolled', scrollY > 8);
addEventListener('scroll', onScroll, { passive: true });
onScroll();

const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
function reveal(root = document) {
  const items = root.querySelectorAll('.reveal:not(.in)');
  if (calm || !('IntersectionObserver' in window)) { items.forEach(el => el.classList.add('in')); return; }
  const seen = new IntersectionObserver(entries => entries.forEach(e => {
    if (!e.isIntersecting) return;
    e.target.classList.add('in');
    seen.unobserve(e.target);
  }), { rootMargin: '0px 0px -8% 0px' });
  items.forEach(el => seen.observe(el));
}
reveal();

// 명령 복사
const copy = document.querySelector('[data-copy]');
copy?.addEventListener('click', async () => {
  const cmd = document.getElementById('cmd');
  try {
    await navigator.clipboard.writeText(cmd.textContent);
    copy.textContent = '복사했습니다';
  } catch {
    getSelection().selectAllChildren(cmd);
    copy.textContent = '⌘C를 누르세요';
  }
  setTimeout(() => (copy.textContent = '복사'), 2000);
});

// 게임 기록 (data/games.json)
const STATUS = {
  play: '플레이 확인',
  menu: '메뉴까지 확인',
  issue: '문제 있음',
  fail: '실행 안 됨',
};
const esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const day = d => d.replace(/^(\d{4})-(\d\d)-(\d\d)$/, (_, y, m, dd) => `${y}. ${+m}. ${+dd}.`);
const games = fetch('data/games.json').then(r => r.json());

function card(g) {
  return `<a class="game-card" href="compatibility.html#${esc(g.id)}">
    <div class="img"><img src="${esc(g.shot)}" alt="${esc(g.title)} 플레이 화면" loading="lazy"><span class="badge ${esc(g.status)}">${STATUS[g.status]}</span></div>
    <div class="body"><b>${esc(g.title)}</b><small>${esc(String(g.graphics).split(' · ')[0])} · ${day(g.date)}</small></div>
  </a>`;
}

// 크게 보기: 카드를 누르면 사진을 화면 가득, 좌우로 넘기기
let box;
function viewer(list, start) {
  let i = start;
  if (!box) {
    box = document.createElement('dialog');
    box.className = 'viewer';
    box.setAttribute('aria-label', '게임 화면 크게 보기');
    box.innerHTML = `<figure><img alt=""><figcaption><b></b><span class="badge"></span><small></small><a>기록 보기 →</a></figcaption></figure>
      <button class="vbtn prev" type="button" aria-label="이전">‹</button><button class="vbtn next" type="button" aria-label="다음">›</button>
      <button class="close" type="button" aria-label="닫기">✕</button>`;
    document.body.append(box);
    box.addEventListener('click', e => { if (e.target === box) box.close(); });
    box.querySelector('.close').addEventListener('click', () => box.close());
    let x0 = null;
    box.addEventListener('touchstart', e => (x0 = e.touches[0].clientX), { passive: true });
    box.addEventListener('touchend', e => {
      if (x0 === null) return;
      const dx = e.changedTouches[0].clientX - x0; x0 = null;
      if (Math.abs(dx) > 40) box.step(dx < 0 ? 1 : -1);
    });
    box.addEventListener('keydown', e => {
      if (e.key === 'ArrowRight') box.step(1);
      if (e.key === 'ArrowLeft') box.step(-1);
    });
  }
  const show = () => {
    const g = list[i];
    const img = box.querySelector('img');
    img.src = g.shot; img.alt = `${g.title} 실제 실행 화면`;
    box.querySelector('b').textContent = g.title;
    const badge = box.querySelector('.badge');
    badge.className = `badge ${g.status}`; badge.textContent = STATUS[g.status];
    box.querySelector('small').textContent = `${g.graphics} · ${day(g.date)}`;
    box.querySelector('figcaption a').href = `compatibility.html#${g.id}`;
  };
  box.step = d => { i = (i + d + list.length) % list.length; show(); };
  box.querySelector('.prev').onclick = () => box.step(-1);
  box.querySelector('.next').onclick = () => box.step(1);
  show();
  box.showModal();
}

const tested = document.querySelector('[data-tested]');
if (tested) {
  games.then(data => {
    const list = data.games.filter(g => g.featured && g.shot).slice(0, 8);
    tested.innerHTML = list.map(card).join('');
    tested.querySelectorAll('.game-card').forEach((a, i) => a.addEventListener('click', e => {
      if (e.metaKey || e.ctrlKey || e.shiftKey || !window.HTMLDialogElement) return;
      e.preventDefault();
      viewer(list, i);
    }));
  }).catch(() => { tested.innerHTML = '<p class="empty">기록을 불러오지 못했습니다. <a href="compatibility.html">호환성 페이지</a>에서 확인하세요.</p>'; });
}

function record(g) {
  return `<article class="record" id="${esc(g.id)}">
    ${g.shot ? `<div class="img"><img src="${esc(g.shot)}" alt="${esc(g.title)} 플레이 화면" loading="lazy"></div>` : `<div class="img none">찍을 화면이 없음</div>`}
    <div class="body">
      <div class="title"><h3>${esc(g.title)}</h3><span class="badge ${esc(g.status)}">${STATUS[g.status]}</span></div>
      <dl>
        <div><dt>그래픽</dt><dd>${esc(g.graphics)}</dd></div>
        <div><dt>변환</dt><dd>${esc(g.backend)}</dd></div>
        <div><dt>게임</dt><dd>${esc(g.arch)}</dd></div>
        ${g.fps ? `<div><dt>FPS</dt><dd>${esc(g.fps)}</dd></div>` : ''}
        <div><dt>확인</dt><dd>${day(g.date)} · 앱 ${esc(g.app)}</dd></div>
      </dl>
      <p>${esc(g.summary)}</p>
      <p class="scope">해 본 것: ${esc(g.scope)}</p>
    </div>
  </article>`;
}

const records = document.querySelector('[data-records]');
if (records) {
  const search = document.querySelector('[data-search]');
  const chips = [...document.querySelectorAll('[data-filter]')];
  const count = document.querySelector('[data-count]');
  let filter = 'all';
  games.then(data => {
    document.querySelectorAll('[data-machine]').forEach(el => (el.textContent = data.machine));
    document.querySelectorAll('[data-updated]').forEach(el => (el.textContent = day(data.updated)));
    const draw = () => {
      const q = search.value.trim().toLowerCase();
      const list = data.games
        .filter(g => filter === 'all' || g.status === filter)
        .filter(g => !q || (g.title + ' ' + (g.aka ?? '')).toLowerCase().includes(q))
        .sort((a, b) => a.title.localeCompare(b.title, 'ko'));
      records.innerHTML = list.length ? list.map(record).join('') : '<p class="empty">찾는 게임이 아직 없습니다. 아래에서 알려 주세요.</p>';
      count.textContent = `${list.length}개 / 전체 ${data.games.length}개`;
      chips.forEach(c => c.setAttribute('aria-pressed', c.dataset.filter === filter));
    };
    search.addEventListener('input', draw);
    chips.forEach(c => c.addEventListener('click', () => { filter = c.dataset.filter; draw(); }));
    draw();
    if (location.hash) document.getElementById(location.hash.slice(1))?.scrollIntoView();
  }).catch(() => { records.innerHTML = '<p class="empty">기록을 불러오지 못했습니다. 잠시 뒤 다시 열어 주세요.</p>'; });
}

// 업데이트 내역 (GitHub 릴리스)
function notes(md) {
  const out = [];
  let list = false;
  const inline = s => esc(s)
    .replace(/`([^`]+)`/g, '<code>$1</code>')
    .replace(/\*\*([^*]+)\*\*/g, '<b>$1</b>')
    .replace(/\[([^\]]+)\]\((https:\/\/[^)\s]+)\)/g, '<a href="$2">$1</a>');
  for (const raw of md.split(/\r?\n/)) {
    const line = raw.trim();
    const item = line.match(/^[-*] (.*)/);
    if (!item && list) { out.push('</ul>'); list = false; }
    if (!line) continue;
    if (item) { if (!list) { out.push('<ul>'); list = true; } out.push(`<li>${inline(item[1])}</li>`); }
    else if (/^#{1,6} /.test(line)) out.push(`<h4>${inline(line.replace(/^#+ /, ''))}</h4>`);
    else out.push(`<p>${inline(line)}</p>`);
  }
  if (list) out.push('</ul>');
  return out.join('');
}

const releases = document.querySelector('[data-releases]');
if (releases) {
  fetch(RELEASES + '?per_page=30')
    .then(r => (r.ok ? r.json() : Promise.reject()))
    .then(list => {
      const shown = list.filter(r => !r.draft && !r.prerelease);
      releases.innerHTML = shown.map((r, i) => {
        const dmg = r.assets.find(a => a.name.endsWith('.dmg'));
        return `<article class="release reveal">
          <div class="ver"><b>${esc(r.tag_name.replace(/^v/, ''))}</b><small>${day(r.published_at.slice(0, 10))}</small>${i === 0 ? '<span class="badge play">최신</span>' : ''}</div>
          <div class="notes">${notes(r.body || '')}${dmg ? `<p class="dl"><a href="${esc(dmg.browser_download_url)}">${esc(dmg.name)} 받기</a></p>` : ''}</div>
        </article>`;
      }).join('');
      reveal(releases);
    })
    .catch(() => { releases.innerHTML = '<p class="empty">내역을 불러오지 못했습니다. <a href="https://github.com/jagari/gamechannel-releases/releases">GitHub에서 보기</a></p>'; });
}
