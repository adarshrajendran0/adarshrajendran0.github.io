// Metro behaviour: panorama scrolling, parallax, entrance, tilt and live tiles.
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const root = document.documentElement;
const pano = document.getElementById('pano');

// "Back" goes to where the visitor came from; the link itself is the fallback.
document.querySelectorAll('a[data-back]').forEach((a) => a.addEventListener('click', (e) => {
  if (document.referrer.startsWith(location.origin) && history.length > 1) {
    e.preventDefault();
    history.back();
  }
}));

// Turnstile entrance: cells swing in when they first come into view.
const cells = document.querySelectorAll('.cell, .panel-head, .rows > li');
const seen = new IntersectionObserver((entries) => {
  entries.filter((e) => e.isIntersecting).forEach((e, i) => {
    e.target.style.setProperty('--delay', `${Math.min(i * 45, 500)}ms`);
    e.target.classList.add('in');
    seen.unobserve(e.target);
  });
});
cells.forEach((c) => seen.observe(c));

// Tilt: a tile leans towards where it is pressed.
document.querySelectorAll('.tile.link').forEach((tile) => {
  const reset = () => { tile.style.transform = ''; };
  tile.addEventListener('pointerdown', (e) => {
    if (calm) return;
    const r = tile.getBoundingClientRect();
    const x = (e.clientX - r.left) / r.width - 0.5;
    const y = (e.clientY - r.top) / r.height - 0.5;
    tile.style.transform = `perspective(600px) rotateX(${-y * 14}deg) rotateY(${x * 14}deg) scale(0.97)`;
  });
  ['pointerup', 'pointerleave', 'pointercancel'].forEach((n) => tile.addEventListener(n, reset));
});

// Live tiles: one flips every few seconds, never the one being pointed at.
const live = [...document.querySelectorAll('.tile.live')];
if (!calm && live.length) {
  setInterval(() => {
    if (document.hidden) return;
    const idle = live.filter((t) => !t.matches(':hover, :focus-visible'));
    idle[Math.floor(Math.random() * idle.length)]?.classList.toggle('flipped');
  }, 3500);
}

if (pano && root.classList.contains('is-pano')) {
  // One section is in focus; the next one peeks in from the right.
  const panels = [...pano.querySelectorAll('.panel')];
  const bar = document.querySelector('.progress i');

  // The headings run in one row above the sections. The work page writes its own; the home
  // page starts the row with the title and the section headings are added after it.
  const pivot = document.querySelector('.pivot');
  if (pivot?.classList?.contains('flow')) {
    panels.filter((p) => p.querySelector?.('.panel-head h2')).forEach((p) => {
      const a = document.createElement('a');
      a.href = `#${p.id}`;
      a.tabIndex = -1;
      a.textContent = p.querySelector('.panel-head h2').textContent.toLowerCase();
      pivot.append(a);
    });
  }
  const heads = [...(pivot?.querySelectorAll?.('a') ?? [])]
    .map((a) => ({ a, i: panels.findIndex((p) => `#${p.id}` === a.hash) }));
  const links = [...document.querySelectorAll('.top nav a, .pivot a')];
  const here = (a) => a.pathname === location.pathname;
  const memory = `pano:${location.pathname}`; // remembers the section while the tab is open
  let shown = '';
  const behaviour = calm ? 'auto' : 'smooth';
  const max = () => pano.scrollWidth - pano.clientWidth;
  const stop = (p) => Math.min(p.offsetLeft - panels[0].offsetLeft, max());
  const nearest = () => panels.reduce((best, p, i) =>
    Math.abs(stop(p) - pano.scrollLeft) < Math.abs(stop(panels[best]) - pano.scrollLeft) ? i : best, 0);
  // How far a panel can still be read in a direction (1 = down, -1 = up).
  const room = (p, sign) => (sign > 0 ? p.scrollHeight - p.clientHeight - p.scrollTop : p.scrollTop);

  let index = 0;
  const go = (i, how = behaviour) => {
    index = Math.max(0, Math.min(panels.length - 1, i));
    pano.scrollTo({ left: stop(panels[index]), behavior: how });
  };

  // The headings glide with the sections, and come out of grey as they arrive.
  const flow = () => {
    if (!heads.length) return;
    const left = pano.scrollLeft;
    let i = 0;
    while (i < panels.length - 2 && left >= stop(panels[i + 1])) i++;
    const span = panels[i + 1] ? stop(panels[i + 1]) - stop(panels[i]) : 0;
    const at = i + (span > 0 ? Math.min(1, Math.max(0, (left - stop(panels[i])) / span)) : 0);
    // where the row must sit for section k to be at the left edge
    const place = (k) => {
      const head = heads.findLast((h) => h.i <= k); // a section without a heading keeps the last one
      return head ? head.a.offsetLeft - heads[0].a.offsetLeft : -pivot.clientWidth * 0.6;
    };
    const x = place(i) + (place(Math.min(i + 1, panels.length - 1)) - place(i)) * (at - i);
    pivot.scrollLeft = 0;
    heads.forEach((h) => {
      h.a.style.translate = `${-x}px`;
      // solid in front, then fainter with each step away
      const away = Math.abs(h.i - at); // in sections
      h.a.style.opacity = (away <= 1 ? 1 - 0.55 * away : Math.max(0.1, 0.45 - 0.18 * (away - 1))).toFixed(3);
    });
  };

  // Colour follows the scroll position: grey while waiting at the side, full colour in front.
  const paint = () => {
    const done = max() ? pano.scrollLeft / max() : 0;
    const span = panels[1] ? stop(panels[1]) - stop(panels[0]) : pano.clientWidth;
    panels.forEach((p) => {
      const focus = Math.max(0, 1 - Math.abs(p.offsetLeft - panels[0].offsetLeft - pano.scrollLeft) / span);
      p.style.setProperty('--focus', focus.toFixed(3));
      p.classList.toggle('front', focus > 0.99);
    });
    const id = panels[nearest()].id;
    if (id !== shown) {
      shown = id;
      links.forEach((a) => a.toggleAttribute('aria-current', here(a) && a.hash === `#${id}`));
    }
    flow();
    const size = Math.max(8, (pano.clientWidth / pano.scrollWidth) * 100);
    bar.style.width = `${size}%`;
    bar.style.left = `${done * (100 - size)}%`;
  };

  let settle;
  pano.addEventListener('scroll', () => {
    requestAnimationFrame(paint);
    clearTimeout(settle);
    settle = setTimeout(() => { index = nearest(); }, 140); // after a swipe or a jump
  }, { passive: true });
  addEventListener('resize', () => { go(index, 'auto'); paint(); });
  document.fonts?.ready.then(paint);
  heads.forEach(({ a, i }) => a.addEventListener('focus', () => { go(i); paint(); }));

  // A panel that has left the screen starts from its top next time.
  const gone = new IntersectionObserver((entries) => {
    entries.filter((e) => !e.isIntersecting).forEach((e) => { e.target.scrollTop = 0; });
  }, { root: pano, threshold: 0.2 });
  panels.forEach((p) => gone.observe(p));

  // Mouse wheel and trackpad: one stroke does one thing, however hard it is.
  // Reading down a section is left to the browser, so it stays smooth. We only step in
  // to change section.
  const PUSH = 40;     // movement needed before a section changes (ignores light touches)
  const QUIET = 200;   // ms without events that ends a stroke
  let mode = '';       // 'read', 'aim' (not far enough yet) or 'done'
  let total = 0;
  let lastTime = -Infinity;
  let startedAt = 0;
  let last = 0;        // previous event size
  let peak = 0;        // largest event of this stroke
  let wasSideways = false;

  addEventListener('wheel', (e) => {
    if (e.ctrlKey) return;
    const sideways = Math.abs(e.deltaX) > Math.abs(e.deltaY);
    const d = (sideways ? e.deltaX : e.deltaY) * (e.deltaMode === 1 ? 40 : 1);
    if (!d) return;

    const now = e.timeStamp;
    const size = Math.abs(d);
    const panel = panels[index];
    const canRead = !sideways && room(panel, Math.sign(d)) > 1;
    // A new swipe can start while the last one is still coasting. It shows as a sudden
    // rise after the movement had been fading, or as a change of direction.
    const old = now - startedAt > 300;
    const rose = old && last < peak * 0.6 && size > last * 1.6 + 4 && size > 10;
    const turned = old && sideways !== wasSideways && size > 10;
    const fresh = now - lastTime > QUIET || rose || turned;
    lastTime = now;
    last = size;

    if (fresh) {
      startedAt = now;
      total = 0;
      peak = 0;
      wasSideways = sideways;
      mode = canRead ? 'read' : 'aim';
    }
    peak = Math.max(peak, size);

    if (mode === 'read') {
      // over the section itself the browser scrolls it; elsewhere on screen we pass it on
      if (e.target.closest?.('.panel') === panel && !sideways) return;
      e.preventDefault();
      panel.scrollTop += d;
      return;
    }
    e.preventDefault();
    if (mode === 'aim') {
      total += d;
      if (Math.abs(total) >= PUSH) {
        go(index + Math.sign(total));
        mode = 'done';
      }
    }
  }, { passive: false });

  // Touch. Over a section the browser does the sideways swipe itself (scroll snapping).
  // We handle the rest: a swipe on the headings or the margins, a sideways swipe the
  // browser did not act on, and a swipe up at the end of a section or down at its top.
  let touch = null;
  addEventListener('touchstart', (e) => {
    // the menu scrolls on its own on narrow screens
    if (e.touches.length > 1 || e.target.closest?.('.top')) { touch = null; return; }
    const i = nearest();
    const p = panels[i];
    touch = { x: e.touches[0].clientX, y: e.touches[0].clientY, i, left: pano.scrollLeft, inside: pano.contains?.(e.target), up: room(p, 1) <= 4, down: room(p, -1) <= 4 };
  }, { passive: true });
  addEventListener('touchend', (e) => {
    if (!touch) return;
    const dx = e.changedTouches[0].clientX - touch.x;
    const dy = e.changedTouches[0].clientY - touch.y;
    if (Math.abs(dx) > 45 && Math.abs(dx) > Math.abs(dy) * 1.2) {
      if (!touch.inside || Math.abs(pano.scrollLeft - touch.left) < 8) go(touch.i - Math.sign(dx));
    } else if (touch.inside && Math.abs(dy) > 60 && Math.abs(dy) > Math.abs(dx) * 1.3) {
      if (dy < 0 && touch.up) go(touch.i + 1);
      if (dy > 0 && touch.down) go(touch.i - 1);
    }
    touch = null;
  }, { passive: true });

  addEventListener('keydown', (e) => {
    if (e.altKey || e.ctrlKey || e.metaKey) return;
    const across = { ArrowRight: 1, PageDown: 1, ArrowLeft: -1, PageUp: -1 }[e.key];
    const down = { ArrowDown: 1, ArrowUp: -1 }[e.key];
    if (!across && !down) return;
    e.preventDefault();
    if (down && room(panels[index], down) > 4) panels[index].scrollBy({ top: down * 120, behavior: behaviour });
    else go(index + (across || down));
  });

  document.querySelectorAll('[data-step]').forEach((b) =>
    b.addEventListener('click', () => go(index + Number(b.dataset.step))));

  // Clicking the peeking section, or tabbing into it, brings it to the front.
  panels.forEach((p, i) => {
    p.addEventListener('click', (e) => { if (i !== index) { e.preventDefault(); go(i); } });
    p.addEventListener('focusin', (e) => { if (i !== index && e.target.matches(':focus-visible')) go(i); });
  });

  // Menu links and addresses such as /#experience
  const toHash = (hash, how) => {
    const i = panels.findIndex((p) => `#${p.id}` === hash);
    if (i >= 0) go(i, how);
    return i >= 0;
  };
  links.forEach((a) => a.addEventListener('click', (e) => {
    if (here(a) && toHash(a.hash)) { e.preventDefault(); history.replaceState(null, '', a.hash); }
  }));
  addEventListener('hashchange', () => toHash(location.hash));

  // Fade the bottom edge of a section while there is more below it.
  const hint = (p) => p.classList.toggle('more-below', room(p, 1) > 4);
  panels.forEach((p) => p.addEventListener('scroll', () => hint(p), { passive: true }));
  // sections change height when the window does, and when the title shrinks or grows
  if (typeof ResizeObserver !== 'undefined') {
    const sized = new ResizeObserver((entries) => entries.forEach((e) => hint(e.target)));
    panels.forEach((p) => sized.observe(p));
  }
  document.fonts?.ready.then(() => panels.forEach(hint));
  panels.forEach(hint);

  // Remember where the visitor was, and put them back there when they return.
  const save = () => {
    try { sessionStorage.setItem(memory, JSON.stringify({ id: panels[index].id, top: panels[index].scrollTop })); } catch {}
  };
  addEventListener('pagehide', save);
  pano.addEventListener('click', save, true);

  let saved = null;
  try { saved = JSON.parse(sessionStorage.getItem(memory)); } catch {}
  // only when returning: a new visit always starts where its address says
  const returning = ['back_forward', 'reload'].includes(performance.getEntriesByType?.('navigation')[0]?.type);
  if (saved && returning) {
    if (toHash(`#${saved.id}`, 'auto')) panels[index].scrollTop = saved.top;
  } else {
    toHash(location.hash, 'auto');
  }
  paint();
}
