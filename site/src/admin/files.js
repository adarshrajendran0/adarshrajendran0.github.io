// Reading and writing the content files. Kept apart from the screen code so it can be tested.
import { parse, stringify } from 'yaml';

export const toBase64 = (text) => {
  let binary = '';
  for (const byte of new TextEncoder().encode(text)) binary += String.fromCharCode(byte);
  return btoa(binary);
};
export const fromBase64 = (b64) => new TextDecoder().decode(Uint8Array.from(atob(b64), (c) => c.charCodeAt(0)));

export function readMarkdown(text) {
  const m = text.match(/^---\r?\n([\s\S]*?)\r?\n---\r?\n?([\s\S]*)$/);
  return m ? { data: parse(m[1]) || {}, body: m[2].replace(/^\n+/, '') } : { data: {}, body: text };
}

export const writeMarkdown = ({ data, body }) =>
  `---\n${stringify(data, { lineWidth: 0, defaultStringType: 'QUOTE_DOUBLE', defaultKeyType: 'PLAIN' })}---\n\n${body.replace(/\s+$/, '')}\n`;

export const writeJson = (value) => `${JSON.stringify(value, null, 2)}\n`;

export const slug = (title) =>
  title.normalize('NFKD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 60);
