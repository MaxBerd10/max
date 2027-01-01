// Extras only: the page is complete without this file.
// Switching language keeps the exact place: the top stays the top, and further down the same block stays under the header.
// Texts differ in length per language, so the place is a block and the share of it already read, not pixels.
(() => {
  const key = 'lang-place', line = 90;
  const blocks = () => [...document.querySelectorAll('main > section, #footer')];
  const mobile = matchMedia('(max-width:740px)');
  const anchors = () => [...document.querySelectorAll(
    'main > section, .services article, .project, .project-copy, .steps > li, #footer, .foot-col, .footer-base'
  )];
  function mobilePosition() {
    const items = anchors();
    const index = items.findLastIndex(item => item.getBoundingClientRect().top <= line);
    return {
      expanded: [...document.querySelectorAll('.project details,.foot-col details')].map(el => el.open),
      anchor: index,
      offset: items[index]?.getBoundingClientRect().top,
      bottom: document.documentElement.scrollHeight - innerHeight - scrollY < 2,
      review: [...document.querySelectorAll('.review-dots button')].findIndex(dot => dot.getAttribute('aria-current') === 'true')
    };
  }
  try {
    const place = JSON.parse(sessionStorage.getItem(key));
    sessionStorage.removeItem(key);
    const block = place && place.path === location.pathname && Date.now() - place.time < 15000 && blocks()[place.index];
    if (block) {
      const restore = () => {
        const box = block.getBoundingClientRect();
        scrollTo({ top: box.top + scrollY + box.height * place.share - line, behavior: 'instant' });
      };
      if (mobile.matches) {
        const target = anchors()[place.anchor];
        const align = () => {
          if (!mobile.matches) return;
          if (!target) return restore();
          const top = place.bottom ? document.documentElement.scrollHeight :
            scrollY + target.getBoundingClientRect().top - place.offset;
          if (Math.abs(scrollY - top) > .5) scrollTo({top, behavior:'instant'});
        };
        // Lazy previews above the target can resize after the first jump.
        const events = new AbortController();
        const observer = new ResizeObserver(align);
        const stop = () => {
          observer.disconnect();
          events.abort();
        };
        for (const name of ['touchstart','wheel','pointerdown','keydown']) {
          addEventListener(name, stop, {passive:true,signal:events.signal});
        }
        // Wait for mobile cards and the review track to be mounted before measuring.
        addEventListener('DOMContentLoaded', async () => {
          document.querySelectorAll('.project details,.foot-col details').forEach((el,i) => {
            if (place.expanded?.[i]) el.open = true;
          });
          const track = document.querySelector('.review-track');
          if (track && place.review > 0 && track.children[place.review]) {
            track.scrollLeft = track.children[place.review].offsetLeft - track.firstElementChild.offsetLeft;
          }
          align();
          await document.fonts.ready;
          if (events.signal.aborted) return;
          blocks().forEach(section => observer.observe(section));
          align();
          setTimeout(stop, 2500);
        }, {once:true});
      } else restore();
    }
  } catch { /* Storage is off: the page opens at the top. */ }
  document.querySelectorAll('.lang a').forEach(link => link.addEventListener('click', event => {
    if (scrollY < 40 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    const index = blocks().findLastIndex(block => block.getBoundingClientRect().top <= line);
    if (index < 0) return;
    const box = blocks()[index].getBoundingClientRect();
    try {
      sessionStorage.setItem(key, JSON.stringify({ path: link.pathname, time: Date.now(), index, ...(mobile.matches ? mobilePosition() : {}), share: (line - box.top) / box.height }));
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
    if (current === 2 && matchMedia('(max-width:740px)').matches &&
        document.querySelector('#jarayon').getBoundingClientRect().top <= innerHeight * .36) current = -1;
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

  // Only the preview responds to pointer movement.
  if (matchMedia('(hover: hover) and (pointer: fine)').matches) all('.project-image').forEach(card => {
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

// Reserve the bottom of the opening viewport for the technology strip.
(() => {
  const hero = document.querySelector('.hero');
  const bars = ['.topline', '.site-header', '.tool-strip'].map(s => document.querySelector(s));
  const measure = () => {
    const height = bars.reduce((sum, el) => sum + el.getBoundingClientRect().height, 0);
    hero.style.setProperty('--intro-bars', height + 'px');
    document.documentElement.style.setProperty('--header-height', bars[1].getBoundingClientRect().height + 'px');
  };
  measure();
  const observer = new ResizeObserver(measure);
  bars.forEach(el => observer.observe(el));
})();

;(() => {
  const phone = matchMedia('(max-width:740px)');
  const [view, close, zoom, review] = ({
    en:['View image','Close','Zoom','Review'],
    ru:['Открыть изображение','Закрыть','Масштаб','Отзыв']
  })[document.documentElement.lang] || ['Rasmni ochish','Yopish','Kattalashtirish','Fikr'];
  function button(label, text, action) {
    const el = document.createElement('button');
    el.type = 'button';
    el.setAttribute('aria-label', label);
    el.textContent = text;
    el.onclick = action;
    return el;
  }
  function mount() {
    const header = document.querySelector('.site-header');
    let last = scrollY;
    function compact() {
      if (scrollY < 70 || Math.abs(scrollY - last) > 10) {
        header.classList.toggle('compact', scrollY > 70 && scrollY > last);
        last = scrollY;
      }
    }
    addEventListener('scroll', compact, {passive:true});
    const art = new IntersectionObserver(entries => entries.forEach(entry => {
      entry.target.classList.toggle('pending-art', !entry.isIntersecting);
    }));
    const icons = document.querySelectorAll('.services .service-icon');
    icons.forEach(icon => {
      icon.classList.add('pending-art');
      art.observe(icon);
    });
    const folders = [...document.querySelectorAll('#footer .foot-col:not(.channels)')].map(col => {
      const heading = col.querySelector('h3');
      const details = document.createElement('details');
      const summary = document.createElement('summary');
      summary.textContent = heading.textContent;
      details.append(summary, ...col.querySelectorAll('a'));
      heading.replaceWith(details);
      return () => details.replaceWith(heading, ...details.querySelectorAll('a'));
    });
    const dialog = document.createElement('dialog');
    dialog.className = 'photo-view';
    const bar = document.createElement('header');
    const pane = document.createElement('div');
    const image = new Image();
    let scale = 1, drag;
    function resize(next) {
      scale = Math.max(1, Math.min(4, next));
      image.style.width = scale * 100 + '%';
      toggle.textContent = scale > 1 ? '−' : '+';
      toggle.setAttribute('aria-pressed', String(scale > 1));
    }
    const toggle = button(zoom, '+', () => {
      resize(scale > 1 ? 1 : 2.4);
      pane.scrollTo((pane.scrollWidth-pane.clientWidth)/2, 0);
    });
    function points(touches) {
      const [a,b=a] = touches;
      return {x:(a.clientX+b.clientX)/2, y:(a.clientY+b.clientY)/2,
        span:Math.hypot(a.clientX-b.clientX, a.clientY-b.clientY)};
    }
    function begin(event) {
      pane.style.translate = '';
      const rect = pane.getBoundingClientRect();
      drag = {...points(event.touches), scale, rect, left:pane.scrollLeft, top:pane.scrollTop, pull:0};
    }
    pane.addEventListener('touchstart', begin, {passive:true});
    pane.addEventListener('touchmove', event => {
      if (!drag) return;
      const {x,y,span} = points(event.touches);
      if (drag.span && span) {
        resize(drag.scale * span / drag.span);
        const box = pane.getBoundingClientRect();
        pane.scrollLeft = (drag.left + drag.x - drag.rect.left)*scale/drag.scale - x + box.left;
        pane.scrollTop = (drag.top + drag.y - drag.rect.top)*scale/drag.scale - y + box.top;
      } else if (scale > 1 || pane.scrollHeight > pane.clientHeight) {
        pane.scrollTo(drag.left + drag.x - x, drag.top + drag.y - y);
      } else {
        drag.pull = Math.max(0,y-drag.y);
        pane.style.translate = '0 ' + drag.pull + 'px';
      }
    }, {passive:true});
    pane.addEventListener('touchend', event => {
      if (event.touches.length) return begin(event);
      if (drag?.pull > 75) dialog.close();
      pane.style.translate = '';
      drag = null;
    });
    pane.addEventListener('touchcancel', () => { drag = null; pane.style.translate = ''; });
    bar.append(toggle, button(close, '×', () => dialog.close()));
    pane.append(image);
    dialog.append(bar, pane);
    dialog.onclick = e => { if (e.target === dialog) dialog.close(); };
    document.body.append(dialog);
    const openers = [...document.querySelectorAll('#ishlar .project-image')].map(link => {
      const shot = link.querySelector('img:not(.phone)');
      const open = button(view + ' — ' + shot.alt, '⤢', () => {
        image.src = shot.src;
        image.alt = shot.alt;
        dialog.setAttribute('aria-label', shot.alt);
        resize(1);
        dialog.showModal();
        pane.scrollTo(0,0);
      });
      open.className = 'preview-open';
      link.after(open);
      return open;
    });
    const quotes = [...document.querySelectorAll('#tajriba .project-quote')];
    const track = document.createElement('div');
    const dots = document.createElement('div');
    track.className = 'review-track';
    dots.className = 'review-dots';
    quotes[0].before(track, dots);
    track.append(...quotes);
    const controls = quotes.map((item,i) => button(review + ' ' + (i+1), '', () => {
      track.scrollTo({left:item.offsetLeft - quotes[0].offsetLeft,
        behavior:matchMedia('(prefers-reduced-motion:reduce)').matches ? 'instant' : 'smooth'});
    }));
    dots.append(...controls);
    track.onscroll = () => {
      const step = quotes[1].offsetLeft - quotes[0].offsetLeft;
      const active = Math.round(track.scrollLeft / step);
      controls.forEach((dot,i) => dot.setAttribute('aria-current', String(active === i)));
    };
    track.onscroll();
    return () => {
      removeEventListener('scroll', compact);
      header.classList.remove('compact');
      art.disconnect();
      icons.forEach(icon => icon.classList.remove('pending-art'));
      folders.forEach(undo => undo());
      dialog.close();
      dialog.remove();
      openers.forEach(el => el.remove());
      track.replaceWith(...quotes);
      dots.remove();
    };
  }
  let cleanup;
  function sync() {
    cleanup?.();
    cleanup = phone.matches ? mount() : null;
  }
  phone.addEventListener('change', sync);
  sync();
})();

dockLinks.forEach(link => link.addEventListener('click', () => {
  if (!matchMedia('(max-width:740px) and (prefers-reduced-motion:no-preference)').matches) return;
  link.querySelector('.interface-icon').animate([
    { transform:'scale(1)' },
    { transform:'scale(.9)', offset:.35 },
    { transform:'scale(1)' }
  ], { duration:200, easing:'ease-out' });
}));

// A wheel flick up to the menu keeps sending events after the link is clicked and pulls the page back to the top.
// Until the jump has landed and that old flick has ended, its events are ignored; a new scroll works at once.
(() => {
  let lastWheel = -Infinity, jump = 0, landed = true;
  const guard = event => {
    const now = performance.now(), sameFlick = now - lastWheel < 250;
    lastWheel = now;
    if (now - jump > 3000 || (landed && !sameFlick)) return stop();
    if (event.cancelable && !event.ctrlKey) event.preventDefault();
  };
  const track = () => { lastWheel = performance.now(); };
  const land = () => { landed = true; };
  const stop = () => {
    removeEventListener('wheel', guard, { capture: true });
    addEventListener('wheel', track, { passive: true });
  };
  addEventListener('wheel', track, { passive: true });
  document.querySelectorAll('a[href^="#"]').forEach(link => link.addEventListener('click', () => {
    jump = performance.now();
    landed = false;
    removeEventListener('wheel', track);
    addEventListener('wheel', guard, { capture: true, passive: false });
    addEventListener('scrollend', land, { once: true });
    setTimeout(land, 1000);
  }));
})();

// The menu is always in view on wide screens, so it marks the section being read.
(() => {
  const links = [...document.querySelectorAll('.site-header nav a')];
  const sections = links.map(link => document.querySelector(link.hash));
  let queued = false;
  const mark = () => {
    queued = false;
    const line = innerHeight * .36;
    let current = Math.max(0, sections.findLastIndex(section => section.getBoundingClientRect().top <= line));
    // The last two sections share the end of the page: there the clicked one wins, otherwise the last.
    if (scrollY > 0 && document.documentElement.scrollHeight - innerHeight - scrollY < 2) {
      const clicked = links.findIndex(link => link.hash === location.hash);
      current = clicked === links.length - 2 ? clicked : links.length - 1;
    }
    links.forEach((link, index) => {
      if (index === current) link.setAttribute('aria-current', 'location');
      else link.removeAttribute('aria-current');
    });
  };
  const queue = () => { if (!queued) { queued = true; requestAnimationFrame(mark); } };
  addEventListener('scroll', queue, { passive: true });
  addEventListener('resize', queue);
  addEventListener('hashchange', queue);
  mark();
})();
