/**
 * Typed scenario definitions & pure scoring/evaluation helpers for Dev Handbook's
 * multi-scenario Interactive Debugging Lab (`/stuck/debugging-lab`).
 *
 * Uses stable scenario IDs that persist per-scenario in `dev-handbook:devlab:v1`
 * (localStorage for guests) and `public.user_dev_lab_progress` (Supabase for
 * signed-in users) — preserving existing `'blank-task-list'` progress cleanly.
 */

export type LabScenarioId =
  | 'blank-task-list'
  | 'vercel-preview-vs-production'
  | 'sql-left-join-dropped-rows';

export interface LabChoice {
  id: string;
  label: string;
  correct: boolean;
  explanation: string;
}

export interface LabScenarioMeta {
  id: LabScenarioId;
  shortTitle: string;
  title: string;
  category: string;
  stage: 'Learn Now' | 'Learn Next';
  duration: string;
  summary: string;
  clueCount: number;
  url: string;
  relatedGuideTitle: string;
  relatedGuideUrl: string;
  diagnosisPrompt: string;
  diagnosisHint: string;
  diagnosisOptions: LabChoice[];
  fixPrompt: string;
  fixHint: string;
  fixOptions: LabChoice[];
  verifyButtonLabel: string;
  verifiedSummary: string;
  fixedSnippetLabel: string;
  fixedSnippet: string;
}

export const DEFAULT_LAB_ID: LabScenarioId = 'blank-task-list';

export const DEBUGGING_LABS: LabScenarioMeta[] = [
  {
    id: 'blank-task-list',
    shortTitle: 'Blank Task List',
    title: 'Browser JS: Why Is the Task List Blank?',
    category: 'Browser & DevTools',
    stage: 'Learn Now',
    duration: '10 min',
    summary:
      'A Study Tasks page loads its heading, but the task list stays blank. Inspect the simulated Console, Network response, and app.js to find the real bug.',
    clueCount: 4,
    url: '/stuck/debugging-lab',
    relatedGuideTitle: '"the page is blank" (White Screen)',
    relatedGuideUrl: '/stuck/page-is-blank',
    diagnosisPrompt:
      'Based on the Console, Network, and Sources clues, what is the root cause of the blank task list?',
    diagnosisHint:
      'Open the Network tab, click GET /api/tasks.json, and compare the exact JSON property name with line 15 in Sources: app.js.',
    diagnosisOptions: [
      {
        id: 'css-404',
        label: 'The missing /styles/extra-print.css file (404) stopped JavaScript from running.',
        correct: false,
        explanation:
          'Not quite — that 404 is a red herring. A missing optional print stylesheet never prevents app.js from running or throws a TypeError on .map().',
      },
      {
        id: 'cors-server',
        label: 'The local server crashed and fetch("/api/tasks.json") failed to return JSON.',
        correct: false,
        explanation:
          'Check the Network tab again: GET /api/tasks.json returned 200 OK with valid JSON. Look closely at the top-level key name inside that JSON object.',
      },
      {
        id: 'wrong-key',
        label: 'The API returns data.items, but line 15 reads data.tasks (undefined), so tasks.map(...) throws a TypeError.',
        correct: true,
        explanation:
          'Correct diagnosis! You matched the Console stack trace (app.js:18) against the real Network JSON payload (data.items instead of data.tasks) and ignored the 404 CSS red herring.',
      },
      {
        id: 'missing-await',
        label: 'renderTasks needs to be marked async before calling .map().',
        correct: false,
        explanation:
          'Not the issue here. loadTasks() already awaited response.json() before calling renderTasks(data). Array.prototype.map() is synchronous — it failed because tasks itself was undefined.',
      },
    ],
    fixPrompt: 'Now choose the fix that renders the tasks reliably without hiding real bugs:',
    fixHint: 'Read the actual property returned by /api/tasks.json (data.items) and guard it with Array.isArray().',
    fixOptions: [
      {
        id: 'fix-empty-css',
        label: 'Create an empty /styles/extra-print.css file to clear the 404 warning.',
        correct: false,
        explanation:
          'That removes the yellow warning, but line 15 still reads data.tasks (undefined), so tasks.map() still crashes and the list stays blank.',
      },
      {
        id: 'fix-data-items',
        label: 'Update line 15 to const tasks = Array.isArray(data.items) ? data.items : []; so renderTasks reads the real array safely.',
        correct: true,
        explanation:
          'Exact fix! Reading data.items matches the real API shape, and Array.isArray() guards against unexpected payloads cleanly.',
      },
      {
        id: 'fix-try-catch',
        label: 'Wrap tasks.map(...) in an empty try { ... } catch {} block to silence the error.',
        correct: false,
        explanation:
          'Swallowing the exception hides the red Console error, but your user still sees a blank task list — never hide a crash instead of fixing the cause.',
      },
    ],
    verifyButtonLabel: 'Apply Fix & Verify Browser Preview',
    verifiedSummary:
      'Fix verified: Console now reports 0 uncaught errors, and all 3 study tasks render inside the Browser Preview.',
    fixedSnippetLabel: 'Verified app.js fix',
    fixedSnippet: `function renderTasks(data) {
  const listEl = document.getElementById('task-list');
  const tasks = Array.isArray(data.items) ? data.items : [];

  listEl.innerHTML = tasks
    .map((t) => \`<li>\${t.title}</li>\`)
    .join('');
}`,
  },
  {
    id: 'vercel-preview-vs-production',
    shortTitle: 'Vercel Preview vs Prod',
    title: 'Vercel: Works in Preview, Fails in Production',
    category: 'Deployment & Vercel',
    stage: 'Learn Next',
    duration: '8 min',
    summary:
      'A fictional StudyPulse app deploys cleanly on a Vercel Preview branch, but the Production build crashes. Inspect the build log and environment scopes to diagnose and fix it.',
    clueCount: 4,
    url: '/stuck/debugging-lab?lab=vercel-preview-vs-production',
    relatedGuideTitle: '"works locally but fails on Vercel"',
    relatedGuideUrl: '/stuck/works-locally-fails-on-vercel',
    diagnosisPrompt:
      'After inspecting the Deployment Summary, Build Log, Env Settings, and catalog.ts, why did Preview succeed while Production failed?',
    diagnosisHint:
      'Compare the exact variable name in the Production Build Log against the Environment Scopes column in Vercel Env Settings.',
    diagnosisOptions: [
      {
        id: 'diag-gitignore',
        label: '.env.local is listed in .gitignore, so you should commit .env.local to the Git repository.',
        correct: false,
        explanation:
          'No — .env.local is supposed to stay gitignored so local settings and secrets never leak into Git history. Preview already worked without committing .env.local.',
      },
      {
        id: 'diag-missing-prod-scope',
        label: 'PUBLIC_CATALOG_API_URL is only enabled for Preview in Vercel Environment Variables, so Production builds receive undefined.',
        correct: true,
        explanation:
          'Correct diagnosis! Preview had PUBLIC_CATALOG_API_URL configured, while Production did not — causing loadCatalog() to throw during the Production build.',
      },
      {
        id: 'diag-salt-key',
        label: 'INTERNAL_METRICS_SALT has the wrong value and crashed the static build.',
        correct: false,
        explanation:
          'Red herring — INTERNAL_METRICS_SALT is scoped to both Preview and Production and is not the variable named in the failing build log.',
      },
      {
        id: 'diag-node-runtime',
        label: 'Production is running an incompatible Node.js version that cannot run npm run build.',
        correct: false,
        explanation:
          'Look at the build log timestamps: npm run build started and ran normally until loadCatalog() explicitly threw "Missing required environment variable: PUBLIC_CATALOG_API_URL".',
      },
    ],
    fixPrompt: 'Choose the safe fix to get Production building and serving live data:',
    fixHint:
      'Remember that Vercel environment variables are scoped per environment (Preview vs Production) and static builds need a fresh redeploy to read updated values.',
    fixOptions: [
      {
        id: 'fix-commit-env',
        label: 'Remove .env.local from .gitignore, commit it to main, and push.',
        correct: false,
        explanation:
          'Unsafe and brittle — committing .env.local mixes development/staging values into production and trains a habit that leaks real secrets.',
      },
      {
        id: 'fix-add-prod-and-redeploy',
        label: 'Add PUBLIC_CATALOG_API_URL = https://api.studypulse.example scoped to Production in Vercel settings, then trigger a new Production redeploy.',
        correct: true,
        explanation:
          'Exact fix! Scoping the fictional production endpoint to Production in Vercel and redeploying injects the value cleanly at build time without touching Git.',
      },
      {
        id: 'fix-save-no-redeploy',
        label: 'Add PUBLIC_CATALOG_API_URL to Production in Vercel settings and refresh the failed deployment URL without redeploying.',
        correct: false,
        explanation:
          'Almost — saving an environment variable in Vercel does NOT retroactively fix a failed build or already-built static bundle. You must trigger a new deployment so the build picks up the variable.',
      },
    ],
    verifyButtonLabel: 'Run Simulated Production Redeploy',
    verifiedSummary:
      'Redeploy verified: Production loaded PUBLIC_CATALOG_API_URL = https://api.studypulse.example, built all 7 routes cleanly, and reached READY (HTTP 200).',
    fixedSnippetLabel: 'Verified Vercel CLI / Dashboard configuration (fictional values)',
    fixedSnippet: `# Add the missing Production-scoped variable (fictional demo URL)
vercel env add PUBLIC_CATALOG_API_URL production
# Value: https://api.studypulse.example

# Trigger a fresh Production build so static pages pick up the new env var
vercel --prod`,
  },
  {
    id: 'sql-left-join-dropped-rows',
    shortTitle: 'SQL LEFT JOIN Rows',
    title: 'SQL: Why Did My Query Drop Rows?',
    category: 'Databases & SQL',
    stage: 'Learn Next',
    duration: '8 min',
    summary:
      'A query uses LEFT JOIN to list all 4 students alongside their graded Lab 1 submissions, yet Kenji and Liam disappear from the result. Inspect the tables and execution steps to fix it.',
    clueCount: 4,
    url: '/stuck/debugging-lab?lab=sql-left-join-dropped-rows',
    relatedGuideTitle: 'Databases: SQL, Joins, Indexes & RLS',
    relatedGuideUrl: '/learn/databases-sql-and-rls',
    diagnosisPrompt:
      'Why did the LEFT JOIN query return only 2 rows (Maya and Sofia) instead of keeping all 4 students?',
    diagnosisHint:
      'Inspect the "Step-by-Step Execution" tab: look at what sub.status holds for Kenji and Liam right before the WHERE clause runs.',
    diagnosisOptions: [
      {
        id: 'diag-table-order',
        label: 'students and submissions are in the wrong order; submissions must be on the left side of the join.',
        correct: false,
        explanation:
          'Not quite — students is the table whose rows we want to keep, so students belongs on the left side of LEFT JOIN.',
      },
      {
        id: 'diag-where-filters-left-join',
        label: 'WHERE sub.status = \'graded\' runs after the LEFT JOIN, discarding rows where sub.status is NULL (Liam) or \'draft\' (Kenji) and turning it into an INNER JOIN.',
        correct: true,
        explanation:
          'Correct diagnosis! A WHERE filter on the right-hand table runs after LEFT JOIN pads unmatched rows with NULL, eliminating both unmatched students (Liam) and students with only draft rows (Kenji).',
      },
      {
        id: 'diag-missing-group-by',
        label: 'The query is missing a GROUP BY s.id clause, so PostgreSQL dropped the extra rows.',
        correct: false,
        explanation:
          'There are no aggregate functions (COUNT, SUM) here, and a missing GROUP BY throws a syntax error rather than silently dropping rows.',
      },
      {
        id: 'diag-order-by',
        label: 'ORDER BY s.id removed rows that contain NULL values.',
        correct: false,
        explanation:
          'ORDER BY only sorts rows; it never filters or drops rows from a result set.',
      },
    ],
    fixPrompt: 'Where should you place the status filter so all 4 students stay in the output?',
    fixHint:
      'Compare what happens to Kenji (who has a "draft" row) if you filter in WHERE vs inside the LEFT JOIN ... ON condition.',
    fixOptions: [
      {
        id: 'fix-inner-join',
        label: 'Replace LEFT JOIN with INNER JOIN and keep WHERE sub.status = \'graded\'.',
        correct: false,
        explanation:
          'INNER JOIN still drops Kenji and Liam — it only returns students who have a matching graded submission.',
      },
      {
        id: 'fix-where-or-null',
        label: 'Keep the filter in WHERE as: WHERE sub.status = \'graded\' OR sub.status IS NULL.',
        correct: false,
        explanation:
          'Subtle trap! That brings back Liam (no submission row → NULL), but STILL drops Kenji because Kenji has a "draft" row where sub.status is neither \'graded\' nor NULL!',
      },
      {
        id: 'fix-move-to-on',
        label: 'Move the filter into the JOIN condition: ON sub.student_id = s.id AND sub.status = \'graded\', and remove the WHERE clause.',
        correct: true,
        explanation:
          'Exact fix! Filtering inside ON restricts which submission rows match during the join while guaranteeing every row from students (Maya, Kenji, Sofia, and Liam) is preserved.',
      },
    ],
    verifyButtonLabel: 'Run Corrected SQL & Compare Output',
    verifiedSummary:
      'Query verified: All 4 students are retained — Maya and Sofia show their graded Lab 1 rows, while Kenji and Liam stay in the table with NULL submission columns.',
    fixedSnippetLabel: 'Verified PostgreSQL query',
    fixedSnippet: `SELECT s.name, sub.title, sub.status
FROM students s
LEFT JOIN submissions sub
  ON sub.student_id = s.id
  AND sub.status = 'graded'
ORDER BY s.id;`,
  },
];

export function getLabById(rawId: string | null | undefined): LabScenarioMeta {
  const clean = (rawId || '').trim().toLowerCase();
  return DEBUGGING_LABS.find((lab) => lab.id === clean) || DEBUGGING_LABS[0];
}

export function evaluateLabScore(params: {
  wrongAttempts: number;
  hintsUsed: number;
  cluesInspected: number;
  totalClues: number;
}): { score: number; achievements: string[] } {
  const score = Math.max(40, 100 - params.wrongAttempts * 15 - params.hintsUsed * 10);
  const achievements = ['First Root Cause'];
  if (params.hintsUsed === 0) achievements.push('Zero-Hint Detective');
  if (params.cluesInspected >= params.totalClues) achievements.push('Full Inspector');
  if (params.wrongAttempts === 0) achievements.push('First-Try Fixer');
  return { score, achievements };
}
