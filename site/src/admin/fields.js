// What can be edited, and with which kind of box. When a field is added to
// content.config.ts or lib/data.ts, add it here too.

const text = (key, label, extra = {}) => ({ key, label, type: 'text', ...extra });
const of = (type) => (key, label, extra = {}) => ({ key, label, type, ...extra });
const area = of('textarea'), number = of('number'), bool = of('bool'), select = of('select'), color = of('color'),
  date = of('date'), multi = of('multi'), lines = of('lines'), image = of('image'), file = of('file'), list = of('list');

const links = list('links', 'Links', { item: 'link', fields: [text('label', 'Label', { required: true }), text('url', 'Address', { required: true })] });
const hidden = bool('draft', 'Hide from the site');

export const collections = {
  projects: {
    label: 'projects', one: 'project', color: '#0050ef',
    blank: { title: '', summary: '', category: 'engineering', discipline: '', also: [], tile: 'small', order: 100, featured: false, draft: false, tags: [], links: [] },
    fields: [
      text('title', 'Title', { required: true }),
      text('summary', 'One-line summary'),
      select('discipline', 'Main discipline (sets the colour)', { options: 'disciplines' }),
      multi('also', 'Also listed under', { options: 'disciplines' }),
      select('category', 'Category', { options: ['engineering', 'software'] }),
      select('tile', 'Tile size', { options: ['small', 'wide', 'large'] }),
      number('order', 'Order (lower comes first)'),
      bool('featured', 'Featured on the first screen'),
      hidden,
      text('role', 'My role'),
      text('highlight', 'Highlight'),
      text('status', 'Status'),
      lines('tags', 'Tags (one per line)'),
      image('cover', 'Cover picture'),
      links,
    ],
  },
  log: {
    label: 'project logs', one: 'entry', color: '#a84700',
    blank: { title: '', summary: '', date: '', project: '', draft: false },
    fields: [
      text('title', 'Title', { required: true }),
      date('date', 'Date', { required: true }),
      select('project', 'Belongs to project', { options: 'projects', required: true }),
      text('summary', 'One-line summary'),
      hidden,
    ],
  },
  notes: {
    label: 'personal hub', one: 'post', color: '#007a00',
    blank: { title: '', summary: '', category: 'Readings', order: 100, cover: '', draft: false },
    fields: [
      text('title', 'Title', { required: true }),
      text('summary', 'One-line summary'),
      text('category', 'Category (Readings, Stories, …)'),
      number('order', 'Order (lower comes first)'),
      image('cover', 'Cover picture'),
      hidden,
    ],
  },
  stories: {
    label: 'education stories', one: 'story', color: '#a20025',
    blank: { title: '', summary: '', school: '', order: 100, cover: '', draft: false },
    fields: [
      text('title', 'Title', { required: true }),
      select('school', 'Shown under which qualification', { options: 'schools', required: true }),
      text('summary', 'One-line summary'),
      number('order', 'Order (lower comes first)'),
      image('cover', 'Cover picture'),
      hidden,
    ],
  },
};

const BLOCKS = ['hero', 'projects', 'experience', 'skills', 'education', 'notes', 'quotes', 'text', 'contact'];
const only = (...types) => ({ when: (block) => types.includes(block.type) });

// JSON files. `root` names the list when the whole file is a list.
export const documents = {
  'content/settings/home.json': {
    label: 'home page', color: '#6a00ff',
    fields: [list('sections', 'Blocks, in order', {
      item: 'block', name: (b) => `${b.title || b.type}${b.visible === false ? ' · hidden' : ''}`,
      blank: { type: 'text', id: '', visible: true, title: '' },
      fields: [
        select('type', 'Kind of block', { options: BLOCKS, redraw: true }),
        text('id', 'Address (used as /#address)', { required: true }),
        bool('visible', 'Shown', { initial: true }),
        text('title', 'Heading'),
        text('nav', 'Menu label (empty = not in the menu)'),
        text('intro', 'Intro line', only('experience', 'skills', 'education', 'projects', 'quotes', 'contact', 'notes', 'text')),
        area('body', 'Text', only('hero', 'text')),
        text('badge', 'Small badge', only('hero')),
        list('highlights', 'Highlight tiles', { item: 'tile', ...only('hero'), fields: [text('value', 'Big text', { required: true }), text('label', 'Small text', { required: true }), color('color', 'Tile colour', { optional: true })] }),
        color('resumeColor', 'Résumé tile colour', { optional: true, ...only('hero') }),
        color('workColor', '“All work” tile colour', { optional: true, ...only('hero') }),
        color('featuredColor', 'Featured project tile colour', { optional: true, ...only('hero') }),
        color('tileColor', 'Tile colour', { optional: true, ...only('contact', 'notes', 'education') }),
        select('category', 'Which projects', { options: ['', 'engineering', 'software'], ...only('projects') }),
        number('limit', 'How many to show (0 = all)', only('projects', 'notes')),
      ],
    })],
  },
  'content/settings/site.json': {
    label: 'site settings', color: '#4a4f58',
    fields: [
      text('name', 'Name', { required: true }),
      text('role', 'Role', { required: true }),
      area('description', 'Description for search engines', { required: true }),
      text('location', 'Location'),
      text('email', 'Email'),
      text('phone', 'Phone'),
      file('resume', 'Résumé (PDF)', { accept: 'application/pdf' }),
      links,
      image('shareImage', 'Picture shown when the link is shared'),
      text('footer', 'Footer text'),
      select('layout', 'Layout', { options: ['panorama', 'stacked'] }),
      { key: 'theme', type: 'group', label: 'Accent colour', fields: [color('accent', 'Light mode'), color('accentDark', 'Dark mode')] },
      list('disciplines', 'Disciplines', { item: 'discipline', fields: [text('id', 'Short id', { required: true }), text('label', 'Name', { required: true }), color('color', 'Colour')] }),
    ],
  },
  'content/data/experience.json': {
    label: 'experience', color: '#00706f', root: 'items',
    fields: [list('items', 'Jobs, newest first', { item: 'job', name: (x) => x.role, fields: [
      text('role', 'Role', { required: true }), text('company', 'Company', { required: true }), text('period', 'Period', { required: true }), lines('points', 'Points (one per line)'),
    ] })],
  },
  'content/data/education.json': {
    label: 'education', color: '#a20025', root: 'items',
    fields: [list('items', 'Qualifications', { item: 'qualification', name: (x) => x.degree, fields: [
      text('id', 'Short name (stories point to it, e.g. tkm)', { required: true }), text('degree', 'Degree', { required: true }), text('field', 'Field', { required: true }), text('institution', 'Institution', { required: true }), text('year', 'Year', { required: true }), image('image', 'Picture'),
    ] })],
  },
  'content/data/skills.json': {
    label: 'skills', color: '#0050ef', root: 'items',
    fields: [list('items', 'Groups', { item: 'group', name: (x) => x.category, fields: [
      text('category', 'Group name', { required: true }), lines('items', 'Skills (one per line)'),
    ] })],
  },
  'content/data/quotes.json': {
    label: 'quotes', color: '#a84700', root: 'items',
    fields: [list('items', 'Quotes', { item: 'quote', name: (x) => x.name, fields: [
      text('name', 'Name', { required: true }), text('role', 'Role'), text('company', 'Company'), area('quote', 'Quote', { required: true }),
    ] })],
  },
};

// Windows Phone style colours, all dark enough for white text.
export const SWATCHES = {
  cobalt: '#0050ef', indigo: '#6a00ff', violet: '#9900e6', magenta: '#c2006b', crimson: '#a20025', red: '#cc1100',
  orange: '#a84700', brown: '#7a5230', olive: '#5b6e4f', green: '#007a00', teal: '#00706f', steel: '#4a4f58', black: '#1f1f1f',
};

// How readable white text is on a colour: 4.5 or more is comfortable.
export function contrastWithWhite(hex) {
  if (!/^#[0-9a-f]{6}$/i.test(hex)) return 0;
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255)
    .map((c) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
  return 1.05 / (0.2126 * r + 0.7152 * g + 0.0722 * b + 0.05);
}

// Everything that would stop the site from building, in plain words.
export function problems(fields, data, where = '') {
  const out = [];
  for (const f of fields) {
    if (f.when && !f.when(data)) continue;
    const value = data?.[f.key];
    const label = where + f.label;
    if (f.required && !String(value ?? '').trim()) out.push(`${label} is empty`);
    if (f.type === 'color' && value && !/^#[0-9a-f]{6}$/i.test(value)) out.push(`${label} must look like #0050ef`);
    if (f.type === 'date' && value && !/^\d{4}-\d{2}-\d{2}/.test(value)) out.push(`${label} must be a date`);
    if (f.type === 'group') out.push(...problems(f.fields, value || {}, `${label} › `));
    if (f.type === 'list') (value || []).forEach((item, i) => out.push(...problems(f.fields, item, `${f.item} ${i + 1} › `)));
  }
  return out;
}
