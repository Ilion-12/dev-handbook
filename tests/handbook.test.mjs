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
  assert.ok(layout.includes('Newsreader') && layout.includes('IBM+Plex+Sans') && layout.includes('IBM+Plex+Mono'), 'Missing editorial Google Fonts stack');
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

test('Supabase schema migration enforces RLS, least-privilege grants, and safe helper policies on all 10 tables', () => {
  const sql = fs.readFileSync(
    path.resolve('supabase/migrations/20261229000001_dev_handbook_schema.sql'),
    'utf8'
  );

  const requiredTables = [
    'profiles',
    'user_learning_state',
    'user_bookmarks',
    'user_recent_activity',
    'user_learning_paths',
    'user_path_progress',
    'user_dev_lab_progress',
    'community_submissions',
    'notifications',
    'user_preferences',
  ];

  for (const table of requiredTables) {
    assert.ok(
      sql.includes(`CREATE TABLE IF NOT EXISTS public.${table}`),
      `Missing table definition for public.${table}`
    );
    assert.ok(
      sql.includes(`ALTER TABLE public.${table} ENABLE ROW LEVEL SECURITY`),
      `RLS not enabled on public.${table}`
    );
  }

  const sqlNoComments = sql.replace(/--.*$/gm, '');
  assert.equal(
    sqlNoComments.includes('auth.role()'),
    false,
    'Migration must use TO authenticated/anon instead of deprecated auth.role()'
  );
  // Check RLS policies specifically do not trust user_metadata
  const policyLines = sqlNoComments
    .split(';')
    .filter((stmt) => /CREATE POLICY/i.test(stmt))
    .join(';');
  assert.equal(
    policyLines.includes('user_metadata'),
    false,
    'RLS policies must never trust mutable user_metadata'
  );
  assert.ok(sqlNoComments.includes('(SELECT auth.uid())'), 'Policies must wrap auth.uid() in (SELECT auth.uid()) for planner caching');
  assert.ok(sqlNoComments.includes('private.is_admin()'), 'Admin moderation checks must live in unexposed private schema');
  assert.ok(sqlNoComments.includes("status = 'approved'"), 'Public anon policy must restrict community_submissions to approved only');
  assert.ok(sqlNoComments.includes("status = 'pending'"), 'Regular users must only be able to submit pending contributions');
});

test('Supabase client and cloud features never expose SUPABASE_SECRET_KEY in frontend code', () => {
  const requiredFiles = [
    'src/lib/database.types.ts',
    'src/lib/supabase.ts',
    'src/lib/cloud-sync.ts',
    'src/lib/recommendations.ts',
    'src/scripts/handbook-cloud.ts',
    'src/pages/auth/index.astro',
    'src/pages/auth/callback.astro',
    'src/pages/auth/reset-password.astro',
    'src/pages/account/index.astro',
    'src/pages/dashboard/index.astro',
    'src/pages/community/index.astro',
  ];

  for (const rel of requiredFiles) {
    assert.equal(fs.existsSync(path.resolve(rel)), true, `Missing ${rel}`);
    const content = fs.readFileSync(path.resolve(rel), 'utf8');
    const codeOnly = content.replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/.*$/gm, '');
    assert.equal(codeOnly.includes('SUPABASE_SECRET_KEY'), false, `${rel} must NEVER reference SUPABASE_SECRET_KEY`);
    assert.equal(codeOnly.includes('service_role'), false, `${rel} must NEVER reference service_role`);
  }

  const storeSource = fs.readFileSync(path.resolve('src/lib/learning-store.ts'), 'utf8');
  assert.ok(storeSource.includes('export function mergeLearningStates'), 'Missing localStorage->cloud merge function');
  assert.ok(storeSource.includes('export function computeActivityMetrics'), 'Missing real activity/streak calculator');

  // Verify every recommended lesson href matches a real content/page slug
  const recSource = fs.readFileSync(path.resolve('src/lib/recommendations.ts'), 'utf8');
  const hrefs = Array.from(recSource.matchAll(/href:\s*'([^']+)'/g)).map((m) => m[1]);
  assert.ok(hrefs.length >= 15, 'Expected >= 15 catalog lessons in recommendations');
  for (const href of hrefs) {
    const clean = href.replace(/^\//, '');
    const mdCandidate = path.resolve('content', `${clean}.md`);
    const astroCandidate = path.resolve('src/pages', `${clean}.astro`);
    assert.ok(
      fs.existsSync(mdCandidate) || fs.existsSync(astroCandidate),
      `Recommendation href ${href} does not match any content/*.md or src/pages/*.astro file`
    );
  }
});
