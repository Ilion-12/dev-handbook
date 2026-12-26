import type { APIRoute } from 'astro';
import { getCollection } from 'astro:content';
import { extractHeadings, extractMarkdownTitle } from '../lib/stage';

export const GET: APIRoute = async () => {
  const [startHere, projects, stuck, reference, ai] = await Promise.all([
    getCollection('startHere'),
    getCollection('projects'),
    getCollection('stuck'),
    getCollection('reference'),
    getCollection('ai'),
  ]);

  const entries = [
    ...startHere.map((entry) => ({
      id: `start-here/${entry.id}`,
      title: entry.data.title,
      description: entry.data.description,
      section: 'Start Here',
      stage: entry.data.stage,
      url: `/start-here/${entry.id}`,
      headings: extractHeadings(entry.body),
      keywords: [...entry.data.keywords, entry.data.track, entry.data.stage],
      errorPhrases: [],
    })),
    ...projects.map((entry) => ({
      id: `projects/${entry.id}`,
      title: entry.data.title,
      description: entry.data.description,
      section: 'Projects',
      stage: entry.data.stage,
      url: `/projects/${entry.id}`,
      headings: extractHeadings(entry.body),
      keywords: [...entry.data.keywords, entry.data.stack, entry.data.difficulty],
      errorPhrases: [],
    })),
    ...stuck.map((entry) => ({
      id: `stuck/${entry.id}`,
      title: entry.data.title,
      description: entry.data.description,
      section: "I'm Stuck",
      stage: entry.data.category,
      url: `/stuck/${entry.id}`,
      headings: extractHeadings(entry.body),
      keywords: [...entry.data.keywords, entry.data.category],
      errorPhrases: entry.data.errorPhrases,
    })),
    {
      id: 'stuck/debugging-lab',
      title: 'Interactive Debugging Exercise: Blank List in the Browser',
      description:
        'Inspect a simulated browser console, network panel, and source code to diagnose a real bug using a repeatable debugging process.',
      section: "I'm Stuck",
      stage: 'Interactive Lab',
      url: '/stuck/debugging-lab',
      headings: ['Simulated Console', 'Network Panel', 'Source Inspector', 'Diagnosis', 'Repeatable Debugging Process'],
      keywords: ['devtools', 'console', 'network', 'typeerror', 'undefined', 'map', 'json', 'debugging', 'interactive'],
      errorPhrases: [
        'cannot read properties of undefined',
        'the page is blank',
        'list is empty',
        'fetch json bug',
        'typeerror reading map',
      ],
    },
    ...reference.map((entry) => ({
      id: `reference/${entry.id}`,
      title: entry.data.title || extractMarkdownTitle(entry.body, entry.id),
      description: entry.data.description || `Reference guide for ${extractMarkdownTitle(entry.body, entry.id)}.`,
      section: 'Reference',
      stage: entry.data.stage,
      url: `/reference/${entry.id}`,
      headings: extractHeadings(entry.body),
      keywords: [...entry.data.keywords, entry.data.category, entry.id],
      errorPhrases: [],
    })),
    ...ai.map((entry) => ({
      id: `ai/${entry.id}`,
      title: entry.data.title,
      description: entry.data.description,
      section: 'AI for Developers',
      stage: entry.data.stage,
      url: `/ai/${entry.id}`,
      headings: extractHeadings(entry.body),
      keywords: [...entry.data.keywords, 'ai', 'prompt', 'copilot', 'llm'],
      errorPhrases: [],
    })),
  ];

  return new Response(JSON.stringify(entries), {
    headers: { 'Content-Type': 'application/json; charset=utf-8' },
  });
};
