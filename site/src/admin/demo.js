// Practice mode (npm run dev, then /admin?demo): your content in a pretend repository
// kept in this browser. Nothing is sent anywhere. Never part of the built site, because
// app.js only loads it during development.
import { fakeGitHub } from './fake-github.js';
import { repository } from './github.js';
import { toBase64 } from './files.js';

const text = import.meta.glob('../../content/**/*.{md,json}', { query: '?raw', import: 'default', eager: true });
const uploads = import.meta.glob('../../public/uploads/*', { query: '?inline', import: 'default', eager: true });

export function demo() {
  let saved = null;
  try { saved = JSON.parse(localStorage.getItem('demo')); } catch {}
  const files = {};
  if (!saved) {
    for (const [path, value] of Object.entries(text)) files[path.replace('../../', 'site/')] = toBase64(value);
    for (const [path, url] of Object.entries(uploads)) files[path.replace('../../', 'site/')] = url.split(',')[1];
  }
  const github = fakeGitHub(files, saved);
  return {
    repo: repository({ owner: 'practice', repo: 'practice', token: 'none', fetch: github.fetch }),
    persist: () => { try { localStorage.setItem('demo', JSON.stringify(github.db)); } catch {} },
  };
}
