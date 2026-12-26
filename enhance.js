// Extras only: the page is complete without this file.
// Switching language keeps the exact place: the top stays the top, and further down the same block stays under the header.
// Texts differ in length per language, so the place is a block and the share of it already read, not pixels.
(() => {
  const key = 'lang-place', line = 90;
  const blocks = () => [...document.querySelectorAll('main > section, #footer')];
  try {
    const place = JSON.parse(sessionStorage.getItem(key));
    sessionStorage.removeItem(key);
    const block = place && place.path === location.pathname && Date.now() - place.time < 15000 && blocks()[place.index];
    if (block) {
      const box = block.getBoundingClientRect();
      scrollTo({ top: box.top + scrollY + box.height * place.share - line, behavior: 'instant' });
    }
  } catch { /* Storage is off: the page opens at the top. */ }
  document.querySelectorAll('.lang a').forEach(link => link.addEventListener('click', event => {
    if (scrollY < 40 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    const index = blocks().findLastIndex(block => block.getBoundingClientRect().top <= line);
    if (index < 0) return;
    const box = blocks()[index].getBoundingClientRect();
    try {
      sessionStorage.setItem(key, JSON.stringify({ path: link.pathname, time: Date.now(), index, share: (line - box.top) / box.height }));
    } catch { /* Storage is off. */ }
  }));
})();

// Keep the phone tab bar in sync with the section currently being read.
const dockLinks = [...document.querySelectorAll('.mobile-dock a')];
if (dockLinks.length) {
  const dockSections = dockLinks.map(link => document.querySelector(link.getAttribute('href')));
  let dockQueued = false;
  const updateDock = () => {
    dockQueued = false;
    const readingLine = scrollY + innerHeight * 0.36;
    let current = 0;
    dockSections.forEach((section, index) => {
      if (section && section.getBoundingClientRect().top + scrollY <= readingLine) current = index;
    });
    dockLinks.forEach((link, index) => {
      if (index === current) link.setAttribute('aria-current', 'location');
      else link.removeAttribute('aria-current');
    });
  };
  const queueDock = () => {
    if (dockQueued) return;
    dockQueued = true;
    requestAnimationFrame(updateDock);
  };
  addEventListener('scroll', queueDock, { passive: true });
  addEventListener('resize', queueDock);
  updateDock();
}

(() => {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches || !('IntersectionObserver' in window)) return;
  document.documentElement.classList.add('motion');
  const all = selector => [...document.querySelectorAll(selector)];

  // Count the hero numbers up once.
  const format = n => String(n).replace(/\B(?=(\d{3})+$)/g, '\u00a0');
  all('[data-count]').forEach(el => {
    const target = Number(el.dataset.count), suffix = el.dataset.suffix || '';
    el.style.minWidth = `${el.offsetWidth}px`;
    const start = performance.now() + 450;
    const tick = now => {
      const t = Math.min(1, Math.max(0, (now - start) / 1300));
      el.textContent = format(Math.round(target * (1 - (1 - t) ** 3))) + suffix;
      if (t < 1) requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  });

  // Reveal on scroll. Anything already on screen is left alone.
  const seen = new IntersectionObserver(entries => entries.forEach(entry => {
    if (!entry.isIntersecting) return;
    entry.target.classList.remove('wait');
    seen.unobserve(entry.target);
  }), { rootMargin: '0px 0px -8% 0px' });
  ['.services article', '.project', '.repo-item', '.proof-grid article', '.section-title', '.contact-inner > div'].forEach(selector =>
    all(selector).forEach((el, i) => {
      if (el.getBoundingClientRect().top < innerHeight) return;
      el.style.setProperty('--delay', `${(i % 3) * 0.09}s`);
      el.classList.add('reveal', 'wait');
      seen.observe(el);
    }));

  // The process line follows the scroll position.
  const list = document.querySelector('.steps'), steps = [...list.children];
  const update = () => {
    const box = list.getBoundingClientRect();
    const progress = Math.min(1, Math.max(0, (innerHeight * 0.88 - box.top) / (innerHeight * 0.45))) * steps.length;
    steps.forEach((step, i) => {
      step.classList.toggle('on', progress > i + 0.05);
      step.style.setProperty('--fill', Math.min(1, Math.max(0, progress - i)));
    });
  };
  let queued = false;
  const queue = () => { if (!queued) { queued = true; requestAnimationFrame(() => { queued = false; update(); }); } };
  addEventListener('scroll', queue, { passive: true });
  addEventListener('resize', queue);
  update();

  // Project cards lean toward the cursor.
  if (matchMedia('(hover: hover) and (pointer: fine)').matches) all('.project').forEach(card => {
    card.classList.add('tilt');
    card.addEventListener('pointermove', e => {
      const box = card.getBoundingClientRect();
      card.style.setProperty('--ry', `${((e.clientX - box.left) / box.width - 0.5) * 7}deg`);
      card.style.setProperty('--rx', `${(0.5 - (e.clientY - box.top) / box.height) * 7}deg`);
    });
    card.addEventListener('pointerleave', () => { card.style.setProperty('--rx', '0deg'); card.style.setProperty('--ry', '0deg'); });
  });
})();

// Names for the visit counter (count.js, GoatCounter), which runs after this file and counts clicks on them.
document.querySelectorAll('a[href*="t.me/"], a[href*="instagram.com/"], a[href*="linkedin.com/"]').forEach(link => {
  const app = link.href.includes('t.me/') ? 'telegram' : link.href.includes('instagram') ? 'instagram' : 'linkedin';
  const place = link.dataset.topic || (link.closest('main section[id]')?.id ?? (link.closest('footer') ? 'pastki qism' : 'tepa qism'));
  link.dataset.goatcounterClick = `${app}: ${place}`;
  link.dataset.goatcounterTitle = `${app} (${document.documentElement.lang})`;
});
