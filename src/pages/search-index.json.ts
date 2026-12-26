import type { APIRoute } from 'astro';
import { getCollection } from 'astro:content';
import { extractHeadings, extractMarkdownTitle } from '../lib/stage';
import { FREE_TOOLS } from '../data/free-tools';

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
    {
      id: 'free-tools',
      title: 'Free Developer Tools Directory',
      description:
        'Verified free tiers, open-source tools, no-key public APIs, and student offers with filters for no account, no API key, no payment method, and student benefits.',
      section: 'Free Tools',
      stage: 'Directory',
      url: '/free-tools',
      headings: ['What can I build?', 'Filter tools', 'How to claim student benefits'],
      keywords: [
        'free tools',
        'hosting',
        'database',
        'student pack',
        'public api',
        'philippines',
        'psgc',
        'no credit card',
        'no api key',
      ],
      errorPhrases: [],
    },
    ...FREE_TOOLS.map((tool) => ({
      id: `free-tools/${tool.id}`,
      title: `${tool.name} (${tool.accessLabel})`,
      description: `${tool.whatItDoes} Free: ${tool.whatsFree}`,
      section: 'Free Tools',
      stage: tool.category,
      url: `/free-tools#${tool.id}`,
      headings: [tool.category, tool.accessLabel, tool.smallBuild],
      keywords: [
        ...tool.keywords,
        tool.category,
        tool.accessLabel,
        tool.requiresAccount === false ? 'no account' : '',
        tool.requiresApiKey === false ? 'no api key' : '',
        tool.requiresPaymentMethod === false ? 'no payment method' : '',
        tool.isStudentOffer ? 'student offer' : '',
      ].filter(Boolean),
      errorPhrases: [],
    })),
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
