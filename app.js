(() => {
  const { SITE, ADS, CATEGORIES } = window;
  ADS.sort((a, b) => CATEGORIES.indexOf(a.cat) - CATEGORIES.indexOf(b.cat));
  const $ = s => document.querySelector(s);
  const thumb = ad => `assets/thumbs/${ad.id}.jpg`;
  const embed = (id, title) => `<iframe src="https://drive.google.com/file/d/${id}/preview" title="${title}" allow="autoplay; fullscreen" allowfullscreen></iframe>`;
  const caption = ad => `<span class="cap"><b>${ad.title}</b>${ad.style}</span>`;
  const press = (group, on) => group.querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', b === on));

  $('#yr').textContent = new Date().getFullYear();
  $('#adCount').textContent = ADS.length;
  $('#hookCount').textContent = ADS.reduce((n, ad) => n + ad.hooks.length, 0);
  const words = ['3D animation', 'AI drama', 'Talking heads', 'Podcast ads', 'Skeletons', 'Pencil sketch', 'UGC style', 'Talking products'];
  $('#marquee').innerHTML = [...words, ...words, ...words, ...words].map(w => `<span>${w}</span>`).join('');

  $('#themeBtn').onclick = () => {
    const root = document.documentElement;
    root.dataset.theme = root.dataset.theme === 'light' ? 'dark' : 'light';
    try { localStorage.setItem('theme', root.dataset.theme); } catch (e) {}
  };

  // Featured ad: cover first, player on click
  const star = ADS.find(ad => ad.id === SITE.featured) || ADS[0];
  $('#featured').innerHTML = `<button aria-label="Play ${star.title}"><img src="${thumb(star)}" alt=""><span class="play"></span></button>`;
  $('#featured button').onclick = () => { $('#featured').innerHTML = embed(star.hooks[star.start], star.title); };

  // Player with hook switcher
  const modal = $('#modal');
  function show(ad, i) {
    $('#mFrame').innerHTML = embed(ad.hooks[i], ad.title);
    $('#mDrive').href = `https://drive.google.com/file/d/${ad.hooks[i]}/view`;
    press($('#mHooks'), $('#mHooks').children[i]);
  }
  function open(ad) {
    $('#mTitle').textContent = ad.title;
    $('#mCat').textContent = `${ad.cat} · ${ad.style}`;
    $('#mHooks').innerHTML = ad.hooks.map((_, i) => `<button>Hook ${i + 1}</button>`).join('');
    [...$('#mHooks').children].forEach((b, i) => { b.onclick = () => show(ad, i); });
    show(ad, ad.start);
    modal.showModal();
    document.body.style.overflow = 'hidden';
  }
  $('#mClose').onclick = () => modal.close();
  modal.onclick = e => { if (e.target === modal) modal.close(); };
  modal.onclose = () => { $('#mFrame').innerHTML = ''; document.body.style.overflow = ''; };

  // Work section
  let cat = 'All', view = 'orbit';
  const small = matchMedia('(max-width:960px)');
  const orbit = $('#orbit'), center = $('#center'), wall = $('#wall');

  ['All', ...CATEGORIES].forEach(c => {
    const b = document.createElement('button');
    b.innerHTML = `${c.replace('&', '&amp;')}<small>${c === 'All' ? ADS.length : ADS.filter(ad => ad.cat === c).length}</small>`;
    b.setAttribute('aria-pressed', c === cat);
    b.onclick = () => { cat = c; press($('#filters'), b); render(); };
    $('#filters').append(b);
  });
  document.querySelectorAll('.view-toggle button').forEach(b => {
    b.onclick = () => { view = b.dataset.view; press(b.parentNode, b); render(); };
  });

  const inCat = () => cat === 'All' ? ADS : ADS.filter(ad => ad.cat === cat);
  // The orbit stays readable by showing six of each type under "All"
  const orbitList = () => cat !== 'All' ? inCat() : CATEGORIES.flatMap(c => ADS.filter(ad => ad.cat === c).slice(0, 6));

  function focusAd(ad, el) {
    orbit.querySelectorAll('.active').forEach(n => n.classList.remove('active'));
    el.classList.add('active');
    center.innerHTML = `<img src="${thumb(ad)}" alt=""><span class="play"></span>${caption(ad)}`;
    center.setAttribute('aria-label', `Play ${ad.title}`);
    center.onclick = () => open(ad);
  }
  function renderOrbit(list) {
    orbit.querySelectorAll('.o-item').forEach(n => n.remove());
    const perSide = Math.ceil(list.length / 2);
    const ry = Math.max(270, perSide * 32), W = orbit.clientWidth;
    const rx = Math.max(170, Math.min(ry, W / 2 - 300));
    orbit.style.setProperty('--dx', rx * 2 + 'px');
    orbit.style.setProperty('--dy', ry * 2 + 'px');
    orbit.style.setProperty('--h', ry * 2 + 40 + 'px');
    list.forEach((ad, i) => {
      const left = i % 2 === 0, n = left ? perSide : list.length - perSide, row = i >> 1;
      const t = n === 1 ? 0 : -0.88 + 1.76 * row / (n - 1);
      const x = rx * Math.sqrt(1 - t * t), el = document.createElement('button');
      el.className = 'o-item' + (left ? ' left' : '');
      el.style.left = W / 2 + (left ? -x + 6 : x - 6) + 'px';
      el.style.top = ry + 20 + t * ry + 'px';
      el.innerHTML = `<span class="dot"></span><img src="${thumb(ad)}" alt=""><span>${ad.title}</span>`;
      el.onmouseenter = el.onfocus = () => focusAd(ad, el);
      el.onclick = () => open(ad);
      orbit.append(el);
      if (!i) focusAd(ad, el);
    });
  }
  function renderWall(list) {
    wall.innerHTML = list.map(ad => `<button class="tile" aria-label="Play ${ad.title}"><img src="${thumb(ad)}" alt="" loading="lazy">${caption(ad)}</button>`).join('');
    [...wall.children].forEach((t, i) => { t.onclick = () => open(list[i]); });
  }
  function render() {
    const asOrbit = view === 'orbit' && !small.matches;
    orbit.hidden = !asOrbit; wall.hidden = asOrbit;
    $('#hint').textContent = !asOrbit ? 'Click an ad to play it.'
      : cat === 'All' ? `Point at a title to preview it, click to play. Switch to Wall to see all ${ADS.length}.`
      : 'Point at a title to preview it, click to play.';
    asOrbit ? renderOrbit(orbitList()) : renderWall(inCat());
  }
  let timer, width = innerWidth;
  addEventListener('resize', () => {
    if (innerWidth === width) return;
    width = innerWidth; clearTimeout(timer); timer = setTimeout(render, 150);
  });
  render();

  const links = [[`mailto:${SITE.email}`, 'Email me']];
  if (SITE.whatsapp) links.push([`https://wa.me/${SITE.whatsapp}`, 'Chat on WhatsApp']);
  links.push([SITE.driveFolder, 'Full portfolio on Drive']);
  $('#contactBtns').innerHTML = links.map(([href, label], i) =>
    `<a class="btn big${i ? ' ghost' : ''}" href="${href}"${href.startsWith('http') ? ' target="_blank" rel="noopener"' : ''}>${label}</a>`).join('');
})();
