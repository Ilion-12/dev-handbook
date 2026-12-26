import { defineCollection, z } from 'astro:content';
import { glob } from 'astro/loaders';

const stageEnum = z.enum(['Learn Now', 'Learn Next', 'Explore Later']);

const startHere = defineCollection({
  loader: glob({ pattern: '**/*.md', base: './content/start-here' }),
  schema: z.object({
    title: z.string(),
    description: z.string(),
    order: z.number(),
    stage: stageEnum,
    track: z.enum(['core', 'python', 'javascript', 'web']).default('core'),
    duration: z.string(),
    goal: z.string(),
    prerequisites: z.array(z.string()).default([]),
    nextLesson: z
      .object({
        title: z.string(),
        href: z.string(),
      })
      .optional(),
    relatedRefs: z
      .array(
        z.object({
          title: z.string(),
          href: z.string(),
        })
      )
      .default([]),
    keywords: z.array(z.string()).default([]),
  }),
});

const projects = defineCollection({
  loader: glob({ pattern: '**/*.md', base: './content/projects' }),
  schema: z.object({
    title: z.string(),
    description: z.string(),
    order: z.number(),
    stage: stageEnum,
    stack: z.string(),
    duration: z.string(),
    difficulty: z.string(),
    examplePath: z.string(),
    keywords: z.array(z.string()).default([]),
  }),
});

const stuck = defineCollection({
  loader: glob({ pattern: '**/*.md', base: './content/stuck' }),
  schema: z.object({
    title: z.string(),
    description: z.string(),
    order: z.number(),
    category: z.string(),
    errorPhrases: z.array(z.string()).default([]),
    keywords: z.array(z.string()).default([]),
  }),
});

const reference = defineCollection({
  loader: glob({ pattern: '*.md', base: './docs' }),
  schema: z.object({
    title: z.string().optional(),
    description: z.string().optional(),
    category: z.string().default('Reference'),
    stage: stageEnum.default('Learn Next'),
    order: z.number().default(50),
    relatedLessons: z
      .array(
        z.object({
          title: z.string(),
          href: z.string(),
        })
      )
      .default([]),
    keywords: z.array(z.string()).default([]),
  }),
});

const ai = defineCollection({
  loader: glob({ pattern: '**/*.md', base: './content/ai' }),
  schema: z.object({
    title: z.string(),
    description: z.string(),
    order: z.number(),
    stage: stageEnum.default('Learn Now'),
    keywords: z.array(z.string()).default([]),
  }),
});

export const collections = {
  startHere,
  projects,
  stuck,
  reference,
  ai,
};
