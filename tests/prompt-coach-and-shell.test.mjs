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

test('Prompt Coach produces a ready-to-use art-store rewrite with zero bracketed placeholders', () => {
  assert.equal(coachPrompt('').kind, 'empty');
  assert.equal(coachPrompt('   \n\t ').kind, 'empty');

  const art = coachPrompt('create a ecommerce website about arts');
  assert.equal(art.kind, 'coached');
  assert.equal(art.resolvedGoal, 'create');
  assert.equal(art.isAlreadyClear, false);

  // Ready-to-use rewrite with NO bracketed placeholders to fill in
  assert.equal(/\[[^\]]+\]/.test(art.improvedPrompt), false, 'Improved prompt must not contain bracketed placeholders');
  assert.ok(/art/i.test(art.improvedPrompt), 'Rewrite must keep the online art store idea');
  assert.ok(/cart/i.test(art.improvedPrompt) && /checkout/i.test(art.improvedPrompt), 'Rewrite must cover shopping cart and checkout');
  assert.ok(/flexible/i.test(art.improvedPrompt), 'Rewrite must keep unspecified stack/payments flexible');
  assert.ok(/ask me/i.test(art.improvedPrompt), 'Rewrite should include an actionable clarification instruction');

  // Specific feedback tailored to the art store prompt
  const unclearText = art.whatWasUnclear.map((i) => `${i.title} ${i.detail}`).join(' ').toLowerCase();
  const improvedText = art.whatImproved.map((i) => `${i.title} ${i.detail}`).join(' ').toLowerCase();
  assert.ok(unclearText.includes('shopping flow') || unclearText.includes('scope'), 'What was unclear must mention scope/shopping flow');
  assert.ok(improvedText.includes('shopping flow') && improvedText.includes('first version'), 'What improved must explain shopping flow and v1 scope');
});

test('Prompt Coach distinguishes existing-project edits and debugging requests without placeholders', () => {
  const checkout = coachPrompt('add checkout');
  assert.equal(checkout.kind, 'coached');
  assert.equal(checkout.resolvedGoal, 'edit');
  assert.equal(/\[[^\]]+\]/.test(checkout.improvedPrompt), false, 'Edit rewrite must have zero bracketed placeholders');
  assert.ok(checkout.improvedPrompt.toLowerCase().includes('existing project'));
  assert.ok(checkout.whatWasUnclear.length >= 2);
  assert.ok(checkout.whatImproved.length >= 2);

  const login = coachPrompt('fix my login');
  assert.equal(login.kind, 'coached');
  assert.equal(login.resolvedGoal, 'debug');
  assert.equal(/\[[^\]]+\]/.test(login.improvedPrompt), false, 'Debug rewrite must have zero bracketed placeholders');
  const loginUnclear = login.whatWasUnclear.map((i) => i.title.toLowerCase()).join(' | ');
  assert.ok(loginUnclear.includes('expected'), 'Debug feedback must flag missing expected behavior');
  assert.ok(loginUnclear.includes('error') || loginUnclear.includes('status'), 'Debug feedback must flag missing observed error');
  assert.ok(loginUnclear.includes('code') || loginUnclear.includes('file'), 'Debug feedback must flag missing relevant code');
});

test('Prompt Coach recognizes already-detailed prompts, keeps them concise, and preserves explicit constraints', () => {
  const strongPrompt = `In my vanilla JS study planner (index.html and app.js), add a subject filter dropdown above the task list. Constraints: no external libraries, keep localStorage key study-planner:v1 unchanged, and make sure it works at 390px mobile width. Done when: selecting "Math" shows only Math tasks, selecting "All" restores every task, and existing unit tests still pass.`;

  const res = coachPrompt(strongPrompt);
  assert.equal(res.kind, 'coached');
  assert.equal(res.resolvedGoal, 'edit');
  assert.equal(res.isAlreadyClear, true, 'Detailed prompt should be recognized as already clear');
  assert.equal(res.whatWasUnclear.length, 0);
  assert.equal(/\[[^\]]+\]/.test(res.improvedPrompt), false);
  assert.ok(res.improvedPrompt.includes('no external libraries'));
  assert.ok(res.improvedPrompt.includes('study-planner:v1'));
  assert.ok(res.improvedPrompt.length < strongPrompt.length + 220, 'Already-clear rewrite should stay concise');

  const constrainedDebug = `fix my login in auth.js.\nDo not rewrite unrelated routes.\nWait for my attempt first.`;
  const debugRes = coachPrompt(constrainedDebug);
  assert.equal(debugRes.resolvedGoal, 'debug');
  assert.equal(/\[[^\]]+\]/.test(debugRes.improvedPrompt), false);
  assert.ok(
    debugRes.improvedPrompt.toLowerCase().includes('do not rewrite unrelated routes'),
    'Must preserve explicit user constraints'
  );
});

test('Prompt Coach UI uses Improved prompt / Copy prompt / Edit / View original and stays strictly local', () => {
  assert.ok(FICTIONAL_PROMPT_EXAMPLES.length >= 3);
  for (const ex of FICTIONAL_PROMPT_EXAMPLES) {
    const res = coachPrompt(ex.prompt, ex.goal);
    assert.equal(res.kind, 'coached', `Example ${ex.id} failed`);
    assert.equal(/\[[^\]]+\]/.test(res.improvedPrompt), false, `Example ${ex.id} must not output bracketed placeholders`);
  }

  const coachPage = fs.readFileSync(path.resolve('src/pages/ai/prompt-coach.astro'), 'utf8');
  assert.ok(coachPage.includes('Improved prompt'), 'Heading must be renamed to Improved prompt');
  assert.ok(coachPage.includes('Copy prompt'), 'Button must be renamed to Copy prompt');
  assert.equal(coachPage.includes('Suggested draft'), false, 'Old "Suggested draft" label must be removed');
  assert.equal(coachPage.includes('Copy suggested draft'), false, 'Old "Copy suggested draft" label must be removed');
  assert.ok(coachPage.includes('What was unclear in the original'), 'Missing "What was unclear in the original" section');
  assert.ok(coachPage.includes('What changed and why'), 'Missing "What changed and why" section');
  assert.ok(coachPage.includes('View original'), 'Missing "View original" disclosure');
  assert.ok(
    coachPage.includes('Remove passwords, API keys, and private data before pasting'),
    'Missing privacy reminder'
  );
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
