// "Meet our team" carousel on the home page.
(() => {
  const carousel = document.getElementById('teamCarousel');
  const track = document.getElementById('teamTrack');
  const statusText = document.getElementById('teamStatus');
  const count = document.getElementById('teamCount');
  const AUTO_MS = 6000;
  let index = 0;
  let paused = false;
  let timer;

  // textContent keeps submitted text from being treated as HTML
  function element(tag, text, className) {
    const node = document.createElement(tag);
    if (text) node.textContent = text;
    if (className) node.className = className;
    return node;
  }

  function social(base, handle) {
    const link = element('a', '@' + handle);
    link.href = base + encodeURIComponent(handle);
    link.target = '_blank';
    link.rel = 'noopener noreferrer';
    return link;
  }

  function card(profile) {
    const article = element('article', '', 'team-card');
    const photo = element('img');
    photo.src = 'https://drive.google.com/thumbnail?id=' + encodeURIComponent(profile.photoId) + '&sz=w1000';
    photo.alt = profile.name;
    photo.referrerPolicy = 'no-referrer';

    const body = element('tbody');
    const rows = [
      ['Name', profile.name],
      ['Instagram', profile.instagram && social('https://www.instagram.com/', profile.instagram)],
      ['TikTok', profile.tiktok && social('https://www.tiktok.com/@', profile.tiktok)],
      ['Make', profile.make],
      ['Model', profile.model],
      ['Year', profile.year],
      ['Engine size', profile.engine],
      ['About me', profile.intro]
    ];
    rows.filter(([, value]) => value).forEach(([label, value]) => {
      const row = element('tr');
      const heading = element('th', label);
      heading.scope = 'row';
      const cell = element('td');
      cell.append(value);
      row.append(heading, cell);
      body.append(row);
    });
    const table = element('table');
    table.append(body);
    article.append(photo, table);
    return article;
  }

  function showCount() {
    count.textContent = (index + 1) + ' / ' + track.children.length;
  }

  function go(next) {
    const total = track.children.length;
    index = (next + total) % total;
    track.scrollTo({ left: index * track.clientWidth });
    showCount();
  }

  function restart() {
    clearInterval(timer);
    if (track.children.length < 2 || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    timer = setInterval(() => {
      if (!paused && !document.hidden) go(index + 1);
    }, AUTO_MS);
  }

  document.getElementById('teamPrev').addEventListener('click', () => { go(index - 1); restart(); });
  document.getElementById('teamNext').addEventListener('click', () => { go(index + 1); restart(); });

  // Keeps the counter right when someone swipes.
  track.addEventListener('scroll', () => {
    clearTimeout(track.settle);
    track.settle = setTimeout(() => {
      index = Math.round(track.scrollLeft / track.clientWidth);
      showCount();
    }, 100);
  });

  for (const [type, value] of [['mouseenter', true], ['mouseleave', false], ['focusin', true], ['focusout', false]]) {
    carousel.addEventListener(type, () => { paused = value; });
  }
  track.addEventListener('touchstart', () => clearInterval(timer), { passive: true });
  track.addEventListener('touchend', restart);
  window.addEventListener('resize', () => track.scrollTo({ left: index * track.clientWidth, behavior: 'instant' }));

  async function load() {
    if (!ADMIN_PROFILES_URL) {
      statusText.textContent = 'Team profiles coming soon.';
      return;
    }
    try {
      const response = await fetch(ADMIN_PROFILES_URL, {
        method: 'POST',
        headers: { 'Content-Type': 'text/plain;charset=utf-8' },
        body: JSON.stringify({ action: 'list' })
      });
      const result = await response.json();
      if (result.status !== 'success') throw new Error(result.message);
      if (!result.profiles.length) {
        statusText.textContent = 'Team profiles coming soon.';
        return;
      }
      statusText.textContent = '';
      track.replaceChildren(...result.profiles.map(card));
      carousel.hidden = false;
      carousel.classList.toggle('single', result.profiles.length < 2);
      showCount();
      restart();
    } catch (error) {
      console.error(error);
      statusText.textContent = 'Team profiles could not be loaded. Please try again later.';
    }
  }

  load();
})();
