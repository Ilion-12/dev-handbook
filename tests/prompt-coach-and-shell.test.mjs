import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {
  coachPrompt,
  FICTIONAL_PROMPT_EXAMPLES,
} from '../src/lib/prompt-coach.ts';
import { normalizeShell, TERMINAL_STORAGE_KEY } from '../src/lib/terminal-pref.ts';

test('Terminal shell preference normalizes safely and powers Setup, Git, and Deploy lessons', () => {
  assert.equal(normalizeShell('bash'), 'bash');
  assert.equal(normalizeShell('powershell'), 'powershell');
  assert.equal(normalizeShell(null), 'powershell');
  assert.equal(normalizeShell('zsh'), 'powershell');
  assert.equal(TERMINAL_STORAGE_KEY, 'dev-handbook:terminal:v1');

  for (const slug of ['setup-and-terminal', 'git-and-github', 'ship-a-project']) {
    const md = fs.readFileSync(path.resolve('content/start-here', `${slug}.md`), 'utf8');
    assert.ok(md.includes('data-shell-block'), `${slug}.md must include data-shell-block`);
    assert.ok(md.includes('data-shell-pane="powershell"'), `${slug}.md missing PowerShell pane`);
    assert.ok(md.includes('data-shell-pane="bash"'), `${slug}.md missing Bash pane`);
    assert.ok(md.includes('data-shell-copy'), `${slug}.md missing active-variant copy button`);
  }

  const setupMd = fs.readFileSync(path.resolve('content/start-here/setup-and-terminal.md'), 'utf8');
  assert.ok(setupMd.includes('PowerShell only'), 'Setup lesson should label single-shell example');

  const cloudBridge = fs.readFileSync(path.resolve('src/scripts/handbook-cloud.ts'), 'utf8');
  assert.ok(
    cloudBridge.includes('preferred_terminal') && cloudBridge.includes('initShellSwitchers'),
    'handbook-cloud.ts must sync preferred_terminal with Supabase user_preferences'
  );
});

test('Prompt Coach gives goal-specific feedback for vague debug ("fix my login") and build ("add checkout") prompts', () => {
  assert.equal(coachPrompt('').kind, 'empty');
  assert.equal(coachPrompt('   \n\t ').kind, 'empty');

  const loginRes = coachPrompt('fix my login');
  assert.equal(loginRes.kind, 'coached');
  assert.equal(loginRes.resolvedGoal, 'debug');
  assert.equal(loginRes.isAlreadyClear, false);
  assert.ok(loginRes.whatAlreadyWorks.length >= 1);
  assert.equal(loginRes.whatToImprove.length, 3);
  const loginTitles = loginRes.whatToImprove.map((g) => g.title.toLowerCase()).join(' | ');
  assert.ok(loginTitles.includes('expected'), 'Debug coach should ask for expected behavior');
  assert.ok(loginTitles.includes('error') || loginTitles.includes('observed'), 'Debug coach should ask for observed error');
  assert.ok(loginTitles.includes('code') || loginTitles.includes('file'), 'Debug coach should ask for relevant code');
  assert.ok(loginRes.suggestedDraft.includes('fix my login'), 'Draft must preserve original intent');
  assert.ok(loginRes.suggestedDraft.includes('['), 'Draft must use labeled placeholders for unknown facts');
  assert.ok(loginRes.followUpQuestion && loginRes.followUpQuestion.length > 10);

  const checkoutRes = coachPrompt('add checkout');
  assert.equal(checkoutRes.kind, 'coached');
  assert.equal(checkoutRes.resolvedGoal, 'build');
  assert.equal(checkoutRes.isAlreadyClear, false);
  assert.equal(checkoutRes.whatToImprove.length, 3);
  const checkoutTitles = checkoutRes.whatToImprove.map((g) => g.title.toLowerCase()).join(' | ');
  assert.ok(checkoutTitles.includes('currently exists'), 'Build coach should ask what currently exists');
  assert.ok(checkoutTitles.includes('scope'), 'Build coach should ask what is in scope');
  assert.ok(checkoutTitles.includes('know it works'), 'Build coach should ask how user will know it works');
  assert.ok(checkoutRes.followUpQuestion && checkoutRes.followUpQuestion.length > 10);
});

test('Prompt Coach recognizes strong prompts as already clear and preserves multiline constraints', () => {
  const strongPrompt = `In my TypeScript + Astro study planner (src/pages/index.astro and src/lib/store.ts),
add a priority filter dropdown above the task list.
Constraints: do not use external libraries, keep localStorage key study-planner:v1 unchanged, and make sure it works at 390px mobile width.
Done when: choosing "High" shows only high-priority tasks, choosing "All" restores every task, and npm test passes.`;

  const res = coachPrompt(strongPrompt, 'build');
  assert.equal(res.kind, 'coached');
  assert.equal(res.isAlreadyClear, true, 'Strong prompt with goal, context, constraints & checks should be marked already clear');
  assert.equal(res.whatToImprove.length, 0);
  assert.equal(res.followUpQuestion, null);
  assert.ok(res.suggestedDraft.includes('do not use external libraries'));
  assert.ok(res.suggestedDraft.includes('study-planner:v1'));

  const multilineWithConstraint = `Help me debug my Python script.\nDo not rewrite my whole file.\nGive me one hint first.`;
  const multiRes = coachPrompt(multilineWithConstraint, 'debug');
  assert.equal(multiRes.kind, 'coached');
  assert.ok(
    multiRes.suggestedDraft.toLowerCase().includes('do not rewrite my whole file'),
    'Must preserve explicit user constraints in suggested draft'
  );
});

test('Prompt Coach fictional examples work and UI keeps pasted text strictly in memory', () => {
  assert.equal(FICTIONAL_PROMPT_EXAMPLES.length, 3);
  for (const ex of FICTIONAL_PROMPT_EXAMPLES) {
    const res = coachPrompt(ex.prompt, ex.goal);
    assert.equal(res.kind, 'coached', `Fictional example ${ex.id} failed`);
    assert.ok(res.suggestedDraft.length > 20);
  }

  const coachPage = fs.readFileSync(path.resolve('src/pages/ai/prompt-coach.astro'), 'utf8');
  assert.ok(
    coachPage.includes('Remove passwords, API keys, and private data before pasting'),
    'Prompt Coach must include privacy reminder'
  );
  assert.ok(coachPage.includes('Suggested draft'), 'Output must label the draft as a suggested draft');
  assert.equal(coachPage.includes('localStorage'), false, 'Prompt Coach must not persist prompts to localStorage');
  assert.equal(coachPage.includes('sessionStorage'), false, 'Prompt Coach must not persist prompts to sessionStorage');
  assert.equal(coachPage.includes('fetch('), false, 'Prompt Coach must not send pasted prompts over network');
});

test('6 ordered AI Prompting and AI Engineering lessons and expanded core lessons exist', () => {
  const aiLessons = [
    'write-a-clear-prompt.md',
    'learn-debug-and-review-with-ai.md',
    'anatomy-of-an-ai-feature.md',
    'structured-ai-output.md',
    'build-a-docs-assistant.md',
    'test-an-ai-feature.md',
  ];

  for (const file of aiLessons) {
    const full = path.resolve('content/ai', file);
    assert.equal(fs.existsSync(full), true, `Missing AI lesson content/ai/${file}`);
    const body = fs.readFileSync(full, 'utf8');
    assert.ok(body.includes('outcome:'), `Missing outcome frontmatter in ${file}`);
    assert.ok(body.includes('Practice task'), `Missing practice task in ${file}`);
    assert.ok(body.includes('Expected'), `Missing expected result in ${file}`);
  }

  const jsMd = fs.readFileSync(path.resolve('content/start-here/programming-basics-javascript.md'), 'utf8');
  assert.ok(jsMd.includes('Trace the loop step by step'), 'JS Basics should include loop trace table');
  assert.ok(jsMd.includes('Common mistakes in JavaScript'), 'JS Basics should include common mistakes');

  const pyMd = fs.readFileSync(path.resolve('content/start-here/programming-basics-python.md'), 'utf8');
  assert.ok(pyMd.includes('Common mistakes in Python'), 'Python Basics should include common mistakes');

  const sqlMd = fs.readFileSync(path.resolve('content/learn/databases-sql-and-rls.md'), 'utf8');
  assert.ok(sqlMd.includes('Run a tiny SQL join in 15 seconds'), 'SQL lesson should include quick runnable join near top');
});
