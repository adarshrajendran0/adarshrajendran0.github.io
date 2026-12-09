// How things look on the site, drawn from the content being edited. The markup mirrors
// src/components (Tile.astro and the section blocks) and shares their styles (blocks.css):
// when one of those changes, change it here too.

export function el(tag, props = {}, ...children) {
  const node = document.createElement(tag);
  for (const [key, value] of Object.entries(props)) {
    if (value === undefined || value === null || value === false || value === '') continue;
    if (key.startsWith('on')) node.addEventListener(key.slice(2), value);
    else if (key === 'class') node.className = value;
    else node.setAttribute(key, value);
  }
  node.append(...children.flat(Infinity).filter((c) => c !== null && c !== undefined && c !== false && c !== ''));
  return node;
}

export function tile({ title, label, color, size = 'small', big, back, cover, href, flag, showBack, picture }) {
  const image = cover && el('img', { alt: '' });
  if (image) picture(cover).then((url) => { image.src = url; });
  const front = el('span', { class: 'face front' }, image,
    el('span', { class: big ? 't-title big' : 't-title' }, title || 'untitled'),
    label && el('span', { class: 't-label' }, label));
  const reverse = el('span', { class: 'face front' },
    el('span', {}, el('span', { class: 't-name' }, title || 'untitled'), el('span', { class: 't-back' }, back || '')),
    label && el('span', { class: 't-label' }, label));
  return el('div', { class: `cell ${size}` },
    el(href ? 'a' : 'div', { class: href ? 'tile link' : 'tile', href, style: color ? `--tile:${color}` : '' },
      el('span', { class: 'faces' }, showBack ? reverse : front)),
    flag && el('span', { class: 'flag' }, flag));
}

const arrow = (label) => label && `${label} →`; // linked tiles carry an arrow on the site

export function projectTile(p, site, extra = {}) {
  const find = (id) => site.disciplines?.find((d) => d.id === id);
  const discipline = find(p.discipline);
  const names = [p.discipline, ...(p.also || [])].map(find).filter(Boolean).map((d) => d.label);
  return tile({
    title: p.title, label: arrow([p.draft && 'Draft', ...new Set(names)].filter(Boolean).join(' · ')),
    color: discipline?.color, size: p.tile || 'small', cover: p.cover, back: p.summary, ...extra,
  });
}

export const storyTile = (s, m, extra = {}) =>
  tile({ title: s.title, label: arrow('Story'), color: m.sections.find((x) => x.type === 'education')?.tileColor || '#a20025', size: 'wide', back: s.summary, cover: s.cover, ...extra });

export const noteTile = (n, section, extra = {}) =>
  tile({ title: n.title, label: arrow(n.category), color: section?.tileColor, size: 'wide', back: n.summary, ...extra });

const byOrder = (a, b) => (a.order ?? 100) - (b.order ?? 100);
export const published = (items) => items.filter((i) => !i.draft).sort(byOrder);

const day = (date) => (date ? new Date(`${String(date).slice(0, 10)}T00:00:00Z`).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' }) : '');

export const logRow = (e) => el('li', {},
  el('p', { class: 'when' }, day(e.date)),
  el('div', {}, el('h3', {}, e.title || 'untitled'), e.summary && el('p', { class: 'muted' }, e.summary)));

// The inside of one home page block, as the visitor sees it. null = the site leaves it out.
export function blockBody(s, m, picture) {
  const tiles = (...children) => el('div', { class: 'tiles' }, children);
  switch (s.type) {
    case 'hero': {
      const featured = published(m.projects).find((p) => p.featured);
      return el('div', {},
        s.badge && el('p', { class: 'badge' }, s.badge),
        el('p', { class: 'headline' }, s.title),
        s.body && el('p', { class: 'lead' }, s.body),
        tiles(
          (s.highlights || []).map((h) => tile({ title: h.value, label: h.label, color: h.color, big: true })),
          m.site.resume && tile({ title: 'résumé', label: 'Download PDF →', color: s.resumeColor || '#4a4f58', big: true }),
          tile({ title: 'all work', label: 'Browse by discipline →', color: s.workColor || '#4a4f58', big: true }),
          featured && tile({ title: featured.title, label: 'Featured →', color: s.featuredColor, size: 'wide' }),
        ));
    }
    case 'projects': {
      const all = published(m.projects).filter((p) => !s.category || (p.category || 'engineering') === s.category);
      const shown = s.limit ? all.slice(0, s.limit) : all;
      if (!shown.length) return null;
      return el('div', {}, tiles(shown.map((p) => projectTile(p, m.site, { picture }))), all.length > shown.length && el('p', { class: 'more' }, 'all projects →'));
    }
    case 'experience':
      return el('ol', { class: 'rows' }, m.experience.map((x) => el('li', {},
        el('p', { class: 'when' }, x.period),
        el('div', {}, el('h3', {}, x.role), el('p', { class: 'muted' }, x.company), el('ul', {}, (x.points || []).map((p) => el('li', {}, p)))))));
    case 'education':
      return tiles(m.education.map((e) => {
        const opens = e.id && published(m.stories || []).some((x) => x.school === e.id);
        return tile({ title: e.institution, label: opens ? arrow(e.year) : e.year, back: `${e.degree}, ${e.field}`, color: s.tileColor || '#a20025', size: 'wide', cover: e.image, picture });
      }));
    case 'skills':
      return el('div', {}, m.skills.map((g) => el('div', { class: 'skill' }, el('h3', {}, g.category), el('ul', { class: 'tags' }, (g.items || []).map((i) => el('li', {}, i))))));
    case 'notes': {
      const all = published(m.notes);
      const notes = s.limit ? all.slice(0, s.limit) : all;
      return all.length ? el('div', {}, tiles(notes.map((n) => noteTile(n, s, { picture }))), el('p', { class: 'more' }, 'everything in the hub →')) : null;
    }
    case 'quotes':
      return el('div', {}, m.quotes.map((q) => el('figure', { class: 'quote' }, el('blockquote', {}, q.quote), el('figcaption', { class: 'muted' }, [q.name, q.role, q.company].filter(Boolean).join(', ')))));
    case 'text':
      return el('div', {}, String(s.body || '').split(/\n\s*\n/).map((p) => el('p', { class: 'lead' }, p)));
    case 'contact':
      return el('div', {},
        tiles(
          m.site.email && tile({ title: 'email', label: m.site.email, color: s.tileColor, size: 'wide', big: true }),
          m.site.phone && tile({ title: 'phone', label: m.site.phone, color: s.tileColor, size: 'wide', big: true }),
          (m.site.links || []).map((l) => tile({ title: String(l.label || '').toLowerCase(), label: 'Open profile →', color: s.tileColor, big: true })),
        ),
        el('p', { class: 'muted' }, m.site.footer || `© ${new Date().getFullYear()} ${m.site.name}`));
    default:
      return null;
  }
}

const title = (m) => el('p', { class: 'name' }, String(m.site.name || '').toLowerCase(), el('span', {}, ` ${String(m.site.role || '').toLowerCase()}`));

// One block with its heading. `pick` is called when it is tapped.
export function block(s, m, picture, pick) {
  const hidden = s.visible === false;
  const body = hidden ? null : blockBody(s, m, picture);
  return el('section', { class: body ? 'block' : 'block off', onclick: pick },
    s.type !== 'hero' && el('h2', {}, String(s.title || s.type).toLowerCase()),
    s.type !== 'hero' && body && s.intro && el('p', { class: 'muted' }, s.intro),
    body || el('p', { class: 'muted' }, hidden ? 'hidden: not on the site' : 'nothing to show yet, so the site leaves it out'));
}

export const homeLook = (m, picture, pick) =>
  [title(m), ...m.sections.map((s, i) => block(s, m, picture, () => pick(i)))];

// The parts of the home page that a given settings or data file controls.
export function documentLook(path, m, picture, pick) {
  if (path.endsWith('home.json')) return homeLook(m, picture, pick);
  const of = (type, fallback) => block(m.sections.find((s) => s.type === type) || { type, title: fallback }, { ...m }, picture);
  const open = (type) => block({ ...(m.sections.find((s) => s.type === type) || { type }), visible: true }, m, picture);
  if (path.endsWith('site.json')) {
    return [title(m), open('hero'), open('contact'),
      el('section', { class: 'block' }, el('h2', {}, 'disciplines'), el('div', { class: 'tiles' }, (m.site.disciplines || []).map((d) => tile({ title: d.label, color: d.color }))))];
  }
  const type = path.split('/').pop().replace('.json', '');
  return [type === 'quotes' ? open('quotes') : of(type, type)];
}
