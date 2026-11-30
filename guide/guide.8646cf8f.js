(() => {
  const me = document.currentScript, ROOT = me.dataset.root, SEARCH = me.dataset.search;
  const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
  const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  const phone = matchMedia('(max-width: 999px)');
  const panel = $('#spanel'), field = $('#q'), hits = $('#hits'), rail = $('#book'), toc = rail ? rail.querySelector('.toc') : null;
  const openers = $$('[data-open]');
  let current = null, opener = null;
  /** Open a sheet ('book' or 'search') or close the one open (null). The Book sheet opens at its top, the map first;
   *  focus goes into the sheet and back to the button that opened it. */
  function sheet(name, from) {
    const book = name === 'book', search = name === 'search', drop = name === 'map', was = current;
    if (rail) { rail.classList.toggle('open', book && phone.matches); rail.classList.toggle('drop', drop && phone.matches); }
    panel.hidden = !search;
    openers.forEach(b => b.setAttribute('aria-expanded', String(b.dataset.open === name)));
    document.body.style.overflow = (book || search) && phone.matches ? 'hidden' : '';
    document.body.classList.toggle('veil', !!name && phone.matches);
    current = (book || drop) && !phone.matches ? null : name;
    if (book && phone.matches) { toc.scrollTop = 0; rail.querySelector('.sheet-h span').focus({ preventScroll: true }); }
    if (drop && phone.matches) {
      rail.querySelector('.drop-h span').focus({ preventScroll: true });
      const pan = rail.querySelector('.pan'), cur = rail.querySelector('.rail-top .mk-live path:last-child');
      if (pan && cur) { const b = cur.getBBox(), w = pan.scrollWidth; pan.scrollLeft = (b.x + b.width / 2) / 1311 * w - pan.clientWidth / 2; }
    }
    if (search) { load(); field.focus({ preventScroll: true }); field.select(); document.body.classList.remove('tuck'); }
    if (name) opener = from || opener;
    else if (was && opener) { opener.focus({ preventScroll: true }); opener = null; }
  }
  const close = () => sheet(null);
  openers.forEach(b => b.addEventListener('click', e => {
    e.stopPropagation();
    sheet(b.getAttribute('aria-expanded') === 'true' ? null : b.dataset.open, b);
  }));
  addEventListener('pageshow', e => { if (e.persisted) close(); });
  document.addEventListener('keydown', e => {
    if (e.key !== 'Tab' || !current || !phone.matches) return;
    const box = current === 'search' ? panel : rail, all = [...box.querySelectorAll('a[href], button, input')].filter(x => x.offsetParent);
    if (!all.length) return;
    const k = all.indexOf(document.activeElement);
    if (e.shiftKey && k <= 0) { e.preventDefault(); all[all.length - 1].focus(); }
    else if (!e.shiftKey && (k === all.length - 1 || k < 0)) { e.preventDefault(); all[0].focus(); }
  });
  $$('[data-top]').forEach(b => b.addEventListener('click', () => { close(); scrollTo({ top: 0, behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' }); }));
  $$('[data-close]').forEach(b => b.addEventListener('click', close));
  document.addEventListener('click', e => {
    if (!panel.hidden && !phone.matches && !e.target.closest('#spanel')) close();
    if (current === 'map' && !e.target.closest('#book') && !e.target.closest('.thumb')) close();
    if (phone.matches && current && e.target === document.body) close();
    if (e.target.closest('#book a, #spanel a')) close();
  });
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape' && (!panel.hidden || (rail && (rail.classList.contains('open') || rail.classList.contains('drop'))))) { close(); return; }
    if (e.key === '/' && !/INPUT|TEXTAREA/.test(document.activeElement.tagName)) { e.preventDefault(); sheet('search', document.activeElement); }
  });
  let S = null, waiting = null;
  function load() {
    if (S || waiting) return waiting;
    waiting = new Promise(ok => {
      const s = document.createElement('script');
      s.src = SEARCH; s.onload = () => { S = window.MASKA_SEARCH; S.stop = S.makeSearch(S.DATA.plates, S.DATA.common);
        S.sec = S.makeSearch(S.DATA.secs.map(x => ({ names: [...x.over, x.t], line: x.x, words: [], q: [] }))); ok(); run(); };
      s.onerror = () => { hits.innerHTML = '<div class="none">Search needs a connection the first time. The contents are under Book.</div>'; ok(); };
      document.head.appendChild(s);
    });
    return waiting;
  }
  const url = (p, id) => ROOT + (p ? p + '/' : '') + (id ? '#' + id : '');
  const TUNE = 'tuner/instruments';
  let deep = null;
  /** Where a card leads: the book page's path as its breadcrumb; an answer on the list of tunings goes to the
   *  instrument or tuning the words name (`deepAnchor`, the web's layer over the app's engine). */
  const where = (p, id) => esc([S.DATA.pages[p], S.DATA.titles[id]].filter(Boolean).join(' › '));
  const card = (p, first) => {
    const [pg, id] = p.p === TUNE && deep ? deep : [p.p, p.a];
    return '<a' + (first ? ' class="first"' : '') + ' href="' + url(pg, id) + '">' + esc(p.names[p.names.length - 1])
      + '<small>' + where(pg, pg === p.p ? id : '') + '</small><span>' + esc(p.line) + '</span></a>';
  };
  const most = $('#most'), clear = $('.sclear');
  function run() {
    const t = field.value.trim();
    clear.hidden = !field.value;
    most.hidden = !!t;
    if (!S) { if (t) load(); return; }
    if (!t) { hits.innerHTML = ''; return; }
    const D = S.DATA;
    deep = S.deepTarget(t, D.tune);
    const stops = S.stop(t, 6).map(i => D.plates[i]);
    for (const [src, flags, stop] of D.lift) if (new RegExp(src, flags).test(t)) {
      const k = stops.findIndex(p => p.names.join(' › ') === stop);
      if (k > 0) stops.unshift(stops.splice(k, 1)[0]);
    }
    const seen = new Set(stops.map(p => p.a));
    const more = S.sec(t, 10).map(i => D.secs[i]).filter(s => !seen.has(s.id) && seen.add(s.id)).slice(0, 4);
    const low = t.toLowerCase().replace(/[?!.]+$/, '');
    const word = D.gloss.find(g => g.t.toLowerCase() === low) || (low.length >= 4 ? D.gloss.find(g => g.t.toLowerCase().startsWith(low)) : null);
    let h = stops.map((p, k) => card(p, !k)).join('');
    if (word) h += '<a' + (stops.length ? '' : ' class="first"') + ' href="' + url('glossary', word.id) + '">' + esc(word.t) + '<small>Word</small><span>' + esc(word.d) + '</span></a>';
    h += more.map((s, k) => '<a' + (!stops.length && !word && !k ? ' class="first"' : '') + ' href="' + url(s.p, s.id) + '">' + esc(s.t)
      + '<small>' + where(s.p, '') + '</small>' + (s.s ? '<span>' + esc(s.s.length > 160 ? s.s.slice(0, 160) + '…' : s.s) + '</span>' : '') + '</a>').join('');
    if (!h) {
      const any = D.plates.find(p => p.names.join(' › ') === 'Tuner › Instrument list › Any instrument');
      const near = S.stop.closest(t, 4).map(i => D.plates[i]).filter(p => p !== any);
      h = '<div class="none">No answer for “' + esc(t) + '”. Try other words, or one of the questions below.</div>'
        + (near.length ? '<div class="slabel">Near it</div>' + near.map(p => card(p, false)).join('')
          + (any && near.some(p => p.names[0] === 'Tuner') ? card(any, false) : '') : '');
      most.hidden = false;
    }
    hits.innerHTML = h;
  }
  let timer = 0;
  field.addEventListener('input', () => { clear.hidden = !field.value; most.hidden = !!field.value.trim(); clearTimeout(timer); timer = setTimeout(run, 60); });
  clear.addEventListener('click', () => { field.value = ''; run(); field.focus(); });
  field.addEventListener('keydown', e => {
    if (e.key === 'Enter') { e.preventDefault(); const a = hits.querySelector('a.first'); if (a) location.href = a.href; }
    if (e.key === 'ArrowDown') { const a = panel.querySelector('a'); if (a) { e.preventDefault(); a.focus(); } }
  });
  panel.addEventListener('keydown', e => {
    const all = [...panel.querySelectorAll('a')], k = all.indexOf(document.activeElement);
    if (e.key === 'ArrowDown' && k >= 0 && k < all.length - 1) { e.preventDefault(); all[k + 1].focus(); }
    if (e.key === 'ArrowUp' && k >= 0) { e.preventDefault(); (k ? all[k - 1] : field).focus(); }
  });
  const asked = new URLSearchParams(location.search).get('q');
  if (asked) { field.value = asked; sheet('search'); }
  function unfold() {
    const id = decodeURIComponent(location.hash.slice(1)), t = id && document.getElementById(id);
    const d = t && t.closest('details:not([open])');
    if (d) { d.open = true; t.scrollIntoView(); }
  }
  unfold();
  addEventListener('hashchange', unfold);
  if (toc && !phone.matches) { const on = toc.querySelector('a.on'); if (on) toc.scrollTop = on.offsetTop - toc.offsetTop - toc.clientHeight / 3; }
  const thumb = $('.thumb');
  if (thumb) {
    const follow = JSON.parse(thumb.dataset.follow || '[]'), rects = JSON.parse(thumb.dataset.rects || '{}');
    const lives = $$('.thumb .mk-live, .rail-top .mk-live');
    const rr = (x, y, w, h, r) => { r = Math.min(r, w / 2, h / 2); return `M${x + r} ${y}H${x + w - r}A${r} ${r} 0 0 1 ${x + w} ${y + r}V${y + h - r}A${r} ${r} 0 0 1 ${x + w - r} ${y + h}H${x + r}A${r} ${r} 0 0 1 ${x} ${y + h - r}V${y + r}A${r} ${r} 0 0 1 ${x + r} ${y}Z`; };
    const mark = id => {
      const r = rects[id]; if (!r) return '';
      const fx = Math.max(3, r[0] - 8), fy = Math.max(3, r[1] - 8), fw = Math.min(1308, r[0] + r[2] + 8) - fx, fh = Math.min(600, r[1] + r[3] + 8) - fy, d = rr(fx, fy, fw, fh, 14);
      return `<path d="M0 0H1311V603H0Z${d}" fill="#0b0b0c" fill-opacity="0.5" fill-rule="evenodd"/><path d="${d}" fill="none" stroke="#0b0b0c" stroke-width="5" vector-effect="non-scaling-stroke"/><path d="${d}" fill="none" stroke="#cda53e" stroke-width="2" vector-effect="non-scaling-stroke"/>`;
    };
    const heads = follow.filter(f => f[0]).map(f => [document.getElementById(f[0]), f[1]]).filter(f => f[0]);
    const top = follow.find(f => !f[0]);
    let shown = null;
    const update = () => {
      const line = (parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--top')) || 54) + 60;
      let part = top ? top[1] : (follow[0] || [])[1];
      for (const [h, p] of heads) if (h.getBoundingClientRect().top <= line) part = p;
      let cur = null;
      for (const h of subs) if (h.getBoundingClientRect().top <= line) cur = h.id;
      if (cur !== curSub) {
        curSub = cur;
        for (const a of $$('.toc .sub a')) { const on = a.hash === '#' + cur; a.classList.toggle('cur', on); if (on) a.setAttribute('aria-current', 'location'); else a.removeAttribute('aria-current'); }
      }
      if (part === shown) return;
      shown = part;
      for (const g of lives) g.innerHTML = mark(part);
    };
    const subs = $$('.toc .sub a').map(a => document.getElementById(decodeURIComponent(a.hash.slice(1)))).filter(Boolean);
    let curSub = undefined;
    addEventListener('scroll', update, { passive: true });
    addEventListener('hashchange', update);
    update();
  }
  document.addEventListener('pointerover', e => {
    const h = e.target.closest && e.target.closest('.mapbox .hs');
    if (!h || !h.dataset.name) return;
    const lab = h.closest('.mapbox').querySelector('.maplabel');
    lab.innerHTML = '<b>' + esc(h.dataset.name) + '</b> · ' + esc(h.dataset.say);
    lab.classList.add('show');
  });
  document.addEventListener('pointerout', e => {
    const h = e.target.closest && e.target.closest('.mapbox .hs');
    if (!h || (e.relatedTarget && h.contains(e.relatedTarget))) return;
    h.closest('.mapbox').querySelector('.maplabel').classList.remove('show');
  });
  let lastY = scrollY;
  addEventListener('scroll', () => {
    const y = scrollY;
    if (!phone.matches || !panel.hidden) { document.body.classList.remove('tuck'); lastY = y; return; }
    if (Math.abs(y - lastY) > 300) { lastY = y; return; }
    if (y > lastY + 8 && y > 120) document.body.classList.add('tuck');
    else if (y < lastY - 8) document.body.classList.remove('tuck');
    if (Math.abs(y - lastY) > 8) lastY = y;
  }, { passive: true });
  const make = (tag, cls, html) => { const e = document.createElement(tag); e.className = cls; if (html) e.innerHTML = html; e.hidden = true; document.body.appendChild(e); return e; };
  const pop = make('div', 'pop', '<p></p><a>In the glossary</a>'), toast = make('div', 'toast');
  toast.hidden = false; toast.setAttribute('role', 'status');
  let popFor = null;
  pop.id = 'pop'; pop.setAttribute('role', 'dialog'); pop.setAttribute('aria-label', 'Word');
  for (const g of document.querySelectorAll('a.gl')) { g.setAttribute('aria-controls', 'pop'); g.setAttribute('aria-expanded', 'false'); }
  const hidePop = () => { pop.hidden = true; if (popFor) popFor.setAttribute('aria-expanded', 'false'); popFor = null; };
  document.addEventListener('click', e => {
    const g = e.target.closest('a.gl');
    if (!g) { if (!e.target.closest('.pop')) hidePop(); return; }
    if (e.metaKey || e.ctrlKey || e.shiftKey) return;
    e.preventDefault();
    if (popFor === g) { hidePop(); return; }
    hidePop();
    pop.firstChild.innerHTML = '<b>' + esc(g.textContent) + '</b> — ' + esc(g.dataset.d);
    g.setAttribute('aria-expanded', 'true');
    pop.lastChild.href = g.href;
    pop.hidden = false; popFor = g;
    const r = g.getBoundingClientRect(), w = Math.min(320, innerWidth - 32);
    pop.style.maxWidth = w + 'px';
    pop.style.left = Math.max(16, Math.min(r.left + scrollX, scrollX + innerWidth - w - 16)) + 'px';
    pop.style.top = (r.bottom + scrollY + 8) + 'px';
  });
  let toastT = 0;
  const say = s => { toast.textContent = s; toast.classList.add('on'); clearTimeout(toastT); toastT = setTimeout(() => toast.classList.remove('on'), 1600); };
  for (const a of $$('a.anchor')) a.addEventListener('click', () => {
    if (navigator.clipboard && /^https?:$/.test(location.protocol)) navigator.clipboard.writeText(location.href.split('#')[0] + a.hash).then(() => say('Link copied'), () => {});
  });
  const lb = make('div', 'lightbox', '<button type="button" class="lb-close">✕ Close</button><div class="lb-in"></div>'), lbIn = lb.lastChild;
  lb.setAttribute('role', 'dialog'); lb.setAttribute('aria-modal', 'true'); lb.setAttribute('aria-label', 'The picture, larger');
  let lbFrom = null;
  for (const f of $$('main figure, main .where-row')) {
    const pic = f.querySelector('.co-box') || f.querySelector('.mk') || f.querySelector('img');
    if (!pic || f.closest('.tasks') || f.classList.contains('still')) continue;
    pic.classList.add('zoomable'); pic.tabIndex = 0; pic.setAttribute('role', 'button');
    pic.setAttribute('aria-label', 'Open the picture larger: ' + ((f.querySelector('img') || {}).alt || ''));
  }
  function lbOpen(pic) {
    const c = pic.cloneNode(true);
    for (const a of ['tabindex', 'role', 'aria-label']) c.removeAttribute(a);
    c.classList.remove('zoomable');
    for (const i of c.tagName === 'IMG' ? [c] : c.querySelectorAll('img')) {
      const best = (i.getAttribute('srcset') || '').split(',').map(x => x.trim().split(/\s+/)).sort((a, b) => parseInt(b[1]) - parseInt(a[1]))[0];
      if (best) { i.removeAttribute('srcset'); i.removeAttribute('sizes'); i.src = best[0]; if (c.tagName === 'IMG') i.style.maxWidth = parseInt(best[1]) + 'px'; }
      i.loading = 'eager';
    }
    if (c.classList.contains('mk')) {
      const best = Math.max(...[...pic.querySelectorAll('img')].flatMap(i => (i.getAttribute('srcset') || '').split(',').map(x => parseInt(x.trim().split(/\s+/)[1]) || 0)));
      const ar = parseFloat(pic.style.getPropertyValue('--ar')) || 2.174, upright = phone.matches && innerHeight > innerWidth;
      const w = upright ? Math.min(best || 1311, 2.2 * innerWidth)
        : phone.matches ? Math.min(innerWidth - 32, best || 1311) : Math.min(innerWidth - 32, (innerHeight - 80) * ar, best || 1311);
      c.style.width = Math.round(w) + 'px';
    }
    else if (c.tagName !== 'IMG') { const w = parseInt((c.querySelector('img') || {}).getAttribute?.('width')) || 0; if (w) c.style.maxWidth = Math.round(w / 0.7) + 'px'; }
    lbIn.replaceChildren(c); lb.hidden = false; lbFrom = pic;
    document.documentElement.style.overflow = 'hidden';
    lb.scrollLeft = (lb.scrollWidth - lb.clientWidth) / 2;
    lb.firstChild.focus({ preventScroll: true });
  }
  function lbClose() {
    if (lb.hidden) return;
    lb.hidden = true; lbIn.replaceChildren(); document.documentElement.style.overflow = '';
    if (lbFrom) lbFrom.focus({ preventScroll: true });
    lbFrom = null;
  }
  document.addEventListener('click', e => {
    const z = e.target.closest('.zoomable');
    if (z && !lb.contains(z)) { lbOpen(z); return; }
    if (!lb.hidden && (e.target === lb || e.target === lbIn || e.target.closest('.lb-close'))) lbClose();
  });
  document.addEventListener('keydown', e => {
    if (!lb.hidden && e.key === 'Tab') { e.preventDefault(); lb.firstChild.focus(); return; }
    if (e.key === 'Escape') { lbClose(); hidePop(); }
    const z = e.target.closest && e.target.closest('.zoomable');
    if (z && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); lbOpen(z); }
  });
})();
