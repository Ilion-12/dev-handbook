import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {
  analyzePastedError,
  normalizeErrorInput,
  ERROR_SIGNATURE_RULES,
  FICTIONAL_ERROR_EXAMPLES,
} from '../src/lib/error-analyzer.ts';

function slugifyHeading(text) {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9\s-]/g, '')
    .trim()
    .replace(/ /g, '-');
}

test('PowerShell and Bash command-not-found wording map accurately with OS-specific commands', () => {
  const psInput = `PS C:\\Users\\student\\project> python app.py
python : The term 'python' is not recognized as the name of a cmdlet, function, script file, or operable program.
At line:1 char:1
+ python app.py
+ ~~~~~~`;

  const psRes = analyzePastedError(psInput);
  assert.equal(psRes.kind, 'match');
  assert.equal(psRes.matches[0].guideSlug, 'command-not-found');
  assert.ok(psRes.matches[0].command?.command.includes('Get-Command'), 'Expected PowerShell Get-Command check');

  const bashRes = analyzePastedError('-bash: node: command not found');
  assert.equal(bashRes.kind, 'match');
  assert.equal(bashRes.matches[0].guideSlug, 'command-not-found');
  assert.ok(bashRes.matches[0].command?.command.includes('which '), 'Expected Bash which check');
});

test('Core required error signatures match their exact guides', () => {
  // Module not found (Node ESM + CJS + Python)
  const modEsm = analyzePastedError("Error [ERR_MODULE_NOT_FOUND]: Cannot find module '/demo/utils.js'");
  assert.equal(modEsm.kind, 'match');
  assert.equal(modEsm.matches[0].guideSlug, 'module-not-found');
  assert.equal(modEsm.matches[0].command?.command, 'pwd && ls');

  const modPy = analyzePastedError("Traceback (most recent call last):\n  File \"main.py\", line 1\nModuleNotFoundError: No module named 'requests'");
  assert.equal(modPy.kind, 'match');
  assert.equal(modPy.matches[0].guideSlug, 'module-not-found');
  assert.equal(modPy.matches[0].command?.command, 'python -m pip list');

  // EADDRINUSE & ERR_CONNECTION_REFUSED
  const portBusy = analyzePastedError('Error: listen EADDRINUSE: address already in use :::4321');
  assert.equal(portBusy.kind, 'match');
  assert.equal(portBusy.matches[0].guideSlug, 'localhost-wont-open');
  assert.ok(portBusy.matches[0].command?.command.includes('4321'), 'Expected detected port 4321 in check command');

  const connRefused = analyzePastedError('Failed to load resource: net::ERR_CONNECTION_REFUSED at http://localhost:5173');
  assert.equal(connRefused.kind, 'match');
  assert.equal(connRefused.matches[0].guideSlug, 'localhost-wont-open');
  assert.equal(connRefused.matches[0].command, null);

  // JavaScript TypeError reading properties of undefined
  const jsTypeErr = analyzePastedError("Uncaught TypeError: Cannot read properties of undefined (reading 'map')\n    at renderList (app.js:18:12)");
  assert.equal(jsTypeErr.kind, 'match');
  assert.equal(jsTypeErr.matches[0].guideSlug, 'page-is-blank');
  assert.equal(jsTypeErr.matches[0].command, null, 'Blank-page guide uses DevTools check, not a shell command');

  // Git push rejected (non-fast-forward)
  const gitErr = analyzePastedError(" ! [rejected] main -> main (non-fast-forward)\nerror: failed to push some refs to 'https://github.com/example/demo.git'");
  assert.equal(gitErr.kind, 'match');
  assert.equal(gitErr.matches[0].guideSlug, 'git-push-rejected');
  assert.equal(gitErr.matches[0].command?.command, 'git pull --rebase origin main');

  // Vercel missing environment variable
  const vercelEnv = analyzePastedError('Vercel build failed: Missing required environment variable PUBLIC_DEMO_API_URL in production');
  assert.equal(vercelEnv.kind, 'match');
  assert.equal(vercelEnv.matches[0].guideSlug, 'works-locally-fails-on-vercel');
  assert.equal(vercelEnv.matches[0].command?.command, 'npm run build');
});

test('Multiline logs with ANSI color codes and mixed casing normalize and match cleanly', () => {
  const ansiLog = `\u001b[31mERROR\u001b[0m  12:04:19 PM
│  \u001b[1maccess to fetch at 'https://api.example.test' has been BLOCKED BY CORS POLICY:\u001b[0m
│  No 'Access-Control-Allow-Origin' header is present on the requested resource.`;

  const cleaned = normalizeErrorInput(ansiLog);
  assert.equal(cleaned.includes('\u001b'), false, 'ANSI escape sequences must be stripped');

  const res = analyzePastedError(ansiLog);
  assert.equal(res.kind, 'match');
  assert.equal(res.matches[0].guideSlug, 'cors-blocked');
});

test('Overlapping multi-cause logs return up to 3 likely guides with distinguish hints', () => {
  const overlappingLog = `Vercel build failed: Command "npm run build" exited with 1
Error: Cannot find module './Header' imported from /vercel/path0/src/pages/index.astro`;

  const res = analyzePastedError(overlappingLog);
  assert.equal(res.kind, 'multiple');
  assert.ok(res.matches.length >= 2 && res.matches.length <= 3);
  const slugs = res.matches.map((m) => m.guideSlug);
  assert.ok(slugs.includes('works-locally-fails-on-vercel'), 'Expected Vercel guide in overlapping matches');
  assert.ok(slugs.includes('module-not-found'), 'Expected module-not-found guide in overlapping matches');
  for (const m of res.matches) {
    assert.ok(m.distinguishHint.length > 10, `Missing distinguishHint on ${m.guideSlug}`);
  }
});

test('Blank input, generic words, bare 404, unknown text, and bare stack traces do not false-match', () => {
  assert.equal(analyzePastedError('').kind, 'empty');
  assert.equal(analyzePastedError('   \n\t  ').kind, 'empty');

  const vagueInputs = [
    'error',
    'failed',
    '404',
    'HTTP 404 Not Found',
    'something went wrong please help',
    'xyzzy frobnicator quux 999',
    '    at renderTasks (app.js:18:27)\n    at loadData (app.js:9:5)\n    at init (app.js:2:1)',
  ];

  for (const sample of vagueInputs) {
    const res = analyzePastedError(sample);
    assert.equal(res.kind, 'vague', `Expected vague result for: ${sample}`);
    assert.equal(res.matches.length, 0);
    assert.ok(res.guidance && res.guidance.nextLineTip.length > 15);
  }
});

test('All signature rules point to real stuck guides, valid section anchors, and supported commands', () => {
  assert.ok(ERROR_SIGNATURE_RULES.length >= 10, 'Expected at least 10 typed error signature rules');

  for (const rule of ERROR_SIGNATURE_RULES) {
    const mdPath = path.resolve('content/stuck', `${rule.guideSlug}.md`);
    assert.equal(fs.existsSync(mdPath), true, `Missing guide file for rule ${rule.id}: ${mdPath}`);

    const mdContent = fs.readFileSync(mdPath, 'utf8');
    const [urlPath, hash] = rule.guideUrl.split('#');
    assert.equal(urlPath, `/stuck/${rule.guideSlug}`);

    if (hash) {
      const headingSlugs = Array.from(mdContent.matchAll(/^##\s+(.+)$/gm)).map((m) => slugifyHeading(m[1]));
      if (rule.guideSlug === 'page-is-blank') {
        headingSlugs.push('first-check');
      }
      assert.ok(
        headingSlugs.includes(hash),
        `Rule ${rule.id} links to #${hash}, which does not match headings [${headingSlugs.join(', ')}] in ${rule.guideSlug}.md`
      );
    }

    if (rule.getCommand) {
      // Check default sample invocation command appears conceptually in the guide
      const sampleCmd = rule.getCommand('PS C:\\> EADDRINUSE 3000 non-fast-forward relation "t" does not exist TS2532 file://');
      if (sampleCmd) {
        const baseToken = sampleCmd.command.split(/\s+/)[0];
        assert.ok(
          mdContent.includes(baseToken),
          `Rule ${rule.id} returns command "${sampleCmd.command}" whose base "${baseToken}" is not backed by ${rule.guideSlug}.md`
        );
      }
    }
  }
});

test('All built-in fictional examples match cleanly and Paste Your Error UI keeps input strictly local', () => {
  assert.ok(FICTIONAL_ERROR_EXAMPLES.length >= 4);
  for (const ex of FICTIONAL_ERROR_EXAMPLES) {
    const res = analyzePastedError(ex.sample);
    assert.ok(res.kind === 'match' || res.kind === 'multiple', `Fictional example "${ex.id}" did not match`);
  }

  const stuckPage = fs.readFileSync(path.resolve('src/pages/stuck/index.astro'), 'utf8');
  assert.ok(
    stuckPage.includes('Your error text stays in this browser. Remove any secrets before pasting.'),
    'Missing required privacy note in Paste your error panel'
  );
  assert.equal(stuckPage.includes('localStorage'), false, 'Paste your error page must not store pasted input in localStorage');
  assert.equal(stuckPage.includes('sessionStorage'), false, 'Paste your error page must not store pasted input in sessionStorage');
  assert.equal(stuckPage.includes('fetch('), false, 'Paste your error page must not send pasted input over network');
});
