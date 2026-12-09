import { defineCollection } from 'astro:content';
import { glob } from 'astro/loaders';
import { z } from 'astro/zod';

// Everything under ./content is what the editor reads and writes.
const md = (name: string) => glob({ pattern: '**/*.md', base: `./content/${name}` });

const projects = defineCollection({
  loader: md('projects'),
  schema: z.object({
    title: z.string(),
    summary: z.string().default(''),
    category: z.string().default('engineering'),
    discipline: z.string().default(''), // main discipline, id from site.json; sets the tile colour
    also: z.array(z.string()).default([]), // other disciplines it is listed under
    tile: z.enum(['small', 'wide', 'large']).default('small'),
    order: z.number().default(100),
    featured: z.boolean().default(false),
    draft: z.boolean().default(false),
    status: z.string().default(''),
    role: z.string().default(''),
    highlight: z.string().default(''),
    cover: z.string().default(''),
    tags: z.array(z.string()).default([]),
    links: z.array(z.object({ label: z.string(), url: z.string() })).default([]),
  }),
});

const log = defineCollection({
  loader: md('log'),
  schema: z.object({
    title: z.string(),
    summary: z.string().default(''),
    date: z.coerce.date(),
    project: z.string(), // file name of the project it belongs to, without .md
    draft: z.boolean().default(false),
  }),
});

const notes = defineCollection({
  loader: md('notes'),
  schema: z.object({
    title: z.string(),
    summary: z.string().default(''),
    category: z.string().default(''),
    order: z.number().default(100),
    cover: z.string().default(''),
    draft: z.boolean().default(false),
  }),
});

const stories = defineCollection({
  loader: md('stories'),
  schema: z.object({
    title: z.string(),
    summary: z.string().default(''),
    school: z.string().default(''), // id of the qualification in data/education.json
    order: z.number().default(100),
    cover: z.string().default(''),
    draft: z.boolean().default(false),
  }),
});

export const collections = { projects, log, notes, stories };
