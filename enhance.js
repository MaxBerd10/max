// Extras only: the page is complete without this file.
// Switching language keeps the section you are reading.
document.querySelectorAll('.lang a').forEach(link => link.addEventListener('click', () => {
  const sections = [...document.querySelectorAll('main section[id]')];
  const visible = sections.findLast(section => {
    const box = section.getBoundingClientRect();
    return box.top < innerHeight * 0.55 && box.bottom > 120;
  });
  const fromHash = sections.find(section => section.id === decodeURIComponent(location.hash.slice(1)));
  const hashBox = fromHash?.getBoundingClientRect();
  const current = (hashBox && hashBox.top < innerHeight && hashBox.bottom > 0 ? fromHash : visible) || fromHash;
  link.hash = current ? current.id : '';
}));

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
