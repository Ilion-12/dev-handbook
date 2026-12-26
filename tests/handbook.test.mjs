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
  assert.ok(layout.includes('prefers-color-scheme: dark'), 'Missing system theme detection');
  assert.ok(layout.includes('id="theme-toggle-btn"'), 'Missing theme toggle button');
  assert.ok(css.includes(":root[data-theme='dark']"), 'Missing dark mode CSS custom property overrides');
  assert.ok(css.includes('theme-transitioning'), 'Missing scoped theme transition class');
});
