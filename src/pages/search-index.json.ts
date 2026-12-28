import type { APIRoute } from 'astro';
import { getCollection } from 'astro:content';
import { extractHeadings, extractMarkdownTitle } from '../lib/stage';
import { FREE_TOOLS } from '../data/free-tools';

function stageToLevel(stage?: string): 'Beginner' | 'Intermediate' | 'Advanced' {
  if (stage === 'Learn Now') return 'Beginner';
  if (stage === 'Explore Later') return 'Advanced';
  return 'Intermediate';
}

const TOOLBOX_SEARCH_ITEMS = [
  { id: 'json-formatter', title: 'JSON Formatter & Validator', desc: 'Format, minify, and validate JSON locally in your browser.', kw: ['json', 'format', 'pretty', 'validate', 'minify'] },
  { id: 'json-to-ts', title: 'JSON to TypeScript Converter', desc: 'Generate TypeScript interfaces from any JSON API response.', kw: ['json', 'typescript', 'interface', 'types'] },
  { id: 'base64', title: 'Base64 Encoder & Decoder', desc: 'UTF-8 safe Base64 encoding and decoding locally.', kw: ['base64', 'encode', 'decode'] },
  { id: 'url-codec', title: 'URL Encoder & Decoder', desc: 'Encode or decode query parameters and percent-encoded URLs.', kw: ['url', 'encodeURIComponent', 'query'] },
  { id: 'regex-tester', title: 'Regex Tester', desc: 'Test regular expressions with live matches and capture groups.', kw: ['regex', 'regexp', 'pattern', 'match'] },
  { id: 'jwt-decoder', title: 'JWT Decoder (Local Only)', desc: 'Inspect JWT header, payload claims, and expiration without uploading tokens.', kw: ['jwt', 'token', 'auth', 'bearer', 'exp'] },
  { id: 'cron-helper', title: 'Cron Expression Helper', desc: 'Translate 5-field cron schedules into plain English with presets.', kw: ['cron', 'schedule', 'timer'] },
  { id: 'sql-formatter', title: 'SQL Formatter', desc: 'Format SELECT, JOIN, WHERE, and GROUP BY SQL queries cleanly.', kw: ['sql', 'format', 'postgres', 'query'] },
  { id: 'html-entities', title: 'HTML Entity Encoder & Decoder', desc: 'Escape or unescape HTML entities safely.', kw: ['html', 'entities', 'escape', 'xss'] },
  { id: 'markdown-preview', title: 'Markdown Previewer', desc: 'Live XSS-safe Markdown preview inside your browser.', kw: ['markdown', 'preview', 'readme'] },
  { id: 'uuid-gen', title: 'UUID v4 Generator', desc: 'Generate cryptographically random UUID v4 identifiers locally.', kw: ['uuid', 'guid', 'id', 'random'] },
  { id: 'color-converter', title: 'Color Converter & WCAG Contrast Checker', desc: 'Convert HEX, RGB, HSL and check WCAG AA/AAA contrast ratios.', kw: ['color', 'hex', 'rgb', 'hsl', 'contrast', 'wcag'] },
  { id: 'timestamp-converter', title: 'Unix Timestamp & ISO Date Converter', desc: 'Convert between Unix seconds/ms, ISO 8601 UTC, and local time.', kw: ['timestamp', 'unix', 'epoch', 'iso', 'date'] },
  { id: 'git-builder', title: 'Git Command Builder', desc: 'Build safe Git commands for branching, stashing, unstaging, and reverting.', kw: ['git', 'branch', 'revert', 'stash', 'command builder'] },
  { id: 'http-status', title: 'HTTP Status Code Reference', desc: 'Searchable 2xx, 3xx, 4xx, and 5xx HTTP response code lookup.', kw: ['http', 'status', '401', '403', '404', '500', '201'] },
];

export const GET: APIRoute = async () => {
  const [startHere, learn, projects, stuck, reference, ai] = await Promise.all([
    getCollection('startHere'),
    getCollection('learn'),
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
      level: stageToLevel(entry.data.stage),
      url: `/start-here/${entry.id}`,
      headings: extractHeadings(entry.body),
      keywords: [...entry.data.keywords, entry.data.track, entry.data.stage],
      errorPhrases: [],
    })),
    {
      id: 'learn/visual-guides',
      title: 'Visual Architecture & Concept Diagrams (12 Diagrams)',
      description:
        'Original diagrams for Client-Server, HTTP, REST, Auth, JWT, 3-Tier, SQL Joins, Git, CI/CD, Docker, Deployments, and Supabase.',
      section: 'Learn',
      stage: 'Visual Guides',
      level: 'Beginner',
      url: '/learn/visual-guides',
      headings: ['Client-Server', 'HTTP', 'REST', 'JWT', 'SQL Joins', 'Docker', 'CI/CD', 'Supabase'],
      keywords: ['diagrams', 'architecture', 'visual', 'sql joins', 'jwt', 'docker', 'cicd', 'supabase'],
      errorPhrases: [],
    },
    ...learn.map((entry) => ({
      id: `learn/${entry.id}`,
      title: entry.data.title,
      description: entry.data.description,
      section: 'Learn',
      stage: entry.data.track,
      level: entry.data.level,
      url: `/learn/${entry.id}`,
      headings: extractHeadings(entry.body),
      keywords: [...entry.data.keywords, entry.data.track, entry.data.level],
      errorPhrases: [],
    })),
    ...projects.map((entry) => ({
      id: `projects/${entry.id}`,
      title: entry.data.title,
      description: entry.data.description,
      section: 'Projects',
      stage: entry.data.stack,
      level: entry.data.level,
      url: `/projects/${entry.id}`,
      headings: extractHeadings(entry.body),
      keywords: [...entry.data.keywords, entry.data.stack, entry.data.level],
      errorPhrases: [],
    })),
    ...stuck.map((entry) => ({
      id: `stuck/${entry.id}`,
      title: entry.data.title,
      description: entry.data.description,
      section: "I'm Stuck",
      stage: entry.data.category,
      level: 'Beginner',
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
      level: 'Beginner',
      url: '/stuck/debugging-lab',
      headings: ['Simulated Console', 'Network Panel', 'Source Inspector', 'Diagnosis'],
      keywords: ['devtools', 'console', 'network', 'typeerror', 'undefined', 'map', 'json', 'debugging', 'interactive'],
      errorPhrases: [
        'cannot read properties of undefined',
        'the page is blank',
        'list is empty',
        'fetch json bug',
        'typeerror reading map',
      ],
    },
    ...TOOLBOX_SEARCH_ITEMS.map((t) => ({
      id: `tools/${t.id}`,
      title: `${t.title} — Dev Toolbox`,
      description: t.desc,
      section: 'Toolbox',
      stage: 'Interactive Utility',
      level: 'Beginner',
      url: `/tools#${t.id}`,
      headings: [t.title],
      keywords: [...t.kw, 'toolbox', 'utility', 'local'],
      errorPhrases: [],
    })),
    {
      id: 'free-tools',
      title: 'Free Developer Tools Directory',
      description:
        'Verified free tiers, open-source tools, no-key public APIs, and student offers with filters for no account, no API key, no credit card, and student benefits.',
      section: 'Free Tools',
      stage: 'Directory',
      level: 'Beginner',
      url: '/free-tools',
      headings: ['What can I build?', 'Filter tools', 'More public APIs', 'How to claim student benefits'],
      keywords: ['free tools', 'hosting', 'database', 'student pack', 'public api', 'philippines', 'psgc', 'no credit card', 'no api key'],
      errorPhrases: [],
    },
    ...FREE_TOOLS.map((tool) => ({
      id: `free-tools/${tool.id}`,
      title: `${tool.name} (${tool.accessLabel})`,
      description: `${tool.whatItDoes} Free: ${tool.whatsFree}`,
      section: 'Free Tools',
      stage: tool.category,
      level: 'Beginner',
      url: `/free-tools#${tool.id}`,
      headings: [tool.category, tool.accessLabel, tool.smallBuild],
      keywords: [
        ...tool.keywords,
        tool.category,
        tool.accessLabel,
        tool.requiresAccount === false ? 'no account' : '',
        tool.requiresApiKey === false ? 'no api key' : '',
        tool.requiresPaymentMethod === false ? 'no credit card no payment method' : '',
        tool.isStudentOffer ? 'student offer' : '',
      ].filter(Boolean),
      errorPhrases: [],
    })),
    ...reference.map((entry) => ({
      id: `reference/${entry.id}`,
      title: entry.data.title || extractMarkdownTitle(entry.body, entry.id),
      description: entry.data.description || `Reference guide for ${extractMarkdownTitle(entry.body, entry.id)}.`,
      section: 'Reference',
      stage: entry.data.category,
      level: stageToLevel(entry.data.stage),
      url: `/reference/${entry.id}`,
      headings: extractHeadings(entry.body),
      keywords: [...entry.data.keywords, entry.data.category, entry.id],
      errorPhrases: [],
    })),
    {
      id: 'ai/hub',
      title: 'AI for Developers: Workflows, Prompt Library, Model Directory & Agent Skills',
      description:
        '10 AI coding workflows, 9-category prompt library, curated AI model comparison, SKILL.md GitHub repos, and responsible AI rules.',
      section: 'AI for Developers',
      stage: 'Hub',
      level: 'Beginner',
      url: '/ai',
      headings: ['Short Worked Example', '10 AI Workflows', 'Prompt Library', 'AI Model Directory', 'Agent Skills', 'Responsible AI'],
      keywords: ['ai', 'prompts', 'skills', 'skill.md', 'claude', 'copilot', 'gemini', 'codex', 'cursor', 'mcp'],
      errorPhrases: [],
    },
    ...ai.map((entry) => ({
      id: `ai/${entry.id}`,
      title: entry.data.title,
      description: entry.data.description,
      section: 'AI for Developers',
      stage: entry.data.stage,
      level: stageToLevel(entry.data.stage),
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
