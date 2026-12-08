// Writing with formatting and equations. What you see is kept as plain Markdown, with
// equations as LaTeX between dollar signs: the same thing the site is built from.
import { Editor, rootCtx, defaultValueCtx, editorViewCtx, serializerCtx, remarkStringifyOptionsCtx } from '@milkdown/kit/core';
import {
  commonmark, imageSchema, toggleStrongCommand, toggleEmphasisCommand, toggleInlineCodeCommand, wrapInHeadingCommand,
  wrapInBulletListCommand, wrapInOrderedListCommand, wrapInBlockquoteCommand, createCodeBlockCommand,
} from '@milkdown/kit/preset/commonmark';
import { gfm, insertTableCommand, addRowAfterCommand, addColAfterCommand } from '@milkdown/kit/preset/gfm';
import { history, undoCommand, redoCommand } from '@milkdown/kit/plugin/history';
import { clipboard } from '@milkdown/kit/plugin/clipboard';
import { $remark, $nodeSchema, $view, $inputRule, $prose, callCommand } from '@milkdown/kit/utils';
import { InputRule } from '@milkdown/kit/prose/inputrules';
import { Plugin, Selection } from '@milkdown/kit/prose/state';
import remarkMath from 'remark-math';
import { MathfieldElement } from 'mathlive';
import { standardLatex } from './latex.js';
import 'mathlive/fonts.css';
import '@milkdown/kit/prose/view/style/prosemirror.css';
import '@milkdown/kit/prose/tables/style/tables.css';

MathfieldElement.fontsDirectory = null; // the fonts come with the page
MathfieldElement.soundsDirectory = null;

// Keep the bottom bar and the page clear of the on-screen maths keyboard.
window.mathVirtualKeyboard?.addEventListener('geometrychange', () => {
  const height = window.mathVirtualKeyboard.boundingRect.height;
  document.documentElement.style.setProperty('--keyboard', `${height}px`);
  document.documentElement.classList.toggle('keyboard-open', height > 0);
});

let focusNext = false; // set when an equation has just been inserted

// ---------- equations ----------
const mathRemark = $remark('math', () => remarkMath);

const equation = (name, mdast, block) => $nodeSchema(name, () => ({
  group: block ? 'block' : 'inline',
  inline: !block,
  atom: true,
  selectable: true,
  marks: '',
  attrs: { value: { default: '' } },
  parseDOM: [{ tag: `${block ? 'div' : 'span'}[data-${name}]`, getAttrs: (dom) => ({ value: dom.getAttribute(`data-${name}`) }) }],
  toDOM: (node) => [block ? 'div' : 'span', { [`data-${name}`]: node.attrs.value }],
  parseMarkdown: { match: (node) => node.type === mdast, runner: (state, node, type) => { state.addNode(type, { value: node.value }); } },
  toMarkdown: { match: (node) => node.type.name === name, runner: (state, node) => { state.addNode(mdast, undefined, node.attrs.value); } },
}));

const mathInline = equation('math_inline', 'inlineMath', false);
const mathBlock = equation('math_block', 'math', true);

function mathView(block) {
  return () => (node, view, getPos) => {
    const dom = document.createElement(block ? 'div' : 'span');
    dom.className = block ? 'equation block' : 'equation';
    const field = new MathfieldElement();
    field.value = node.attrs.value;
    dom.append(field);

    let code;
    let current = node.attrs.value;
    const write = (value) => {
      if (value === current) return;
      current = value;
      view.dispatch(view.state.tr.setNodeMarkup(getPos(), undefined, { value }));
    };
    const leave = (direction) => {
      const at = direction > 0 ? getPos() + node.nodeSize : getPos();
      view.dispatch(view.state.tr.setSelection(Selection.near(view.state.doc.resolve(at), direction)));
      field.blur();
      view.focus();
    };
    const remove = () => {
      view.dispatch(view.state.tr.delete(getPos(), getPos() + node.nodeSize));
      view.focus();
    };

    field.addEventListener('input', () => {
      write(standardLatex(field.getValue('latex-expanded')));
      if (code) code.value = current;
    });
    field.addEventListener('move-out', (e) => { e.preventDefault(); leave(e.detail.direction === 'forward' || e.detail.direction === 'downward' ? 1 : -1); });
    field.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' && !block) { e.preventDefault(); leave(1); }
      if ((e.key === 'Backspace' || e.key === 'Delete') && !field.value) { e.preventDefault(); remove(); }
    });

    if (block) {
      // shapes that are awkward to type, especially on a phone
      const tools = document.createElement('div');
      tools.className = 'shapes';
      const cell = '\\placeholder{}';
      const grid = (env, rows, cols) => `\\begin{${env}}${Array(rows).fill(Array(cols).fill(cell).join('&')).join('\\\\')}\\end{${env}}`;
      const after = (action) => () => {
        field.focus();
        action();
        write(standardLatex(field.getValue('latex-expanded')));
        code.value = current;
      };
      for (const [label, action] of [
        ['matrix', () => field.insert(grid('bmatrix', 2, 2))],
        ['vector', () => field.insert(grid('bmatrix', 3, 1))],
        ['cases', () => field.insert(grid('cases', 2, 2))],
        ['aligned', () => field.insert(grid('aligned', 2, 2))],
        ['+ row', () => field.executeCommand('addRowAfter')],
        ['+ column', () => field.executeCommand('addColumnAfter')],
      ]) {
        const b = document.createElement('button');
        b.type = 'button';
        b.textContent = label;
        b.addEventListener('pointerdown', (e) => e.preventDefault());
        b.addEventListener('click', after(action));
        tools.append(b);
      }
      dom.append(tools);
      const details = document.createElement('details');
      details.innerHTML = '<summary>LaTeX</summary>';
      code = document.createElement('textarea');
      code.rows = 3;
      code.value = node.attrs.value;
      code.addEventListener('input', () => { field.setValue(code.value, { silenceNotifications: true }); write(code.value); });
      details.append(code);
      dom.append(details);
    }
    if (focusNext) {
      focusNext = false;
      setTimeout(() => field.focus(), 30);
    }

    return {
      dom,
      update(next) {
        if (next.type !== node.type) return false;
        node = next;
        if (next.attrs.value !== current) { // undo, redo
          current = next.attrs.value;
          field.setValue(current, { silenceNotifications: true });
          if (code) code.value = current;
        }
        return true;
      },
      selectNode: () => field.focus(),
      stopEvent: () => true, // typing inside the equation belongs to the equation
      ignoreMutation: () => true,
    };
  };
}

// Typing $x^2$ makes an equation; $$ and a space starts one on its own line.
const typedInline = $inputRule((ctx) => new InputRule(/(?<![\\$])\$([^$\s](?:[^$]*[^$\s\\])?)\$$/, (state, match, from, to) =>
  state.tr.replaceWith(from, to, mathInline.type(ctx).create({ value: match[1] }))));
const typedBlock = $inputRule((ctx) => new InputRule(/^\$\$\s$/, (state, match, from) => {
  const $from = state.doc.resolve(from);
  if ($from.depth !== 1) return null;
  focusNext = true;
  return state.tr.replaceWith($from.before(), $from.after(), mathBlock.type(ctx).create());
}));

// ---------- editor ----------
export async function writer({ markdown, onChange, picture, upload }) {
  const root = document.createElement('div');
  root.className = 'page';
  let initial = null;

  // Report only real changes, so that opening a file never rewrites it.
  const report = $prose((ctx) => new Plugin({
    view: () => ({
      update(view, before) {
        if (initial === null || view.state.doc.eq(before.doc)) return;
        const now = ctx.get(serializerCtx)(view.state.doc);
        onChange(now === initial ? markdown : now);
      },
    }),
  }));

  // Pictures saved as drafts are not on the site yet, so show them from the repository.
  const pictures = $view(imageSchema.node, () => () => (node) => {
    const dom = document.createElement('img');
    const show = (n) => {
      dom.alt = n.attrs.alt;
      picture(n.attrs.src).then((url) => { dom.src = url; });
    };
    show(node);
    return { dom, update: (n) => { if (n.type.name !== 'image') return false; show(n); return true; } };
  });

  const editor = await Editor.make()
    .config((ctx) => {
      ctx.set(rootCtx, root);
      ctx.set(defaultValueCtx, markdown);
      ctx.update(remarkStringifyOptionsCtx, (o) => ({ ...o, bullet: '-', rule: '-', emphasis: '*', strong: '*', listItemIndent: 'one' }));
    })
    .use(commonmark).use(gfm).use(history).use(clipboard)
    .use(mathRemark).use(mathInline).use(mathBlock).use(typedInline).use(typedBlock)
    .use($view(mathInline.node, mathView(false))).use($view(mathBlock.node, mathView(true)))
    .use(pictures).use(report)
    .create();

  initial = editor.action((ctx) => ctx.get(serializerCtx)(ctx.get(editorViewCtx).state.doc));

  const view = () => editor.action((ctx) => ctx.get(editorViewCtx));
  const command = (cmd, payload) => () => { editor.action(callCommand(cmd.key, payload)); view().focus(); };

  const addEquation = (block) => () => {
    const v = view();
    const { from, to, $from } = v.state.selection;
    const value = v.state.doc.textBetween(from, to).trim();
    focusNext = true;
    editor.action((ctx) => {
      if (!block) {
        v.dispatch(v.state.tr.replaceSelectionWith(mathInline.type(ctx).create({ value }), false));
        return;
      }
      const node = mathBlock.type(ctx).create({ value });
      // on its own line: replace an empty line, otherwise go after the current one
      const empty = $from.parent.type.name === 'paragraph' && !$from.parent.content.size;
      const at = empty ? $from.before() : $from.after(1);
      let tr = empty ? v.state.tr.replaceWith(at, $from.after(), node) : v.state.tr.insert(at, node);
      const after = at + node.nodeSize;
      if (after >= tr.doc.content.size) tr = tr.insert(after, v.state.schema.nodes.paragraph.create()); // somewhere to carry on writing
      v.dispatch(tr.scrollIntoView());
    });
  };

  const el = (tag, props, ...children) => {
    const node = Object.assign(document.createElement(tag), props);
    node.append(...children);
    return node;
  };

  // link and picture boxes, shown under the toolbar when asked for
  const extra = el('div', { className: 'extra', hidden: true });
  const askLink = () => {
    const v = view();
    const { from, to } = v.state.selection;
    const mark = v.state.schema.marks.link;
    const old = v.state.doc.nodeAt(from)?.marks.find((m) => m.type === mark)?.attrs.href || '';
    const input = el('input', { type: 'text', value: old, placeholder: 'https://…' });
    const done = () => {
      extra.hidden = true;
      const href = input.value.trim();
      let tr = v.state.tr.removeMark(from, to, mark);
      if (href && from === to) tr = tr.replaceSelectionWith(v.state.schema.text(href, [mark.create({ href })]), false);
      else if (href) tr = tr.addMark(from, to, mark.create({ href }));
      v.dispatch(tr);
      v.focus();
    };
    input.onkeydown = (e) => { if (e.key === 'Enter') { e.preventDefault(); done(); } };
    extra.replaceChildren(input, el('button', { type: 'button', onclick: done }, 'set link'));
    extra.hidden = false;
    input.focus();
  };

  const chooser = el('input', { type: 'file', accept: 'image/*', hidden: true });
  chooser.onchange = async () => {
    const file = chooser.files[0];
    if (!file) return;
    const src = await upload(file);
    chooser.value = '';
    if (!src) return;
    const v = view();
    v.dispatch(v.state.tr.replaceSelectionWith(v.state.schema.nodes.image.create({ src, alt: file.name.replace(/\.\w+$/, '') })));
  };

  const button = (label, title, action) => el('button', {
    type: 'button', title, ariaLabel: title,
    onpointerdown: (e) => e.preventDefault(), // keep the cursor where it is
    onclick: action,
  }, label);

  const bar = el('div', { className: 'toolbar', role: 'toolbar' },
    button('B', 'Bold', command(toggleStrongCommand)),
    button('I', 'Italic', command(toggleEmphasisCommand)),
    button('H2', 'Heading', command(wrapInHeadingCommand, 2)),
    button('H3', 'Smaller heading', command(wrapInHeadingCommand, 3)),
    button('¶', 'Normal text', command(wrapInHeadingCommand, 0)),
    button('•', 'Bullet list', command(wrapInBulletListCommand)),
    button('1.', 'Numbered list', command(wrapInOrderedListCommand)),
    button('❝', 'Quote', command(wrapInBlockquoteCommand)),
    button('‹›', 'Code', command(toggleInlineCodeCommand)),
    button('{ }', 'Code block', command(createCodeBlockCommand)),
    button('link', 'Link', askLink),
    button('picture', 'Picture', () => chooser.click()),
    button('table', 'Table', command(insertTableCommand, { row: 3, col: 3 })),
    button('+row', 'Add table row', command(addRowAfterCommand)),
    button('+col', 'Add table column', command(addColAfterCommand)),
    button('∑', 'Equation in the line', addEquation(false)),
    button('∑ block', 'Equation on its own line', addEquation(true)),
    button('↶', 'Undo', command(undoCommand)),
    button('↷', 'Redo', command(redoCommand)),
  );

  const dom = el('div', { className: 'writer' }, bar, extra, chooser, root);
  const text = () => editor.action((ctx) => ctx.get(serializerCtx)(ctx.get(editorViewCtx).state.doc));
  return { dom, text, destroy: () => { window.mathVirtualKeyboard?.hide(); editor.destroy(); } };
}
