// A pretend GitHub, enough of it for the editor. Used by the tests and by practice mode,
// so the real code in github.js runs without a token and without touching the repository.

const hash = (text) => {
  let a = 0x811c9dc5, b = 0x01000193;
  for (let i = 0; i < text.length; i++) {
    a = Math.imul(a ^ text.charCodeAt(i), 0x01000193);
    b = Math.imul(b ^ text.charCodeAt(i), 0x85ebca6b);
  }
  return (a >>> 0).toString(16).padStart(8, '0') + (b >>> 0).toString(16).padStart(8, '0') + text.length.toString(16);
};

// files: { 'site/content/...': base64 }
export function fakeGitHub(files, restored) {
  const db = restored || { blobs: {}, trees: {}, commits: {}, refs: {} };

  const put = (kind, value) => {
    const sha = hash(kind + JSON.stringify(value));
    db[kind][sha] = value;
    return sha;
  };
  if (!restored) {
    const tree = Object.fromEntries(Object.entries(files).map(([path, b64]) => [path, put('blobs', b64)]));
    db.refs.main = put('commits', { tree: put('trees', tree), parents: [], message: 'start' });
  }

  const ancestors = (sha) => {
    const seen = new Set();
    for (let queue = [sha]; queue.length; ) {
      const next = queue.shift();
      if (!seen.has(next)) { seen.add(next); queue.push(...db.commits[next].parents); }
    }
    return seen;
  };

  const reply = (status, body) => ({ ok: status < 400, status, json: async () => body });

  const send = async (url, { method, body }) => {
    const path = new URL(url).pathname.replace(/^\/repos\/[^/]+\/[^/]+/, '');
    const data = body ? JSON.parse(body) : null;
    let m;
    if (method === 'GET' && (m = path.match(/^\/git\/ref\/heads\/(.+)$/))) {
      return db.refs[m[1]] ? reply(200, { object: { sha: db.refs[m[1]] } }) : reply(404, {});
    }
    if (method === 'POST' && path === '/git/refs') {
      db.refs[data.ref.replace('refs/heads/', '')] = data.sha;
      return reply(201, {});
    }
    if (method === 'PATCH' && (m = path.match(/^\/git\/refs\/heads\/(.+)$/))) {
      if (!data.force && !ancestors(data.sha).has(db.refs[m[1]])) return reply(422, {});
      db.refs[m[1]] = data.sha;
      return reply(200, {});
    }
    if (method === 'GET' && (m = path.match(/^\/git\/commits\/(.+)$/))) return reply(200, { tree: { sha: db.commits[m[1]].tree } });
    if (method === 'GET' && (m = path.match(/^\/git\/trees\/(.+)$/))) {
      return reply(200, { tree: Object.entries(db.trees[m[1]]).map(([p, sha]) => ({ path: p, sha, type: 'blob' })) });
    }
    if (method === 'GET' && (m = path.match(/^\/git\/blobs\/(.+)$/))) return reply(200, { content: db.blobs[m[1]] });
    if (method === 'POST' && path === '/git/blobs') return reply(201, { sha: put('blobs', data.content) });
    if (method === 'POST' && path === '/git/trees') {
      const tree = { ...db.trees[data.base_tree] };
      for (const e of data.tree) {
        if (e.sha === null) delete tree[e.path];
        else tree[e.path] = e.sha;
      }
      return reply(201, { sha: put('trees', tree) });
    }
    if (method === 'POST' && path === '/git/commits') return reply(201, { sha: put('commits', data) });
    if (method === 'POST' && path === '/merges') {
      const ours = db.refs[data.base], theirs = db.refs[data.head];
      if (ancestors(ours).has(theirs)) return reply(204, {});
      const older = ancestors(ours);
      const common = [...ancestors(theirs)].find((c) => older.has(c));
      const [o, a, b] = [common, ours, theirs].map((c) => db.trees[db.commits[c].tree]);
      const tree = {};
      for (const p of new Set([...Object.keys(a), ...Object.keys(b)])) {
        if (a[p] !== o[p] && b[p] !== o[p] && a[p] !== b[p]) return reply(409, {});
        const pick = a[p] !== o[p] ? a[p] : b[p];
        if (pick) tree[p] = pick;
      }
      db.refs[data.base] = put('commits', { tree: put('trees', tree), parents: [ours, theirs], message: data.commit_message });
      return reply(201, {});
    }
    return reply(404, {});
  };

  return { fetch: send, db };
}
