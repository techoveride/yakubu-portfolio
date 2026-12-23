import { defineCollection, z } from 'astro:content';
import { glob } from 'astro/loaders';

const projects = defineCollection({
  loader: glob({ pattern: '**/*.md', base: './src/content/projects' }),
  schema: z.object({
    title: z.string(),
    url: z.string().url().optional(),
    repo: z.string().url().optional(),
    categories: z.array(z.enum(['security', 'wordpress', 'mobile'])).min(1),
    role: z.string(),
    summary: z.string(),
    stack: z.array(z.string()).default([]),
    security: z.string().optional(),     // one concrete line: what protects it
    impact: z.string().optional(),       // headline number, e.g. "99.9% uptime"
    status: z.enum(['live', 'in-development', 'private']).default('live'),
    year: z.number().optional(),
    order: z.number().default(50),       // lower shows first
    featured: z.boolean().default(false),
    draft: z.boolean().default(false),   // true = hidden from the site until you review it
    caseStudy: z.boolean().default(false), // true = body is rendered as a full page
    // Filled by `npm run capture`; leave empty when adding a project.
    shots: z.object({
      desktop: z.string().optional(),
      mobile: z.string().optional(),
      video: z.string().optional(),
    }).default({}),
    regionNote: z.string().optional(),   // e.g. "may be region-restricted"
    aiDraft: z.string().optional(),      // AI-written description, for you to review
  }),
});

const blog = defineCollection({
  loader: glob({ pattern: '**/*.md', base: './src/content/blog' }),
  schema: z.object({
    title: z.string(),
    date: z.coerce.date(),
    tags: z.array(z.string()).default([]),
    summary: z.string().optional(),
  }),
});

export const collections = { projects, blog };
