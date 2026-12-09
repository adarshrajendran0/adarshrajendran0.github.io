# Portfolio site

    npm install
    npm run dev      # preview at http://localhost:4321, drafts visible
    npm run build    # what gets published, drafts left out

| To change | Edit |
|---|---|
| Name, role, contacts, résumé, colours, discipline colours, `layout` (`panorama` or `stacked`) | `content/settings/site.json` |
| Home page blocks: order, visibility, titles, hero text | `content/settings/home.json` |
| Experience, education, skills, quotes | `content/data/*.json` |
| Projects, their design log entries (each names its project), personal hub posts, education stories (each names a qualification's short name) | `content/{projects,log,notes,stories}/*.md` |
| Images and files | `public/uploads/` |

Block types: hero, projects, experience, skills, education, notes, quotes, text, contact.
A block's `title` is also its heading in the row that flows across the top, and `nav` puts it in the menu.
Equations: `$inline$` or `$$` on their own lines.

`"draft": true` hides an entry from the built site, **not** from the public GitHub repository.

Projects also take `discipline` (an id from site.json) and `tile` (`small`, `wide`, `large`).

## The editor

`/admin` on the site (any device). **Save** commits to the `drafts` branch; **Publish** copies the
saved files to `main`. It needs a fine-grained GitHub token for this repository only, with
Contents: read and write; the token stays in that browser.

To practise without a token or any effect on GitHub: `npm run dev`, then `/admin?demo`.
Page text is written in a formatted view (Milkdown) with a visual equation editor (MathLive), and
saved as Markdown with LaTeX between dollar signs. "markdown view" shows the raw text.
Previews are drawn by `src/admin/look.js`, which mirrors the site's components and shares `src/styles/blocks.css`.
Fields are listed in `src/admin/fields.js`. Tests: `npm test`.

## Where the code is

| File | What it does |
|---|---|
| `src/scripts/metro.js` | Sideways scrolling, flowing headings, back and position memory, tile motion |
| `src/styles/global.css` | All styling |
| `src/components/` | One component per home page block, plus tiles |
| `src/pages/` | Home, projects (with their log entries at `/projects/<project>/<entry>/`), the hub at `/notes/`, stories at `/stories/` |

Before publishing, run `npm run build` and then `npm run preview`: that is the site without drafts.
