// Typed, validated access to the JSON files. A bad edit fails the build,
// so the live site keeps its last good version.
import { z } from 'astro/zod';
import { getCollection } from 'astro:content';
import siteJson from '../../content/settings/site.json';
import homeJson from '../../content/settings/home.json';
import experienceJson from '../../content/data/experience.json';
import educationJson from '../../content/data/education.json';
import skillsJson from '../../content/data/skills.json';
import quotesJson from '../../content/data/quotes.json';

const link = z.object({ label: z.string(), url: z.string() });

export const site = z.object({
  name: z.string(),
  role: z.string(),
  location: z.string().default(''),
  email: z.string().default(''),
  phone: z.string().default(''),
  resume: z.string().default(''),
  links: z.array(link).default([]),
  description: z.string(),
  shareImage: z.string().default(''),
  footer: z.string().default(''),
  layout: z.enum(['panorama', 'stacked']).default('panorama'),
  theme: z.object({ accent: z.string(), accentDark: z.string() }),
  disciplines: z.array(z.object({ id: z.string(), label: z.string(), color: z.string() })).default([]),
}).parse(siteJson);

const section = z.object({
  type: z.enum(['hero', 'projects', 'experience', 'skills', 'education', 'notes', 'quotes', 'text', 'contact']),
  id: z.string(),
  visible: z.boolean().default(true),
  nav: z.string().default(''), // menu label; empty = not in the menu
  title: z.string().default(''),
  intro: z.string().default(''),
  body: z.string().default(''),
  badge: z.string().default(''),
  category: z.string().default(''),
  limit: z.number().default(0),
  highlights: z.array(z.object({ value: z.string(), label: z.string(), color: z.string().default('') })).default([]),
  // tile colours; empty = the built-in one
  resumeColor: z.string().default(''),
  workColor: z.string().default(''),
  featuredColor: z.string().default(''),
  tileColor: z.string().default(''), // contact and personal hub tiles
});
export type Section = z.infer<typeof section>;

export const sections = z.object({ sections: z.array(section) }).parse(homeJson).sections.filter((s) => s.visible);

export const experience = z.array(z.object({
  role: z.string(), company: z.string(), period: z.string(), points: z.array(z.string()).default([]),
})).parse(experienceJson);

export const education = z.array(z.object({
  id: z.string().default(''), degree: z.string(), field: z.string(), institution: z.string(), year: z.string(), image: z.string().default(''),
})).parse(educationJson);

export const skills = z.array(z.object({ category: z.string(), items: z.array(z.string()) })).parse(skillsJson);

export const quotes = z.array(z.object({
  name: z.string(), role: z.string().default(''), company: z.string().default(''), quote: z.string(),
})).parse(quotesJson);

// Drafts show while working locally (npm run dev) and are left out of the published build.
const showDrafts = import.meta.env.DEV || process.env.SHOW_DRAFTS === '1';
const published = ({ data }: { data: { draft: boolean } }) => showDrafts || !data.draft;

export const getProjects = async () =>
  (await getCollection('projects', published)).sort((a, b) => a.data.order - b.data.order);
// A design log entry belongs to a project and is left out while that project is hidden.
export const getLog = async () => {
  const projects = new Set((await getProjects()).map((p) => p.id));
  return (await getCollection('log', published))
    .filter((e) => projects.has(e.data.project))
    .sort((a, b) => b.data.date.getTime() - a.data.date.getTime());
};
export const getStories = async () =>
  (await getCollection('stories', published)).sort((a, b) => a.data.order - b.data.order);
export const getNotes = async () =>
  (await getCollection('notes', published)).sort((a, b) => a.data.order - b.data.order);

export const discipline = (id: string) => site.disciplines.find((d) => d.id === id);
// the main discipline first, then the others it is listed under
export const disciplinesOf = (p: { discipline: string; also: string[] }) =>
  [p.discipline, ...p.also].map(discipline).filter((d, i, all) => d && all.indexOf(d) === i) as NonNullable<ReturnType<typeof discipline>>[];

export const formatDate = (d: Date) =>
  d.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' });
