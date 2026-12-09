// The editor's screens. Everything it knows about the content is in fields.js.
import { repository } from './github.js';
import { collections, documents, problems, SWATCHES, contrastWithWhite } from './fields.js';
import { toBase64, fromBase64, readMarkdown, writeMarkdown, writeJson, slug } from './files.js';
import { el, tile, projectTile, noteTile, storyTile, logRow, published, documentLook } from './look.js';

const REPO = 'adarshrajendran0/adarshrajendran0.github.io';
const app = document.getElementById('app');
const practice = import.meta.env.DEV && new URLSearchParams(location.search).has('demo');
let repo;       // the connection
let state;      // { files, pending, ... } from the last load
let persist = () => {};
const texts = new Map(); // blob sha -> base64

// ---------- small helpers ----------
function h(tag, props = {}, ...children) {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(props || {})) {
    if (v === undefined || v === null || v === false) continue;
    if (k.startsWith('on')) el.addEventListener(k.slice(2), v);
    else if (k === 'class') el.className = v;
    else if (k in el && k !== 'list') el[k] = v;
    else el.setAttribute(k, v);
  }
  el.append(...children.flat().filter((c) => c !== null && c !== undefined && c !== false));
  return el;
}
const store = {
  get: (k) => { try { return localStorage.getItem(k); } catch { return null; } },
  set: (k, v) => { try { localStorage.setItem(k, v); } catch {} },
  drop: (k) => { try { localStorage.removeItem(k); } catch {} },
};
const scratch = (path) => `edit:${practice ? 'demo:' : ''}${path}`; // unsaved typing, kept on this device
let noteTimer;
function say(message, bad = false) {
  const box = document.getElementById('note');
  box.textContent = message;
  box.className = bad ? 'bad show' : 'show';
  clearTimeout(noteTimer);
  noteTimer = setTimeout(() => { box.className = ''; }, bad ? 9000 : 3500);
}
// A button that must be pressed twice for anything that loses work or goes public.
function sure(label, again, action, cls = '') {
  let armed;
  const button = h('button', { type: 'button', class: cls, onclick: async () => {
    if (!armed) {
      button.textContent = again;
      button.classList.add('armed');
      armed = setTimeout(() => { armed = 0; button.textContent = label; button.classList.remove('armed'); }, 4000);
      return;
    }
    clearTimeout(armed);
    armed = 0;
    await busy(button, action);
  } }, label);
  return button;
}
async function busy(button, action) {
  button.disabled = true;
  try { await action(); } catch (error) { say(error.message, true); } finally { button.disabled = false; }
}
const run = (label, action, cls = '') => {
  const button = h('button', { type: 'button', class: cls, onclick: () => busy(button, action) }, label);
  return button;
};

async function refresh() { state = await repo.load(); persist(); }
async function content(path) {
  const sha = state.files[path];
  if (!texts.has(sha)) texts.set(sha, await repo.read(sha));
  return texts.get(sha);
}
const isPending = (path) => state.pending.find((p) => p.path === path);
const inFolder = (folder) => Object.keys(state.files).filter((p) => p.startsWith(`content/${folder}/`) && p.endsWith('.md')).sort();

function screen(title, back, ...children) {
  document.body.classList.remove('wide');
  app.replaceChildren(
    h('header', {},
      back && h('a', { class: 'round', href: back, 'aria-label': 'Back' }, '←'),
      h('h1', {}, title),
      practice && h('span', { class: 'practice' }, 'practice mode'),
    ),
    ...children.flat().filter(Boolean),
  );
  scrollTo(0, 0);
}

// ---------- screens ----------
function home() {
  const pending = state.pending;
  screen('editor', null,
    h('section', { class: 'publish' },
      h('h2', {}, pending.length ? `${pending.length} saved, not yet live` : 'everything is published'),
      pending.length > 0 && h('ul', { class: 'list' }, pending.map((p) => h('li', {},
        h('a', { href: p.kind === 'deleted' ? '#/' : editorLink(p.path) }, nameOf(p.path)),
        h('span', { class: 'tag' }, p.kind),
        sure('discard', 'really discard?', async () => {
          await repo.discard(p.path);
          store.drop(scratch(p.path));
          await refresh();
          home();
          say('Back to the published version');
        }, 'small'),
      ))),
      pending.length > 0 && sure('publish', 'tap again to publish', async () => {
        const count = await repo.publish('Publish from the editor');
        await refresh();
        home();
        say(`Published ${count} ${count === 1 ? 'change' : 'changes'}. The site updates in a minute or two.`);
      }, 'primary'),
    ),
    h('div', { class: 'menu' },
      Object.entries(collections).map(([key, c]) => h('a', { href: `#/list/${key}`, style: `--tile:${c.color}` }, h('b', {}, c.label), h('span', {}, `${inFolder(key).length} ${inFolder(key).length === 1 ? 'item' : 'items'}`))),
      Object.entries(documents).map(([path, d]) => h('a', { href: `#/doc/${path}`, style: `--tile:${d.color}` }, h('b', {}, d.label))),
      h('a', { href: '#/files', style: '--tile:#007a00' }, h('b', {}, 'files & pictures')),
    ),
    h('p', { class: 'muted' }, 'Saved drafts are not shown on the site, but anyone can read them in the public repository. Never save confidential details.'),
    h('p', {}, sure(practice ? 'reset practice' : 'forget this device', 'tap again', async () => {
      if (practice) store.drop('demo'); else store.drop('token');
      location.reload();
    }, 'small')),
  );
}

const nameOf = (path) => documents[path]?.label || path.replace(/^content\/|^public\/uploads\//, '').replace(/\.md$/, '');
const editorLink = (path) => (documents[path] ? `#/doc/${path}` : path.startsWith('content/') ? `#/item/${path}` : '#/files');

async function list(key) {
  const c = collections[key];
  const items = await Promise.all(inFolder(key).map(async (path) => ({ path, ...readMarkdown(fromBase64(await content(path))).data })));
  items.sort((a, b) => (key === 'log' ? String(b.date).localeCompare(String(a.date)) : (a.order ?? 100) - (b.order ?? 100)));
  const input = h('input', { type: 'text', placeholder: `title of the new ${c.one}` });
  screen(c.label, '#/',
    h('form', { class: 'new', onsubmit: (e) => {
      e.preventDefault();
      const title = input.value.trim();
      const name = slug(title);
      if (!name) return say('Type a title first', true);
      const path = `content/${key}/${name}.md`;
      if (state.files[path]) return say('Something with this title exists already', true);
      const data = { ...structuredClone(c.blank), title };
      if (key === 'log') data.date = new Date().toISOString().slice(0, 10);
      store.set(scratch(path), JSON.stringify({ data, body: '' }));
      location.hash = `#/item/${path}`;
    } }, input, h('button', { type: 'submit' }, 'new')),
    await itemsAsOnSite(key, items),
  );
}

// Projects, posts and stories as their tiles, project logs as rows.
async function itemsAsOnSite(key, items) {
  const m = await model();
  const flag = (i) => [i.draft && 'hidden', isPending(i.path) && 'not yet live'].filter(Boolean).join(' · ');
  if (key === 'log') {
    return h('ol', { class: 'look rows' }, items.map((i) => {
      const row = logRow(i);
      row.querySelector('h3').replaceChildren(h('a', { href: `#/item/${i.path}` }, i.title || nameOf(i.path)));
      row.querySelector('div').append(h('p', { class: 'muted' }, i.project ? `in ${i.project}` : 'not attached to a project: the site leaves it out'));
      if (flag(i)) row.append(h('span', { class: 'tag' }, flag(i)));
      return row;
    }));
  }
  const section = m.sections.find((s) => s.type === 'notes');
  const extra = (i) => ({ href: `#/item/${i.path}`, flag: flag(i), picture });
  const draw = key === 'projects' ? (i) => projectTile({ ...i, draft: false }, m.site, extra(i))
    : key === 'stories' ? (i) => storyTile(i, m, extra(i))
    : (i) => noteTile(i, section, extra(i));
  return h('div', { class: 'look' }, h('div', { class: 'tiles' }, items.map(draw)));
}

// ---------- everything the previews need ----------
async function model() {
  const json = async (path) => JSON.parse(fromBase64(await content(path)));
  const folder = (name) => Promise.all(inFolder(name).map(async (path) => ({ path, ...readMarkdown(fromBase64(await content(path))).data })));
  const [site, home, experience, education, skills, quotes, projects, log, notes, stories] = await Promise.all([
    json('content/settings/site.json'), json('content/settings/home.json'), json('content/data/experience.json'), json('content/data/education.json'),
    json('content/data/skills.json'), json('content/data/quotes.json'), folder('projects'), folder('log'), folder('notes'), folder('stories'),
  ]);
  return { site, sections: home.sections, experience, education, skills, quotes, projects, log, notes, stories };
}

// What the thing being edited looks like, with the typing that is not saved yet.
function lookOf(path, value, m, pick) {
  const doc = documents[path];
  if (doc) {
    const now = { ...m };
    if (path.endsWith('site.json')) now.site = value;
    else if (path.endsWith('home.json')) now.sections = value.sections;
    else now[path.split('/').pop().replace('.json', '')] = value[doc.root];
    return documentLook(path, now, picture, pick);
  }
  const item = value.data;
  const kind = path.split('/')[1];
  if (kind === 'log') return [el('ol', { class: 'rows' }, logRow(item))];
  const section = m.sections.find((s) => s.type === 'notes');
  const draw = (extra) => (kind === 'projects'
    ? projectTile({ ...item, draft: false }, m.site, { picture, ...extra })
    : kind === 'stories' ? storyTile(item, m, { picture, ...extra })
    : noteTile(item, section, { picture, ...extra }));
  const flips = kind === 'notes' || kind === 'stories' || (item.tile && item.tile !== 'small');
  return [el('div', { class: 'tiles' }, draw(), flips && item.summary && draw({ showBack: true })),
    item.draft && el('p', { class: 'muted' }, 'Hidden: not on the site.'),
    flips && item.summary && el('p', { class: 'muted' }, 'The tile flips between these two.')];
}

// One editing screen for both a Markdown item and a JSON file.
async function edit(path) {
  const doc = documents[path];
  const key = path.split('/')[1];
  const spec = doc || collections[key];
  if (!spec) return home();
  const was = state.files[path];
  const kept = JSON.parse(store.get(scratch(path)) || 'null');
  if (!was && !kept) return home();

  let value;
  if (was) {
    const text = fromBase64(await content(path));
    value = doc ? JSON.parse(text) : readMarkdown(text);
    if (doc?.root) value = { [doc.root]: value };
  }
  const stale = kept && kept.was !== was; // the saved file moved on since this typing was kept
  if (kept && !stale) value = doc ? kept.data : { data: kept.data, body: kept.body };

  const data = doc ? value : value.data;
  const options = {
    disciplines: [['', 'none'], ...JSON.parse(fromBase64(await content('content/settings/site.json'))).disciplines.map((d) => [d.id, d.label])],
    projects: [['', 'none'], ...inFolder('projects').map((p) => { const id = p.slice(17, -3); return [id, id]; })],
    schools: [['', 'none'], ...JSON.parse(fromBase64(await content('content/data/education.json'))).filter((e) => e.id).map((e) => [e.id, `${e.degree}, ${e.institution}`])],
  };

  const m = await model();
  const look = h('div', { class: 'look' });
  // tapping a block in the home page preview opens that block's settings
  const pick = (i) => {
    const target = form.querySelectorAll(':scope > fieldset > details')[i];
    if (!target) return;
    target.open = true;
    target.scrollIntoView({ block: 'start', behavior: 'smooth' });
  };
  let waiting;
  const redrawLook = () => {
    const top = look.scrollTop;
    look.replaceChildren(...lookOf(path, value, m, pick).filter(Boolean));
    look.scrollTop = top;
  };

  const status = h('span', { class: 'muted' }, stale ? '' : kept && was ? 'restored what you had not saved' : was ? 'saved' : 'new, not saved yet');
  const changed = () => {
    status.textContent = 'not saved yet';
    store.set(scratch(path), JSON.stringify(doc ? { was, data: value } : { was, data: value.data, body: value.body }));
    clearTimeout(waiting);
    waiting = setTimeout(redrawLook, 150);
  };

  const form = h('div', { class: 'form' });
  const draw = () => form.replaceChildren(...fieldsFor(spec.fields, data, changed, options, draw), doc ? '' : markdown(value, changed));
  draw();

  const save = async () => {
    const wrong = problems(spec.fields, data);
    if (wrong.length) return say(`Not saved: ${wrong.slice(0, 3).join(', ')}`, true);
    const text = doc ? writeJson(doc.root ? value[doc.root] : value) : writeMarkdown(value);
    await repo.save([{ path, base64: toBase64(text), was }], `Save ${nameOf(path)}`);
    store.drop(scratch(path));
    await refresh();
    await edit(path);
    say('Saved. Publish from the editor home to make it live.');
  };

  screen(doc ? doc.label : data.title || nameOf(path), doc ? '#/' : `#/list/${key}`,
    stale && h('div', { class: 'warning' },
      h('p', {}, 'This was changed somewhere else after you typed here. You are seeing the newer version.'),
      sure('throw my old typing away', 'really?', async () => { store.drop(scratch(path)); await edit(path); }, 'small'),
    ),
    h('div', { class: doc ? 'split' : '' },
      h('details', { class: 'looks', open: true }, h('summary', {}, path.endsWith('home.json') ? 'how it looks · tap a block to edit it' : 'how it looks'), look),
      form),
    h('footer', {},
      status,
      run('save', save, 'primary'),
      kept && !stale && sure('undo typing', 'really?', async () => {
        store.drop(scratch(path));
        if (was) await edit(path); else location.hash = '#/';
      }),
      !doc && was && sure('delete', 'tap again to delete', async () => {
        await repo.save([{ path, base64: null, was }], `Delete ${nameOf(path)}`);
        store.drop(scratch(path));
        await refresh();
        location.hash = '#/';
        say('Deleted in drafts. Publish to remove it from the site.');
      }),
    ),
  );
  document.body.classList.toggle('wide', Boolean(doc));
  redrawLook();
}

// ---------- form fields ----------
function fieldsFor(fields, data, changed, options, redraw) {
  return fields.filter((f) => !f.when || f.when(data)).map((f) => field(f, data, changed, options, redraw));
}

function field(f, data, changed, options, redraw) {
  const set = (v) => { data[f.key] = v; changed(); };
  const wrap = (...inner) => h('label', {}, h('span', {}, f.label), ...inner);
  const value = data[f.key];

  if (f.type === 'group') {
    data[f.key] ??= {};
    return h('fieldset', {}, h('legend', {}, f.label), fieldsFor(f.fields, data[f.key], changed, options, redraw));
  }
  if (f.type === 'list') return listField(f, data, changed, options, redraw);
  if (f.type === 'bool') {
    return h('label', { class: 'check' }, h('input', { type: 'checkbox', checked: value ?? f.initial ?? false, onchange: (e) => set(e.target.checked) }), h('span', {}, f.label));
  }
  if (f.type === 'multi') {
    const chosen = new Set(value || []);
    return h('fieldset', { class: 'multi' }, h('legend', {}, f.label),
      options[f.options].filter(([v]) => v && v !== data.discipline).map(([v, label]) => h('label', { class: 'check' },
        h('input', { type: 'checkbox', checked: chosen.has(v), onchange: (e) => { e.target.checked ? chosen.add(v) : chosen.delete(v); data[f.key] = [...chosen]; changed(); } }),
        h('span', {}, label))));
  }
  if (f.type === 'textarea') return wrap(h('textarea', { rows: 4, value: value ?? '', oninput: (e) => set(e.target.value) }));
  if (f.type === 'lines') {
    return wrap(h('textarea', { rows: Math.max(3, (value?.length || 0) + 1), value: (value || []).join('\n'), oninput: (e) => set(e.target.value.split('\n').map((s) => s.trim()).filter(Boolean)) }));
  }
  if (f.type === 'number') {
    return wrap(h('input', { type: 'number', inputMode: 'numeric', value: value ?? '', oninput: (e) => { if (e.target.value === '') delete data[f.key]; else data[f.key] = Number(e.target.value); changed(); } }));
  }
  if (f.type === 'select') {
    const choices = (typeof f.options === 'string' ? options[f.options] : f.options.map((o) => [o, o || 'all'])).slice();
    if (value && !choices.some(([v]) => v === value)) choices.push([value, value]);
    const select = h('select', { onchange: (e) => { set(e.target.value); if (f.redraw) redraw(); } }, choices.map(([v, label]) => h('option', { value: v }, label)));
    select.value = value ?? choices[0][0];
    return wrap(select);
  }
  if (f.type === 'color') return colorField(f, data, changed);
  if (f.type === 'image' || f.type === 'file') return uploadField(f, data, changed);
  return wrap(h('input', {
    type: f.type === 'date' ? 'date' : 'text',
    value: f.type === 'date' ? String(value ?? '').slice(0, 10) : value ?? '',
    oninput: (e) => set(e.target.value),
  }));
}

// Swatches to tap, plus any other colour. Optional colours can go back to the default.
function colorField(f, data, changed) {
  const warning = h('p', { class: 'muted' });
  const chips = [...(f.optional ? [['default', '']] : []), ...Object.entries(SWATCHES)].map(([name, hex]) =>
    h('button', { type: 'button', class: hex ? 'chip' : 'chip none', title: name, 'aria-label': name, style: hex ? `--chip:${hex}` : '', onclick: () => set(hex) }, hex ? '' : 'default'));
  const picker = h('input', { type: 'color', 'aria-label': 'Any other colour', oninput: (e) => set(e.target.value) });
  const code = h('input', { type: 'text', placeholder: f.optional ? 'default' : '#0050ef', 'aria-label': 'Colour code', oninput: (e) => set(e.target.value.trim(), true) });
  const show = (typing) => {
    const value = data[f.key] || '';
    if (!typing) code.value = value;
    if (/^#[0-9a-f]{6}$/i.test(value)) picker.value = value.toLowerCase();
    chips.forEach((c) => c.setAttribute('aria-pressed', String((c.style.getPropertyValue('--chip') || '') === value)));
    warning.textContent = value && contrastWithWhite(value) > 0 && contrastWithWhite(value) < 4.5 ? 'White text will be hard to read on this colour.' : '';
  };
  function set(value, typing) {
    if (value || !f.optional) data[f.key] = value;
    else delete data[f.key];
    changed();
    show(typing);
  }
  show();
  return h('div', { class: 'colour' }, h('span', {}, f.label), h('div', { class: 'swatches' }, chips), h('div', { class: 'pair' }, picker, code), warning);
}

function listField(f, data, changed, options, redraw) {
  const items = (data[f.key] ??= []);
  const box = h('fieldset', {}, h('legend', {}, f.label));
  const open = new WeakSet();
  const draw = () => {
    box.replaceChildren(box.firstChild, ...items.map((item, i) => {
      const title = () => f.name?.(item) || item.label || item.value || `${f.item} ${i + 1}`;
      const summary = h('summary', {}, title());
      const move = (by) => { items.splice(i + by, 0, ...items.splice(i, 1)); changed(); draw(); };
      const body = h('div', { class: 'form' });
      const inner = () => body.replaceChildren(...fieldsFor(f.fields, item, () => { summary.textContent = title(); changed(); }, options, inner));
      inner();
      const details = h('details', { open: open.has(item), ontoggle: () => (details.open ? open.add(item) : open.delete(item)) },
        summary, body,
        h('div', { class: 'tools' },
          h('button', { type: 'button', disabled: i === 0, onclick: () => move(-1) }, '↑ up'),
          h('button', { type: 'button', disabled: i === items.length - 1, onclick: () => move(1) }, '↓ down'),
          sure('remove', 'really remove?', async () => { items.splice(i, 1); changed(); draw(); }),
        ),
      );
      return details;
    }), h('button', { type: 'button', onclick: () => {
      const item = structuredClone(f.blank || {});
      items.push(item);
      open.add(item);
      changed();
      draw();
    } }, `add ${f.item}`));
  };
  draw();
  return box;
}

// ---------- pictures and files ----------
const extension = (path) => path.split('.').pop().toLowerCase();
const mime = (path) => ({ jpg: 'image/jpeg', jpeg: 'image/jpeg', png: 'image/png', webp: 'image/webp', gif: 'image/gif', svg: 'image/svg+xml', pdf: 'application/pdf' }[extension(path)]);

async function thumbnail(url) {
  const path = `public${url}`;
  if (!state.files[path] || !mime(path)?.startsWith('image/')) return null;
  return h('img', { src: `data:${mime(path)};base64,${await content(path)}`, alt: '' });
}

// Photos are shrunk before upload, which also removes the camera's location data.
async function prepare(file) {
  let blob = file;
  let name = file.name;
  if (/^image\/(jpeg|png|webp|heic|heif)$/.test(file.type)) {
    const bitmap = await createImageBitmap(file);
    const scale = Math.min(1, 1600 / Math.max(bitmap.width, bitmap.height));
    const canvas = h('canvas', { width: Math.round(bitmap.width * scale), height: Math.round(bitmap.height * scale) });
    canvas.getContext('2d').drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    const png = file.type === 'image/png';
    blob = await new Promise((done) => canvas.toBlob(done, png ? 'image/png' : 'image/jpeg', 0.85));
    name = name.replace(/\.\w+$/, png ? '.png' : '.jpg');
  }
  if (blob.size > 5 * 1024 * 1024) throw new Error('This file is over 5 MB. Make it smaller first.');
  const base64 = await new Promise((done) => {
    const reader = new FileReader();
    reader.onload = () => done(reader.result.split(',')[1]);
    reader.readAsDataURL(blob);
  });
  const ext = extension(name);
  return { name: `${slug(name.slice(0, -ext.length - 1)) || 'file'}.${ext}`, base64 };
}

async function upload(file) {
  const { name, base64 } = await prepare(file);
  const path = `public/uploads/${name}`;
  await repo.save([{ path, base64, was: state.files[path] }], `Upload ${name}`);
  await refresh();
  return `/uploads/${name}`;
}

function uploadField(f, data, changed) {
  const preview = h('div', { class: 'preview' });
  const show = async () => preview.replaceChildren((await thumbnail(data[f.key] || '')) || '');
  const select = h('select', { onchange: (e) => { data[f.key] = e.target.value; changed(); show(); } });
  const fill = () => {
    const kind = f.type === 'image' ? (p) => mime(p)?.startsWith('image/') : (p) => extension(p) === 'pdf';
    const urls = Object.keys(state.files).filter((p) => p.startsWith('public/uploads/') && kind(p)).map((p) => p.slice('public'.length));
    if (data[f.key] && !urls.includes(data[f.key])) urls.push(data[f.key]);
    select.replaceChildren(h('option', { value: '' }, 'none'), ...urls.map((u) => h('option', { value: u }, u.replace('/uploads/', ''))));
    select.value = data[f.key] || '';
  };
  const picker = h('input', { type: 'file', accept: f.accept || 'image/*', onchange: async (e) => {
    const file = e.target.files[0];
    if (!file) return;
    try {
      say('Uploading…');
      data[f.key] = await upload(file);
      changed();
      fill();
      show();
      say('Uploaded');
    } catch (error) { say(error.message, true); }
    e.target.value = '';
  } });
  fill();
  show();
  return h('label', {}, h('span', {}, f.label), select, picker, preview);
}

async function files() {
  const paths = Object.keys(state.files).filter((p) => p.startsWith('public/uploads/')).sort();
  const everything = (await Promise.all(Object.keys(state.files).filter((p) => p.startsWith('content/')).map(content))).map(fromBase64).join('\n');
  const rows = await Promise.all(paths.map(async (path) => {
    const url = path.slice('public'.length);
    const used = everything.includes(url);
    return h('li', {},
      (await thumbnail(url)) || h('span', { class: 'doc' }, extension(path)),
      h('span', {}, url),
      !used && h('span', { class: 'tag' }, 'unused'),
      isPending(path) && h('span', { class: 'tag live' }, 'not yet live'),
      !used && sure('delete', 'really delete?', async () => {
        await repo.save([{ path, base64: null, was: state.files[path] }], `Delete ${url}`);
        await refresh();
        await files();
      }, 'small'),
    );
  }));
  screen('files & pictures', '#/',
    h('p', { class: 'muted' }, 'Copy a name into your text as ![what it shows](/uploads/name.jpg)'),
    h('input', { type: 'file', accept: 'image/*,application/pdf', onchange: async (e) => {
      if (!e.target.files[0]) return;
      try { say('Uploading…'); await upload(e.target.files[0]); await files(); say('Uploaded'); } catch (error) { say(error.message, true); }
    } }),
    h('ul', { class: 'list files' }, rows),
  );
}

// ---------- writing ----------
let writing; // the open rich editor, if any

async function picture(src) {
  const path = `public${src}`;
  return src.startsWith('/') && state.files[path] ? `data:${mime(path)};base64,${await content(path)}` : src;
}

// Two views of the same text: formatted (with the equation editor) and plain Markdown.
function markdown(value, changed) {
  const holder = h('div', {}, h('p', { class: 'muted' }, 'Opening…'));
  const set = (body) => { if (body !== value.body) { value.body = body; changed(); } };
  let source = false;
  const toggle = h('button', { type: 'button', class: 'small', onclick: () => { source = !source; show(); } });
  const plain = () => h('textarea', { rows: 16, class: 'source', value: value.body, oninput: (e) => set(e.target.value) });
  const show = async () => {
    writing?.destroy();
    writing = null;
    toggle.textContent = source ? 'formatted view' : 'markdown view';
    if (source) return holder.replaceChildren(plain());
    try {
      const { writer } = await import('./writer.js');
      writing = await writer({
        markdown: value.body,
        onChange: set,
        picture,
        upload: async (file) => {
          try { say('Uploading…'); const src = await upload(file); say('Uploaded'); return src; } catch (error) { say(error.message, true); }
        },
      });
      holder.replaceChildren(writing.dom);
    } catch (error) {
      console.error(error);
      source = true;
      say('The formatted view could not open. Showing the Markdown.', true);
      holder.replaceChildren(plain());
    }
  };
  show();
  return h('div', { class: 'markdown' }, h('span', {}, 'Page text'), holder, toggle);
}

// ---------- start ----------
async function route() {
  const [, kind, ...rest] = location.hash.split('/');
  const path = rest.join('/');
  writing?.destroy();
  writing = null;
  try {
    if (kind === 'list' && collections[path]) await list(path);
    else if (kind === 'doc' || kind === 'item') await edit(path);
    else if (kind === 'files') await files();
    else home();
  } catch (error) { say(error.message, true); }
}

function signIn(problem) {
  const where = h('input', { type: 'text', value: store.get('repo') || REPO, autocomplete: 'off' });
  const token = h('input', { type: 'password', autocomplete: 'off', placeholder: 'github_pat_…' });
  screen('editor', null,
    problem && h('p', { class: 'warning' }, problem),
    h('form', { class: 'form', onsubmit: (e) => {
      e.preventDefault();
      store.set('repo', where.value.trim());
      store.set('token', token.value.trim());
      start();
    } },
      h('label', {}, h('span', {}, 'Repository'), where),
      h('label', {}, h('span', {}, 'Access token'), token),
      h('button', { type: 'submit', class: 'primary' }, 'open'),
    ),
    h('details', {}, h('summary', {}, 'How to get a token'),
      h('ol', {},
        h('li', {}, 'On GitHub: Settings → Developer settings → Fine-grained tokens → Generate new token.'),
        h('li', {}, 'Repository access: only this repository.'),
        h('li', {}, 'Permissions: Contents → Read and write. Nothing else.'),
        h('li', {}, 'Set an expiry date, create it, and paste it above. It stays on this device only.'),
      )),
  );
}

async function start() {
  app.replaceChildren(h('p', {}, 'Opening…'));
  try {
    if (practice) {
      const { demo } = await import('./demo.js');
      ({ repo, persist } = demo());
    } else {
      const token = store.get('token');
      if (!token) return signIn();
      const [owner, name] = (store.get('repo') || REPO).split('/');
      repo = repository({ owner, repo: name, token });
    }
    await refresh();
  } catch (error) {
    return signIn(error.message);
  }
  addEventListener('hashchange', route);
  route();
}

start();
