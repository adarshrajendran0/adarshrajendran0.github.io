import { defineConfig } from 'astro/config';
import sitemap from '@astrojs/sitemap';
import { unified } from '@astrojs/markdown-remark';
import remarkMath from 'remark-math';
import rehypeKatex from 'rehype-katex';

export default defineConfig({
  site: 'https://adarshrajendran0.github.io',
  devToolbar: { enabled: false },
  integrations: [sitemap({ filter: (page) => !page.includes('/admin') })],
  // keep scripts in their own files, so the editor can forbid inline code
  vite: { build: { assetsInlineLimit: 0 } },
  // remark/rehype pipeline so $inline$ and $$block$$ equations render at build time
  markdown: { processor: unified({ remarkPlugins: [remarkMath], rehypePlugins: [rehypeKatex] }) },
});
