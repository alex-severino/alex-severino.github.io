(() => {
  const $ = (s) => document.querySelector(s);
  const root = document.documentElement;
  const menu = $('#menu-toggle'), nav = $('#nav');
  function menuState(open) {
    nav.classList.toggle('open', open);
    menu.setAttribute('aria-expanded', String(open));
    menu.setAttribute('aria-label', open ? 'Close navigation' : 'Open navigation');
    document.documentElement.classList.toggle('nav-open', open);
  }
  menu.addEventListener('click', () => menuState(menu.getAttribute('aria-expanded') !== 'true'));
  nav.addEventListener('click', (e) => { if (e.target.closest('a')) menuState(false); });
  document.addEventListener('click', (e) => { if (nav.classList.contains('open') && !nav.contains(e.target) && !menu.contains(e.target)) menuState(false); });
  matchMedia('(min-width: 1101px)').addEventListener('change', (m) => { if (m.matches) menuState(false); });
  document.addEventListener('keydown', (e) => { if(e.key === 'Escape' && nav.classList.contains('open')) {menuState(false); menu.focus();} });
  const curated = ['vivian-ai-research','gicleeclub-mcp','digitangels','studiobetonika','notallbeige','artbritannia','alex-severino.github.io','codaisseur-multiplayer-game','alex-severino'];
  const descriptions = {
    'vivian-ai-research':'Experiments in retrieval, citation verification, agent orchestration and evaluation.',
    'gicleeclub-mcp':'Tool interface for print preflight and artwork workflows.',
    'digitangels':'Product and technology consultancy site and selected work.',
    'studiobetonika':'Game development studio and product work.',
    'alex-severino.github.io':'This professional portfolio.',
    'alex-severino':'Profile, career overview and testimonials.'
  };
  const grid = $('#repo-grid'), search = $('#repo-search'), more = $('#repo-more'), count = $('#repo-count'), source = $('#repo-source');
  let repos = Array.isArray(window.repoSnapshot) ? window.repoSnapshot : [], filter = 'all', expanded = false;
  function element(tag, text, cls) {
    const node = document.createElement(tag); if (text) node.textContent = text; if (cls) node.className = cls; return node;
  }
  function repoCard(repo){
    const a = element('a', '', 'repo-card'); a.href = 'https://github.com/alex-severino/' + encodeURIComponent(repo.name); a.target = '_blank'; a.rel = 'noopener noreferrer';
    const h = element('h3', repo.name); const arrow = element('span','','link-arrow link-arrow--ne'); arrow.setAttribute('aria-hidden','true'); h.append(arrow);
    const desc = element('p', repo.description || descriptions[repo.name] || 'Explore the source and repository details.');
    const meta = element('div','','repo-meta');
    meta.append(element('span', repo.language || 'Repository'));
    if (repo.archived) meta.append(element('span','Archived'));
    if (curated.includes(repo.name)) meta.append(element('span','Featured'));
    a.append(h,desc,meta); return a;
  }
  function render(){
    const q = search.value.trim().toLowerCase();
    let filtered = repos.filter(r => (filter === 'all' || curated.includes(r.name)) && (!q || [r.name,r.description,descriptions[r.name],r.language].filter(Boolean).join(' ').toLowerCase().includes(q)));
    filtered.sort((a,b) => {
      const x = curated.indexOf(a.name), y = curated.indexOf(b.name);
      return ((x===-1?999:x)-(y===-1?999:y)) || a.name.localeCompare(b.name);
    });
    const shown = expanded || q ? filtered : filtered.slice(0,9);
    grid.replaceChildren(...shown.map(repoCard));
    if (!shown.length) grid.append(element('p','No matching repositories. Try another search.'));
    count.textContent = 'Showing ' + shown.length + ' of ' + filtered.length + ' repositories';
    more.hidden = Boolean(q) || filtered.length <= 9;
    more.textContent = expanded ? 'Show fewer repositories' : 'Show all ' + filtered.length + ' repositories';
  }
  document.querySelectorAll('[data-filter]').forEach(button => button.addEventListener('click', ()=>{
    filter = button.dataset.filter; expanded = false;
    document.querySelectorAll('[data-filter]').forEach(b=>{b.classList.toggle('selected',b===button);b.setAttribute('aria-pressed', String(b===button));}); render();
  }));
  search.addEventListener('input',render);
  more.addEventListener('click',()=>{expanded=!expanded;render();if(!expanded)grid.scrollIntoView({block:'start'});});
  render();
  async function refresh(){
    try {
      const all=[]; let page=1;
      while(page<=20){
        const response=await fetch('https://api.github.com/users/alex-severino/repos?per_page=100&page='+page+'&sort=updated&type=owner',{headers:{Accept:'application/vnd.github+json'},credentials:'omit'});
        if(!response.ok) throw Error('GitHub API unavailable');
        const items=await response.json(); if(!Array.isArray(items))throw Error('Unexpected response');
        all.push(...items.filter(r=>r.private===false && typeof r.name==='string' && r.owner?.login?.toLowerCase()==='alex-severino').map(r=>({name:r.name,description:r.description,language:r.language,archived:r.archived})));
        if(items.length<100)break;page++;
      }
      if(all.length){repos=all;source.textContent='Live GitHub catalogue';render();}
    } catch { /* Local snapshot remains available when the API is unavailable. */ }
  }
  refresh();
  // Project thumbnails: load and loop only while on screen; posters stay for reduced motion.
  const videos = Array.from(document.querySelectorAll('video[data-src]'));
  const still = window.matchMedia('(prefers-reduced-motion: reduce)');
  if (videos.length && 'IntersectionObserver' in window) {
    const io = new IntersectionObserver((entries) => entries.forEach(({ target: v, isIntersecting }) => {
      if (isIntersecting && !still.matches) {
        if (!v.src) v.src = v.dataset.src;
        const p = v.play(); if (p && p.catch) p.catch(() => {});
      } else if (!v.paused) v.pause();
    }), { rootMargin: '120px 0px', threshold: 0.15 });
    videos.forEach(v => io.observe(v));
  }
  if ('IntersectionObserver' in window) {
    // Vivian thumbnail (ported from the Digitangels site): the V inks in as its colour plates slide into register.
    document.querySelectorAll('.vv').forEach(el => {
      el.classList.add('armed');
      const print = () => { el.classList.remove('is-in'); void el.offsetWidth; el.classList.add('is-in'); };
      new IntersectionObserver(([e]) => {
        el.classList.toggle('is-live', e.isIntersecting);
        if (e.isIntersecting && !el.classList.contains('is-in')) print();
      }, { threshold: 0.2 }).observe(el);
      const card = el.closest('.work-card, .feature');
      if (card) card.addEventListener('pointerenter', print);
    });
    // Lab charts grow once when they come into view.
    document.querySelectorAll('.labs').forEach(el => {
      el.classList.add('armed');
      const o = new IntersectionObserver(([e]) => { if (e.isIntersecting) { el.classList.add('in'); o.disconnect(); } }, { threshold: 0.2 });
      o.observe(el);
    });
  }
})();

// Testimonials: Work / Mentorship links; underline follows the one clicked.
(() => {
  const links = [...document.querySelectorAll('.t-tabs a')];
  links.forEach((a) => a.addEventListener('click', () => links.forEach((l) => l.toggleAttribute('aria-current', l === a))));
})();
