import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import nspell from 'nspell';
import {
  coachPrompt,
  FICTIONAL_PROMPT_EXAMPLES,
} from '../src/lib/prompt-coach.ts';
import { normalizePromptText } from '../src/lib/text-normalizer.ts';
import { computePromptWordDiff } from '../src/lib/prompt-diff.ts';
import {
  checkOnDeviceAIAvailability,
  validateOnDeviceRewrite,
  runOnDevicePromptRewrite,
} from '../src/lib/on-device-ai.ts';
import { normalizeShell, TERMINAL_STORAGE_KEY } from '../src/lib/terminal-pref.ts';

const aff = fs.readFileSync(path.resolve('node_modules/dictionary-en/index.aff'), 'utf8');
const dic = fs.readFileSync(path.resolve('node_modules/dictionary-en/index.dic'), 'utf8');
const spell = nspell({ aff, dic });
const realSpellChecker = {
  correct: (word) => spell.correct(word),
  suggest: (word) => spell.suggest(word),
};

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
    const res = coachPrompt(ex.prompt, ex.goal, { spellChecker: realSpellChecker });
    assert.equal(res.kind, 'coached', `Example ${ex.id} failed`);
    // Disallow fill-in placeholders like [paste the exact error] while allowing real code literals like [80, 91]
    assert.equal(
      /\[[a-z][a-z\s-]{2,}\]/i.test(res.improvedPrompt),
      false,
      `Example ${ex.id} must not output bracketed placeholders`
    );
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

test('Text normalizer handles typos, swapped letters, duplicate words, joined words, and protects code/compounds/Taglish', () => {
  // Valid compounds & developer identifiers stay untouched
  const protectedInput =
    'Update `src/pages/checkout.astro` and `PUBLIC_API_URL` on my website checkout navbar using https://example.dev/api and `npm run build` without breaking `loginpage_id`';
  const protRes = normalizePromptText(protectedInput, { spellChecker: realSpellChecker });
  assert.equal(protRes.correctedText, protectedInput, 'Valid compounds, code, paths, URLs, and env vars must not be altered');
  assert.equal(protRes.appliedCorrections.length, 0);
  assert.equal(protRes.suggestedCorrections.length, 0);

  // Typos, duplicate words, and clearly joined words ("loginpage") are fixed and reported
  const messy = 'crate a a schol atendance webiste with loginpage and export to csv no paid api';
  const messyRes = normalizePromptText(messy, { spellChecker: realSpellChecker });
  assert.equal(
    messyRes.correctedText,
    'create a school attendance website with login page and export to csv no paid api'
  );
  assert.ok(messyRes.appliedCorrections.some((c) => c.from === 'crate' && c.to === 'create'));
  assert.ok(messyRes.appliedCorrections.some((c) => c.from === 'loginpage' && c.to === 'login page' && c.category === 'spacing'));
  assert.ok(messyRes.appliedCorrections.some((c) => c.category === 'duplicate'));

  // Uncertain dictionary corrections remain opt-in suggestions unless accepted
  const uncertain = 'add a chartt view to my checkout website';
  const unaccepted = normalizePromptText(uncertain, { spellChecker: realSpellChecker });
  assert.ok(unaccepted.correctedText.includes('chartt'), 'Uncertain typo must stay intact until accepted');
  assert.ok(
    unaccepted.suggestedCorrections.some((s) => s.from === 'chartt' && s.to === 'chart' && s.confidence === 'suggestion'),
    'nspell should propose chartt -> chart as an opt-in suggestion'
  );

  const acceptedId = unaccepted.suggestedCorrections.find((s) => s.from === 'chartt').id;
  const accepted = normalizePromptText(uncertain, {
    spellChecker: realSpellChecker,
    acceptedSuggestions: [acceptedId],
  });
  assert.ok(accepted.correctedText.includes('chart view'), 'Accepted suggestion must be applied cleanly');
});

test('Prompt Coach produces distinct, tailored rewrites for school attendance, Taglish mobile fix, Python debug, and conflicting constraints', () => {
  // 1. School attendance app with typos + joined word + constraint
  const school = coachPrompt(
    'crate a schol atendance webiste with loginpage and export to csv no paid api',
    'auto',
    { spellChecker: realSpellChecker }
  );
  assert.equal(school.resolvedGoal, 'create');
  assert.ok(/attendance/i.test(school.improvedPrompt));
  assert.ok(/csv/i.test(school.improvedPrompt));
  assert.ok(/no paid api/i.test(school.improvedPrompt));
  assert.ok(school.optionalIdeas.length >= 1, 'Optional ideas should be separated outside the copied prompt');
  for (const idea of school.optionalIdeas) {
    assert.equal(school.improvedPrompt.includes(idea), false, 'Optional ideas must stay outside improvedPrompt');
  }

  // 2. Taglish mobile layout fix honoring selected goal + extra task + 390 px check
  const mobile = coachPrompt(
    'pa-fix naman ng mobile menu sa navbar.astro nag ooverlap sa 390px screen, keep the current layout and also add a close button on Escape',
    'edit',
    { spellChecker: realSpellChecker }
  );
  assert.equal(mobile.resolvedGoal, 'edit', 'Must honor user-selected goal');
  assert.equal(mobile.appliedCorrections.length, 0, 'Must preserve Taglish words without false spell edits');
  assert.ok(mobile.improvedPrompt.includes('navbar.astro'));
  assert.ok(mobile.improvedPrompt.includes('390 px'));
  assert.ok(mobile.improvedPrompt.toLowerCase().includes('keep the current layout'));
  assert.ok(mobile.improvedPrompt.toLowerCase().includes('close button on escape'));
  assert.ok(
    mobile.whatImproved.some((i) => i.title.includes('390 px')),
    'What improved must explain why the 390 px check was added'
  );

  // 3. Python debugging with typo & inline code preserved (and decimal expected output like 85.5)
  const pyDebug = coachPrompt(
    'my pyhton script `summary.py` throws `KeyError: "amount"` when parsing `expenses.csv` expected total 1500 but crashes on row 2',
    'debug',
    { spellChecker: realSpellChecker }
  );
  assert.equal(pyDebug.resolvedGoal, 'debug');
  assert.ok(pyDebug.appliedCorrections.some((c) => c.from === 'pyhton' && c.to === 'python'));
  assert.ok(pyDebug.improvedPrompt.includes('`summary.py`'));
  assert.ok(pyDebug.improvedPrompt.includes('`KeyError: "amount"`'));
  assert.ok(pyDebug.improvedPrompt.includes('`expenses.csv`'));

  const pyFloat = coachPrompt(
    'fix my pyhton script `grades.py`, it prints None instead of 85.5 when calling calc_avg([80, 91])',
    'auto',
    { spellChecker: realSpellChecker }
  );
  assert.ok(pyFloat.improvedPrompt.includes('`85.5`'), 'Expected decimal output 85.5 must be preserved intact');
  assert.ok(pyFloat.improvedPrompt.includes('calc_avg([80, 91])'));

  // Distinct rewrites across the three tasks
  assert.notEqual(school.improvedPrompt, mobile.improvedPrompt);
  assert.notEqual(mobile.improvedPrompt, pyDebug.improvedPrompt);
  assert.notEqual(school.improvedPrompt, pyDebug.improvedPrompt);

  // 4. Conflicting constraints detection
  const conflict = coachPrompt(
    'rebuild my checkout website with Tailwind and keep the current layout with no external libraries',
    'edit',
    { spellChecker: realSpellChecker }
  );
  assert.ok(
    conflict.whatWasUnclear.some((i) => /conflict/i.test(i.title)),
    'Must flag conflicting constraints in What was unclear'
  );
});

test('Prompt Coach word-level diff preserves whitespace and missing-space fixes cleanly', () => {
  const diff = computePromptWordDiff(
    'crate a loginpage\nno paid API',
    'create a login page\nno paid API'
  );
  assert.equal(diff.hasChanges, true);
  assert.ok(diff.segments.some((s) => s.kind === 'removed' && s.value === 'loginpage'));
  assert.ok(
    diff.segments.some((s) => s.kind === 'added' && s.value.includes('login') && s.value.includes('page')),
    'Missing-space split must show the inserted space cleanly'
  );
  // Reconstructing added + unchanged yields the exact target string with newlines & spaces intact
  const reconstructedAfter = diff.segments
    .filter((s) => s.kind !== 'removed')
    .map((s) => s.value)
    .join('');
  assert.equal(reconstructedAfter, 'create a login page\nno paid API');

  const reconstructedBefore = diff.segments
    .filter((s) => s.kind !== 'added')
    .map((s) => s.value)
    .join('');
  assert.equal(reconstructedBefore, 'crate a loginpage\nno paid API');
});

test('On-device LanguageModel helper checks availability, validates constraints/identifiers, reports progress, and falls back safely', async () => {
  // 1. Unavailable when browser lacks LanguageModel API
  assert.equal(await checkOnDeviceAIAvailability(null), 'unavailable');
  const unavailOut = await runOnDevicePromptRewrite({
    originalPrompt: 'fix Header.astro at 390px',
    correctedPrompt: 'fix Header.astro at 390px',
    ruleBasedRewrite: 'Rule rewrite',
    resolvedGoal: 'debug',
    goalLabel: 'Debug an issue',
    api: null,
  });
  assert.equal(unavailOut.ok, false);

  // 2. Output validation rejects dropped technical identifiers, constraints, or placeholders
  const badDrop = validateOnDeviceRewrite(
    'Please redesign the mobile header using Tailwind CSS so it looks modern and responsive.',
    'fix mobile overlap in `Header.astro` at 390px, keep the current layout and do not add tailwind'
  );
  assert.equal(badDrop.ok, false);
  assert.ok(badDrop.issues.some((i) => i.includes('Header.astro')));
  assert.ok(badDrop.issues.some((i) => i.includes('current layout')));

  const badPlaceholder = validateOnDeviceRewrite(
    'Debug `summary.py` with [paste your error here] and verify output.',
    'debug `summary.py`'
  );
  assert.equal(badPlaceholder.ok, false);

  // 3. Mocked downloadable -> available flow tracks download progress and validates good output
  const progressEvents = [];
  let destroyed = false;
  const mockApi = {
    async availability() {
      return 'downloadable';
    },
    async create(opts) {
      if (opts?.monitor) {
        const listeners = [];
        opts.monitor({
          addEventListener(_t, fn) {
            listeners.push(fn);
          },
        });
        listeners.forEach((fn) => fn({ loaded: 0.4 }));
        listeners.forEach((fn) => fn({ loaded: 1.0 }));
      }
      return {
        async prompt() {
          return 'Help me fix the mobile menu overlap in `Header.astro` at 390 px. Keep the current layout intact and do not add tailwind. First ask for the CSS rules if not provided, then confirm 0 px overflow at 390 px.';
        },
        destroy() {
          destroyed = true;
        },
      };
    },
  };

  assert.equal(await checkOnDeviceAIAvailability(mockApi), 'downloadable');
  const goodOut = await runOnDevicePromptRewrite({
    originalPrompt: 'fix mobile menu overlap in `Header.astro` at 390px, keep the current layout and do not add tailwind',
    correctedPrompt: 'fix mobile menu overlap in `Header.astro` at 390px, keep the current layout and do not add tailwind',
    ruleBasedRewrite: 'Rule rewrite',
    resolvedGoal: 'debug',
    goalLabel: 'Debug an issue',
    api: mockApi,
    onProgress: (p) => progressEvents.push(p),
  });
  assert.equal(goodOut.ok, true);
  assert.deepEqual(progressEvents, [40, 100]);
  assert.equal(destroyed, true, 'LanguageModel session must be destroyed after completion');
});
