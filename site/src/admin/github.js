// Talks to the repository. "Save" commits to the drafts branch, which the site is never
// built from. "Publish" copies the saved files to the main branch in one commit.

export const EDITABLE = ['content/', 'public/uploads/'];

export class Conflict extends Error {}

export function repository({ owner, repo, token, prefix = 'site/', main = 'main', drafts = 'drafts', fetch: send = globalThis.fetch.bind(globalThis) }) {
  const base = `https://api.github.com/repos/${owner}/${repo}`;

  async function api(method, path, body, allow = []) {
    const res = await send(base + path, {
      method,
      cache: 'no-store', // GitHub lets browsers cache for a minute; we must see the latest
      headers: { Accept: 'application/vnd.github+json', Authorization: `Bearer ${token}`, 'X-GitHub-Api-Version': '2022-11-28' },
      body: body ? JSON.stringify(body) : undefined,
    });
    if (allow.includes(res.status)) return { status: res.status };
    if (!res.ok) {
      const why = { 401: 'The token was not accepted. It may have expired.', 403: 'The token may not do this. It needs Contents: read and write.', 404: 'Not found. Check the repository name and that the token covers it.' }[res.status];
      const error = new Error(why || `GitHub answered ${res.status}`);
      error.status = res.status;
      throw error;
    }
    return res.status === 204 ? { status: 204 } : res.json();
  }

  const head = async (branch) => (await api('GET', `/git/ref/heads/${branch}`, null, [404])).object?.sha;
  const treeOf = async (commit) => (await api('GET', `/git/commits/${commit}`)).tree.sha;

  // Editable files of a commit: { 'content/...': blobSha }
  async function files(commit) {
    const tree = await api('GET', `/git/trees/${await treeOf(commit)}?recursive=1`);
    if (tree.truncated) throw new Error('The repository is too large to list in one go.');
    const out = {};
    for (const f of tree.tree) {
      if (f.type !== 'blob' || !f.path.startsWith(prefix)) continue;
      const path = f.path.slice(prefix.length);
      if (EDITABLE.some((e) => path.startsWith(e))) out[path] = f.sha;
    }
    return out;
  }

  async function commit(parent, entries, message) {
    const tree = await api('POST', '/git/trees', {
      base_tree: await treeOf(parent),
      tree: entries.map(([path, sha]) => ({ path: prefix + path, mode: '100644', type: 'blob', sha })),
    });
    return (await api('POST', '/git/commits', { message, tree: tree.sha, parents: [parent] })).sha;
  }

  const move = (branch, sha, force = false) => api('PATCH', `/git/refs/heads/${branch}`, { sha, force });

  // What is saved but not yet published, plus the current state of both branches.
  async function load() {
    const live = await head(main);
    if (!live) throw new Error(`The branch "${main}" was not found.`);
    let saved = await head(drafts);
    if (!saved) {
      await api('POST', '/git/refs', { ref: `refs/heads/${drafts}`, sha: live });
      saved = live;
    } else if (saved !== live) {
      // bring changes made on main (new code, another publish) into drafts
      const merged = await api('POST', '/merges', { base: drafts, head: main, commit_message: 'Bring drafts up to date' }, [409]);
      if (merged.status === 409) throw new Conflict('The saved drafts clash with a newer published change. Resolve it on GitHub (drafts branch).');
      saved = await head(drafts);
    }
    const [liveFiles, draftFiles] = [await files(live), await files(saved)];
    const pending = [...new Set([...Object.keys(liveFiles), ...Object.keys(draftFiles)])]
      .filter((p) => liveFiles[p] !== draftFiles[p])
      .sort()
      .map((path) => ({ path, kind: !liveFiles[path] ? 'new' : !draftFiles[path] ? 'deleted' : 'changed' }));
    return { live, saved, liveFiles, files: draftFiles, pending };
  }

  return {
    load,

    // Base64 of a file's contents.
    read: async (sha) => (await api('GET', `/git/blobs/${sha}`)).content.replace(/\n/g, ''),

    // changes: [{ path, base64 | null to delete, was: sha the editor opened (undefined = new) }]
    async save(changes, message) {
      for (let attempt = 0; ; attempt++) {
        const saved = await head(drafts);
        const now = await files(saved);
        for (const c of changes) {
          if (now[c.path] !== c.was) throw new Conflict(`${c.path} was changed somewhere else since you opened it.`);
        }
        const entries = [];
        for (const c of changes) {
          entries.push([c.path, c.base64 === null ? null : (await api('POST', '/git/blobs', { content: c.base64, encoding: 'base64' })).sha]);
        }
        try {
          await move(drafts, await commit(saved, entries, message));
          return;
        } catch (error) {
          if (error.status !== 422 || attempt) throw error; // another save got in first: try once more
        }
      }
    },

    async publish(message) {
      const state = await load();
      if (!state.pending.length) return 0;
      const next = await commit(state.live, state.pending.map((c) => [c.path, state.files[c.path] ?? null]), message);
      await move(main, next); // refused if main moved meanwhile, so nothing is overwritten
      if ((await head(drafts)) === state.saved) await move(drafts, next, true);
      return state.pending.length;
    },

    // Throw away the saved change to one file and go back to the published version.
    async discard(path) {
      const state = await load();
      await move(drafts, await commit(state.saved, [[path, state.liveFiles[path] ?? null]], `Discard changes to ${path}`));
    },
  };
}
