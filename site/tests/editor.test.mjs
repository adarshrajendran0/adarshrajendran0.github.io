// The editor's save and publish logic, run against the pretend GitHub.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { repository, Conflict } from '../src/admin/github.js';
import { fakeGitHub } from '../src/admin/fake-github.js';
import { toBase64, fromBase64, readMarkdown, writeMarkdown, slug } from '../src/admin/files.js';
import { documents, collections, problems } from '../src/admin/fields.js';

const A = 'content/projects/a.md';
const start = () => {
  const github = fakeGitHub({ [`site/${A}`]: toBase64('one'), 'site/src/code.js': toBase64('code') });
  const repo = repository({ owner: 'o', repo: 'r', token: 't', fetch: github.fetch });
  const published = (path) => {
    const sha = github.db.trees[github.db.commits[github.db.refs.main].tree][`site/${path}`];
    return sha && fromBase64(github.db.blobs[sha]);
  };
  return { github, repo, published };
};
const put = async (repo, path, text) => {
  const state = await repo.load();
  await repo.save([{ path, base64: text === null ? null : toBase64(text), was: state.files[path] }], 'x');
};

test('saving does not change the live site; publishing does', async () => {
  const { repo, published } = start();
  await put(repo, A, 'two');
  await put(repo, 'content/projects/b.md', 'new');
  assert.equal(published(A), 'one');
  assert.deepEqual((await repo.load()).pending.map((p) => p.kind), ['changed', 'new']);
  assert.equal(await repo.publish('go'), 2);
  assert.equal(published(A), 'two');
  assert.equal(published('content/projects/b.md'), 'new');
  assert.equal((await repo.load()).pending.length, 0);
});

test('discard and delete', async () => {
  const { repo, published } = start();
  await put(repo, A, 'two');
  await repo.discard(A);
  assert.equal((await repo.load()).pending.length, 0);
  await put(repo, A, null);
  assert.equal(published(A), 'one');
  await repo.publish('go');
  assert.equal(published(A), undefined);
});

test('a save based on an old version is refused', async () => {
  const { repo } = start();
  const { files } = await repo.load();
  await put(repo, A, 'from the phone');
  await assert.rejects(repo.save([{ path: A, base64: toBase64('from the laptop'), was: files[A] }], 'x'), Conflict);
});

test('code changes on main reach drafts without losing or reverting anything', async () => {
  const { github, repo, published } = start();
  await put(repo, A, 'two');
  const outside = repository({ owner: 'o', repo: 'r', token: 't', fetch: github.fetch, prefix: 'site/', drafts: 'main' });
  await put(outside, 'content/projects/c.md', 'committed elsewhere');
  assert.deepEqual((await repo.load()).pending.map((p) => p.path), [A]);
  await repo.publish('go');
  assert.equal(published('content/projects/c.md'), 'committed elsewhere');
  assert.equal(published(A), 'two');
});

test('every content file survives being read and written by the editor', () => {
  for (const folder of Object.keys(collections)) {
    for (const name of readdirSync(`content/${folder}`)) {
      const first = readMarkdown(readFileSync(`content/${folder}/${name}`, 'utf8'));
      const second = readMarkdown(writeMarkdown(first));
      assert.deepEqual(second.data, first.data, name);
      assert.equal(second.body.trim(), first.body.trim(), name);
      assert.deepEqual(problems(collections[folder].fields, first.data), [], name);
    }
  }
  for (const [path, doc] of Object.entries(documents)) {
    const value = JSON.parse(readFileSync(path, 'utf8'));
    assert.deepEqual(problems(doc.fields, doc.root ? { [doc.root]: value } : value), [], path);
  }
});

test('text with accents and symbols is kept; titles make safe file names', () => {
  const text = 'résumé – ρV² "quoted"';
  assert.equal(fromBase64(toBase64(text)), text);
  assert.equal(slug('  Wing: Lift & Drag (v2)! '), 'wing-lift-drag-v2');
  assert.deepEqual(problems(collections.log.fields, { title: '', date: 'soon' }), ['Title is empty', 'Date must be a date', 'Belongs to project is empty']);
});

test('a story must say which qualification it sits under', () => {
  assert.deepEqual(problems(collections.stories.fields, { title: 'x' }), ['Shown under which qualification is empty']);
  assert.deepEqual(problems(collections.stories.fields, { title: 'x', school: 'tkm' }), []);
});

test('tile colours: offered ones are readable, mistyped ones are refused', async () => {
  const { SWATCHES, contrastWithWhite } = await import('../src/admin/fields.js');
  for (const [name, hex] of Object.entries(SWATCHES)) assert.ok(contrastWithWhite(hex) >= 4.5, name);
  const home = documents['content/settings/home.json'];
  const block = { type: 'hero', id: 'top', resumeColor: 'blue' };
  assert.match(problems(home.fields, { sections: [block] }).join(), /must look like/);
});

test('a project can be listed under more than one discipline', () => {
  const field = collections.projects.fields.find((f) => f.key === 'also');
  assert.equal(field.type, 'multi');
  assert.deepEqual(collections.projects.blank.also, []);
});
