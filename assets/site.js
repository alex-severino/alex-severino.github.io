(() => {
  'use strict';
  const root = document.documentElement;
  const $ = (s, c = document) => c.querySelector(s);
  const $$ = (s, c = document) => Array.from(c.querySelectorAll(s));
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const fine = matchMedia('(hover: hover) and (pointer: fine)').matches;
  let paused = false;
  try { paused = localStorage.getItem('portfolio-motion') === 'off'; } catch (e) {}

  /* ---------- intro curtain ---------- */
  let seen = false;
  try { seen = sessionStorage.getItem('portfolio-intro') === '1'; } catch (e) {}
  const ready = () => {
    root.classList.add('ready');
    setTimeout(() => root.classList.add('intro-done'), 1200);
    try { sessionStorage.setItem('portfolio-intro', '1'); } catch (e) {}
  };
  if (reduce || seen) {
    root.classList.add('intro-done');
    requestAnimationFrame(() => requestAnimationFrame(() => root.classList.add('ready')));
  } else {
    const t0 = performance.now();
    const fonts = document.fonts && document.fonts.ready ? document.fonts.ready : Promise.resolve();
    Promise.race([fonts, new Promise(r => setTimeout(r, 1800))])
      .then(() => setTimeout(ready, Math.max(0, 1150 - (performance.now() - t0))));
  }

  /* ---------- clock ---------- */
  const clock = $('#clock');
  if (clock) {
    const f = new Intl.DateTimeFormat('en-GB', { timeZone: 'Europe/London', hour: '2-digit', minute: '2-digit' });
    const tick = () => { clock.textContent = f.format(new Date()); };
    tick(); setInterval(tick, 20000);
  }

  /* ---------- nav ---------- */
  const nav = $('#nav'), menu = $('#nav-menu'), links = $('#nav-links');
  const setMenu = open => {
    nav.classList.toggle('open', open);
    menu.setAttribute('aria-expanded', String(open));
    $('.sr', menu).textContent = open ? 'Close menu' : 'Menu';
    document.body.style.overflow = open ? 'hidden' : '';
  };
  menu.addEventListener('click', () => setMenu(!nav.classList.contains('open')));
  links.addEventListener('click', e => { if (e.target.closest('a')) setMenu(false); });
  addEventListener('keydown', e => {
    if (e.key === 'Escape' && nav.classList.contains('open')) { setMenu(false); menu.focus(); }
  });
  addEventListener('resize', () => { if (innerWidth > 980 && nav.classList.contains('open')) setMenu(false); });

  const navLinks = new Map($$('.nav-links a[href^="#"]').map(a => [a.getAttribute('href').slice(1), a]));
  const sectionIO = new IntersectionObserver(entries => {
    entries.forEach(en => {
      if (!en.isIntersecting) return;
      navLinks.forEach(a => a.classList.remove('active'));
      const a = navLinks.get(en.target.id);
      if (a) a.classList.add('active');
    });
  }, { rootMargin: '-45% 0px -50% 0px' });
  $$('main > section[id]').forEach(s => sectionIO.observe(s));

  /* ---------- motion switch ---------- */
  const mt = $('#motion-toggle');
  const setPaused = v => {
    paused = v;
    root.classList.toggle('paused', v);
    mt.setAttribute('aria-pressed', String(v));
    const label = v ? 'Play animations' : 'Pause animations';
    mt.setAttribute('aria-label', label); mt.title = label;
    try { localStorage.setItem('portfolio-motion', v ? 'off' : 'on'); } catch (e) {}
    syncVideos();
  };
  mt.addEventListener('click', () => setPaused(!paused));

  /* ---------- videos: load and play only when visible ---------- */
  const videos = $$('video[data-src]');
  const visible = new Set();
  function syncVideos() {
    videos.forEach(v => {
      const card = v.closest('.project');
      const on = !paused && !reduce && !document.hidden && visible.has(v) && !(card && card.classList.contains('covered'));
      if (on) {
        if (!v.getAttribute('src')) v.src = v.dataset.src;
        v.muted = true;
        const p = v.play(); if (p && p.catch) p.catch(() => {});
      } else if (!v.paused) v.pause();
    });
  }
  const videoIO = new IntersectionObserver(entries => {
    entries.forEach(e => (e.isIntersecting ? visible.add(e.target) : visible.delete(e.target)));
    syncVideos();
  }, { rootMargin: '150px 0px' });
  videos.forEach(v => videoIO.observe(v));
  document.addEventListener('visibilitychange', syncVideos);
  setPaused(paused);

  /* ---------- reveals ---------- */
  const revealIO = new IntersectionObserver(entries => {
    entries.forEach(en => {
      if (!en.isIntersecting) return;
      en.target.classList.add('in');
      revealIO.unobserve(en.target);
    });
  }, { rootMargin: '0px 0px -8% 0px', threshold: 0.06 });
  $$('[data-reveal]').forEach(el => {
    const sibs = Array.from(el.parentElement.children).filter(c => c.hasAttribute('data-reveal'));
    el.style.setProperty('--d', (Math.min(sibs.indexOf(el), 6) * 0.08).toFixed(2) + 's');
    if (reduce) el.classList.add('in'); else revealIO.observe(el);
  });

  /* ---------- counters ---------- */
  const countIO = new IntersectionObserver(entries => {
    entries.forEach(en => {
      if (!en.isIntersecting) return;
      countIO.unobserve(en.target);
      const el = en.target, end = Number(el.dataset.count), t0 = performance.now(), dur = 1500;
      const step = t => {
        const k = clamp((t - t0) / dur, 0, 1);
        el.textContent = String(Math.round(end * (1 - Math.pow(1 - k, 3))));
        if (k < 1) requestAnimationFrame(step);
      };
      el.textContent = '0';
      requestAnimationFrame(step);
    });
  }, { threshold: 0.6 });
  if (!reduce) $$('[data-count]').forEach(el => countIO.observe(el));

  /* ---------- statement: words light up with scroll ---------- */
  const statement = $('.statement[data-words]');
  let words = [];
  if (statement) {
    const text = statement.textContent.trim().split(/\s+/);
    statement.textContent = '';
    text.forEach((w, i) => {
      const s = document.createElement('span');
      s.className = 'w'; s.textContent = w;
      statement.append(s, i < text.length - 1 ? ' ' : '');
    });
    words = $$('.w', statement);
  }
  const lightWords = () => {
    if (!words.length) return;
    const r = statement.getBoundingClientRect(), vh = innerHeight;
    const p = clamp((vh * 0.82 - r.top) / (r.height + vh * 0.3), 0, 1);
    const n = reduce ? words.length : Math.round(p * words.length);
    words.forEach((w, i) => w.classList.toggle('on', i < n));
  };

  /* ---------- stacked project cards ---------- */
  const projects = $$('.project');
  const coverCheck = () => {
    let changed = false;
    projects.forEach((p, i) => {
      const next = projects[i + 1];
      const covered = !!next && innerWidth > 980 && next.getBoundingClientRect().top < p.getBoundingClientRect().top + 140;
      if (p.classList.contains('covered') !== covered) { p.classList.toggle('covered', covered); changed = true; }
    });
    if (changed) syncVideos();
  };

  /* ---------- scroll loop ---------- */
  const progress = $('.progress'), hero = $('.hero');
  let lastY = scrollY, ticking = false;
  const onScroll = () => {
    ticking = false;
    const y = scrollY, max = document.documentElement.scrollHeight - innerHeight;
    progress.style.setProperty('--p', max > 0 ? (y / max).toFixed(4) : '0');
    if (!nav.classList.contains('open')) nav.classList.toggle('hide', y > lastY + 2 && y > 420);
    if (y < lastY - 2) nav.classList.remove('hide');
    lastY = y;
    if (!reduce && y < innerHeight * 1.3) hero.style.setProperty('--hs', y.toFixed(0));
    lightWords();
    coverCheck();
  };
  addEventListener('scroll', () => { if (!ticking) { ticking = true; requestAnimationFrame(onScroll); } }, { passive: true });
  addEventListener('resize', onScroll);
  onScroll();

  /* ---------- pointer toys (mouse only) ---------- */
  if (fine && !reduce) {
    // cursor bubble over project media
    const cur = $('.cursor'), label = $('.cursor-label');
    let x = -200, y = -200, tx = -200, ty = -200, raf = 0, first = true;
    const loop = () => {
      x += (tx - x) * 0.22; y += (ty - y) * 0.22;
      cur.style.setProperty('--cx', x.toFixed(1) + 'px');
      cur.style.setProperty('--cy', y.toFixed(1) + 'px');
      raf = Math.abs(tx - x) + Math.abs(ty - y) > 0.4 ? requestAnimationFrame(loop) : 0;
    };
    addEventListener('pointermove', e => {
      tx = e.clientX; ty = e.clientY;
      if (first) { x = tx; y = ty; first = false; }
      if (!raf) raf = requestAnimationFrame(loop);
    }, { passive: true });
    $$('[data-cursor]').forEach(el => {
      el.addEventListener('pointerenter', () => { label.textContent = el.dataset.cursor; cur.classList.add('on'); });
      el.addEventListener('pointerleave', () => cur.classList.remove('on'));
    });

    // magnetic buttons
    $$('.magnetic').forEach(el => {
      el.addEventListener('pointermove', e => {
        if (paused) return;
        const r = el.getBoundingClientRect();
        const dx = e.clientX - (r.left + r.width / 2), dy = e.clientY - (r.top + r.height / 2);
        el.style.transform = `translate(${(dx * 0.16).toFixed(1)}px, ${(dy * 0.3).toFixed(1)}px)`;
      });
      el.addEventListener('pointerleave', () => { el.style.transform = ''; });
    });

    // hero depth
    const img = $('.hero-portrait img'), stickers = $$('.sticker');
    hero.addEventListener('pointermove', e => {
      if (paused) return;
      const r = hero.getBoundingClientRect();
      const mx = (e.clientX - r.left) / r.width - 0.5, my = (e.clientY - r.top) / r.height - 0.5;
      img.style.setProperty('--px', (mx * -16).toFixed(1) + 'px');
      img.style.setProperty('--py', (my * -8).toFixed(1) + 'px');
      stickers.forEach((s, i) => {
        const k = (i % 2 ? 1 : -1) * (16 + i * 7);
        s.style.setProperty('--sx', (mx * k).toFixed(1) + 'px');
        s.style.setProperty('--sy', (my * k).toFixed(1) + 'px');
      });
    });
  }

  /* ---------- repository catalogue ---------- */
  const featured = ['vivian-ai-research', 'gicleeclub-mcp', 'digitangels', 'studiobetonika', 'alex-severino.github.io', 'notallbeige', 'artbritannia', 'codaisseur-multiplayer-game', 'alex-severino'];
  const blurbs = {
    'vivian-ai-research': 'Experiments in retrieval, citation verification, agent orchestration and evaluation.',
    'gicleeclub-mcp': 'MCP server and tests for print preflight and artwork tools.',
    'digitangels': 'Brand, design and digital product consultancy site and selected work.',
    'studiobetonika': 'Game studio site and product work behind Dvor.',
    'alex-severino.github.io': 'This portfolio.',
    'alex-severino': 'GitHub profile, career overview and testimonials.',
    'codaisseur-multiplayer-game': 'Real-time multiplayer game from the Codaisseur programme.'
  };
  const langColour = { TypeScript: '#3178C6', JavaScript: '#E8C33A', HTML: '#E44D26', CSS: '#663399', Python: '#3572A5', 'C#': '#178600', Swift: '#F05138', Vue: '#41B883' };
  let repos = [
    'alex-severino.github.io', 'vivian-ai-research', 'gicleeclub-mcp', 'notallbeige', 'alex-severino', 'codaisseur-multiplayer-game', 'artbritannia', 'studiobetonika', 'digitangels', 'giclee2', 'posteress2', 'giclee1', 'Y',
    'angular-http', 'angular-reactive-form', 'angular-template-form', 'angular-observables-operators-subjects', 'angular-routing', 'angular-services-2', 'angular-services-1', 'angular-directives-app', 'supermarket-app', 'tour-of-heroes',
    '7Lab-assignment-angular', 'first-react-native', 'to-do-list-angular', 'reyen-court-client', 'reynen-court-server', 'airbnb-clone-client', 'airbnb-clone-server', 'FJ-Client', 'FJ-Data-Fetching', 'game-server', 'game-client', 'FJ-Server',
    'tickets-client', 'tickets-server', 'ebay-clone', 'typescript-api', 'twit', 'typescript-test', 'spotify-api', 'playlists-api', 'events-app', 'customer-api', 'dog-quiz', 'real-estate-api', 'homework-computers', 'photo-album',
    'pizza-store-react-redux', 'redux-test', 'dogslist', 'scoreboard', 'my-first-react-app', 'ib-week1-mishmash-homework', 'farm', 'BB-HM', 'flashcard-app', 'todo-app', 'museum-app'
  ].map(name => ({ name, description: '', language: '', archived: false }));

  const grid = $('#repo-grid'), search = $('#repo-search'), more = $('#repo-more'), count = $('#repo-count');
  let filter = 'featured', expanded = false;
  const el = (tag, cls, text) => { const n = document.createElement(tag); if (cls) n.className = cls; if (text) n.textContent = text; return n; };
  const card = repo => {
    const a = el('a', 'repo-card');
    a.href = 'https://github.com/alex-severino/' + encodeURIComponent(repo.name);
    a.target = '_blank'; a.rel = 'noopener';
    const h = el('h3', '', repo.name), arrow = el('span', '', '↗');
    arrow.setAttribute('aria-hidden', 'true'); h.append(arrow);
    const meta = el('div', 'repo-meta');
    if (repo.language) {
      const lang = el('span', '', repo.language), dot = el('i');
      dot.style.cssText = `width:8px;height:8px;border-radius:50%;background:${langColour[repo.language] || '#8E8592'}`;
      lang.prepend(dot); meta.append(lang);
    }
    if (featured.includes(repo.name)) meta.append(el('span', 'feat', 'Featured'));
    if (repo.archived) meta.append(el('span', '', 'Archived'));
    a.append(h, el('p', '', repo.description || blurbs[repo.name] || 'Explore the source on GitHub.'), meta);
    return a;
  };
  const render = () => {
    const q = search.value.trim().toLowerCase();
    const list = repos
      .filter(r => (filter === 'all' || featured.includes(r.name)) &&
        (!q || [r.name, r.description, blurbs[r.name], r.language].filter(Boolean).join(' ').toLowerCase().includes(q)))
      .sort((a, b) => {
        const x = featured.indexOf(a.name), y = featured.indexOf(b.name);
        return ((x < 0 ? 999 : x) - (y < 0 ? 999 : y)) || a.name.localeCompare(b.name);
      });
    const shown = expanded || q || filter === 'featured' ? list : list.slice(0, 12);
    grid.replaceChildren(...shown.map(card));
    if (!shown.length) grid.append(el('p', 'repo-empty', 'No matching repositories. Try another search.'));
    count.textContent = `${shown.length} of ${list.length} shown`;
    more.hidden = filter === 'featured' || Boolean(q) || list.length <= 12;
    more.textContent = expanded ? 'Show fewer' : `Show all ${list.length}`;
  };
  $$('[data-filter]').forEach(b => b.addEventListener('click', () => {
    filter = b.dataset.filter; expanded = false;
    $$('[data-filter]').forEach(x => { x.classList.toggle('is-on', x === b); x.setAttribute('aria-pressed', String(x === b)); });
    render();
  }));
  search.addEventListener('input', () => {
    if (search.value.trim() && filter === 'featured') $('[data-filter="all"]').click(); else render();
  });
  more.addEventListener('click', () => { expanded = !expanded; render(); if (!expanded) grid.scrollIntoView({ block: 'start' }); });
  render();

  (async () => {
    try {
      const all = [];
      for (let page = 1; page <= 10; page++) {
        const res = await fetch(`https://api.github.com/users/alex-severino/repos?per_page=100&page=${page}&sort=updated&type=owner`, { headers: { Accept: 'application/vnd.github+json' }, credentials: 'omit' });
        if (!res.ok) throw new Error('GitHub API unavailable');
        const items = await res.json();
        if (!Array.isArray(items)) throw new Error('Unexpected response');
        all.push(...items.filter(r => r && r.private === false).map(r => ({ name: r.name, description: r.description || '', language: r.language || '', archived: !!r.archived })));
        if (items.length < 100) break;
      }
      if (all.length) { repos = all; render(); }
    } catch (e) { /* the committed list above stays in place */ }
  })();
})();
