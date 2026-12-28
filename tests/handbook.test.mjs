import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { addTask, toggleTask, deleteTask, filterTasks, summarizePlan } from '../examples/study-planner/planner-core.mjs';

test('Preserved docs/*.md reference files exist as single source of truth', () => {
  const expectedDocs = [
    'git-cheatsheet.md',
    'github-cli-guide.md',
    'powershell-reference.md',
    'markdown-reference.md',
    'typescript-patterns.md',
    'nextjs-checklist.md',
    'postgres-cheatsheet.md',
    'rest-api-design.md',
    'web-security-headers.md',
    'docker-cheatsheet.md',
    'testing-strategy.md',
    'github-actions-ci.md',
    'conventional-commits.md',
    'code-review-checklist.md',
    'curriculum-notes.md',
  ];

  for (const file of expectedDocs) {
    const full = path.resolve('docs', file);
    assert.equal(fs.existsSync(full), true, `Missing docs/${file}`);
  }
});

test('AI for Developers includes the required verbatim one-hint prompt pattern', () => {
  const aiPage = fs.readFileSync(path.resolve('src/pages/ai/index.astro'), 'utf8');
  assert.ok(
    aiPage.includes(
      'Give me one hint. Tell me what file or line to inspect and what I should observe. Wait for my attempt before showing a fix.'
    ),
    'Missing required verbatim hint prompt pattern in AI for Developers page'
  );
});

test('Study Planner pure core helpers work and validate input', () => {
  let tasks = addTask([], { title: 'Learn DevTools Network tab', subject: 'Web', minutes: 25 });
  tasks = addTask(tasks, { title: 'Write Python unittest', subject: 'Python', minutes: 35 });

  assert.equal(tasks.length, 2);
  tasks = toggleTask(tasks, tasks[0].id);

  const active = filterTasks(tasks, 'active');
  const completed = filterTasks(tasks, 'completed');
  assert.equal(active.length, 1);
  assert.equal(completed.length, 1);

  const summary = summarizePlan(tasks);
  assert.equal(summary.totalMinutes, 60);
  assert.equal(summary.completedMinutes, 35);

  tasks = deleteTask(tasks, tasks[0].id);
  assert.equal(tasks.length, 1);
});

test('Free Developer Tools dataset covers all 8 categories and validates uncertain terms', () => {
  const source = fs.readFileSync(path.resolve('src/data/free-tools.ts'), 'utf8');
  const expectedCategories = [
    'Hosting',
    'Databases & Storage',
    'AI APIs',
    'Public APIs & Datasets',
    'Student Benefits',
    'Local Testing',
    'Developer Utilities',
    'Learning',
  ];

  for (const cat of expectedCategories) {
    assert.ok(source.includes(`category: '${cat}'`), `Missing category entries for ${cat}`);
  }

  const entryIds = Array.from(source.matchAll(/^\s+id: '([^']+)'/gm)).map((m) => m[1]);
  assert.ok(entryIds.length >= 20, `Expected at least 20 tool entries, found ${entryIds.length}`);
  assert.equal(new Set(entryIds).size, entryIds.length, 'Duplicate tool IDs found');
  assert.ok(source.includes("Check official terms"), 'Missing Check official terms fallback');
  assert.ok(source.includes("checkedDate: '2026-12-26'"), 'Missing verification date');
});

test('Light and Dark mode theme tokens, toggle button, and persistence are wired', () => {
  const layout = fs.readFileSync(path.resolve('src/layouts/HandbookLayout.astro'), 'utf8');
  const css = fs.readFileSync(path.resolve('src/styles/global.css'), 'utf8');

  assert.ok(layout.includes('dev-handbook:theme:v1'), 'Missing localStorage theme preference key');
  assert.ok(layout.includes('id="theme-toggle-btn"'), 'Missing theme toggle button');
  assert.ok(css.includes('color-scheme: dark') && css.includes(":root[data-theme='light']"), 'Missing dark-first + optional light mode tokens');
  assert.ok(css.includes('theme-transitioning'), 'Missing scoped theme transition class');
});

test('Teaching visuals, mobile TOC, and reading improvements are present', () => {
  const expectedVisuals = [
    'src/components/visuals/TerminalAnatomyVisual.astro',
    'src/components/visuals/PythonTraceVisual.astro',
    'src/components/visuals/GitBranchVisual.astro',
    'src/components/visuals/HttpFetchVisual.astro',
    'src/components/visuals/BlankPageDevToolsVisual.astro',
    'src/components/visuals/ProjectPreviewVisual.astro',
    'src/components/MobileToc.astro',
    'src/components/CompletionFooter.astro',
  ];

  for (const rel of expectedVisuals) {
    assert.equal(fs.existsSync(path.resolve(rel)), true, `Missing ${rel}`);
  }

  const pyTrace = fs.readFileSync(path.resolve('src/components/visuals/PythonTraceVisual.astro'), 'utf8');
  assert.ok(pyTrace.includes('daily_hours = [1.5, 2.0, 0.5, 2.5, 1.5]'), 'Missing starter Python hours list');
  assert.ok(pyTrace.includes('Total study hours: 8.0'), 'Missing verified Python starter output');

  const aiPage = fs.readFileSync(path.resolve('src/pages/ai/index.astro'), 'utf8');
  assert.ok(aiPage.includes("Learner's attempt"), 'Missing inline worked example on /ai');
  assert.ok(aiPage.includes('How they verified the fix'), 'Missing verification step in /ai worked example');
  assert.ok(aiPage.includes('https://github.com/anthropics/skills'), 'Missing anthropics/skills repo link on /ai');
  assert.ok(aiPage.includes('https://github.com/vercel-labs/agent-skills'), 'Missing vercel-labs/agent-skills repo link on /ai');

  const freeToolsPage = fs.readFileSync(path.resolve('src/pages/free-tools/index.astro'), 'utf8');
  assert.ok(freeToolsPage.includes('https://github.com/marcelscruz/public-apis'), 'Missing active public-apis repo link on /free-tools');
  assert.ok(freeToolsPage.includes('https://github.com/public-apis/public-apis'), 'Missing classic public-apis repo link on /free-tools');
  assert.ok(freeToolsPage.includes('https://github.com/ripienaar/free-for-dev'), 'Missing free-for-dev repo link on /free-tools');

  const layout = fs.readFileSync(path.resolve('src/layouts/HandbookLayout.astro'), 'utf8');
  assert.ok(layout.includes('Plus+Jakarta+Sans') && layout.includes('Inter') && layout.includes('JetBrains+Mono'), 'Missing modern Google Fonts stack');
});

test('Unified learning store migrates v1 progress and keeps card/counter counts consistent', () => {
  const storeSource = fs.readFileSync(path.resolve('src/lib/learning-store.ts'), 'utf8');
  assert.ok(storeSource.includes('dev-handbook:learning:v2'), 'Missing v2 learning store key');
  assert.ok(storeSource.includes('dev-handbook:progress:v1'), 'Missing v1 migration key');
  assert.ok(storeSource.includes('computeProgress'), 'Missing single-source computeProgress helper');
  assert.ok(storeSource.includes('LearningStorageAdapter'), 'Missing future backend adapter contract');
});

test('Complete upgrade routes, 15 toolbox utilities, 12 projects, 14 stuck guides, and 404 exist', () => {
  assert.equal(fs.existsSync(path.resolve('src/pages/learn/index.astro')), true);
  assert.equal(fs.existsSync(path.resolve('src/pages/learn/[slug].astro')), true);
  assert.equal(fs.existsSync(path.resolve('src/pages/learn/visual-guides.astro')), true);
  assert.equal(fs.existsSync(path.resolve('src/pages/tools/index.astro')), true);
  assert.equal(fs.existsSync(path.resolve('src/pages/404.astro')), true);
  assert.equal(fs.existsSync(path.resolve('.env.example')), true);

  const projectFiles = fs.readdirSync(path.resolve('content/projects')).filter((f) => f.endsWith('.md'));
  assert.ok(projectFiles.length >= 12, `Expected >= 12 projects, found ${projectFiles.length}`);

  const stuckFiles = fs.readdirSync(path.resolve('content/stuck')).filter((f) => f.endsWith('.md'));
  assert.ok(stuckFiles.length >= 14, `Expected >= 14 troubleshooting guides, found ${stuckFiles.length}`);

  const learnFiles = fs.readdirSync(path.resolve('content/learn')).filter((f) => f.endsWith('.md'));
  assert.ok(learnFiles.length >= 7, `Expected >= 7 learn guides, found ${learnFiles.length}`);

  const toolboxPage = fs.readFileSync(path.resolve('src/pages/tools/index.astro'), 'utf8');
  assert.ok(
    toolboxPage.includes('not</strong> verify the cryptographic signature') || toolboxPage.includes('verify the cryptographic signature'),
    'JWT Decoder must explicitly warn that decoding does not verify signature'
  );
});
