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
import {
  redactErrorLog,
  extractUsefulStackFrame,
  buildRedactedBugReport,
  REDACTION_CAVEAT,
} from '../src/lib/error-redactor.ts';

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

test('Core required error signatures match their exact guides with read-only diagnostic commands and shell preference', () => {
  // Module not found (Node ESM + CJS + Python) honoring preferredShell
  const modEsmPs = analyzePastedError("Error [ERR_MODULE_NOT_FOUND]: Cannot find module '/demo/utils.js'", {
    preferredShell: 'powershell',
  });
  assert.equal(modEsmPs.kind, 'match');
  assert.equal(modEsmPs.matches[0].guideSlug, 'module-not-found');
  assert.equal(modEsmPs.matches[0].command?.command, 'pwd ; ls');
  assert.equal(modEsmPs.matches[0].command?.readOnly, true);

  const modEsmBash = analyzePastedError("Error [ERR_MODULE_NOT_FOUND]: Cannot find module '/demo/utils.js'", {
    preferredShell: 'bash',
  });
  assert.equal(modEsmBash.matches[0].command?.command, 'pwd && ls');

  const modPy = analyzePastedError("Traceback (most recent call last):\n  File \"main.py\", line 1\nModuleNotFoundError: No module named 'requests'");
  assert.equal(modPy.kind, 'match');
  assert.equal(modPy.matches[0].guideSlug, 'module-not-found');
  assert.equal(modPy.matches[0].command?.command, 'python -m pip list');

  // EADDRINUSE & ERR_CONNECTION_REFUSED honoring preferredShell
  const portBusyBash = analyzePastedError('Error: listen EADDRINUSE: address already in use :::4321', {
    preferredShell: 'bash',
  });
  assert.equal(portBusyBash.kind, 'match');
  assert.equal(portBusyBash.matches[0].guideSlug, 'localhost-wont-open');
  assert.ok(portBusyBash.matches[0].command?.command.includes('lsof -i :4321'), 'Expected Bash lsof check for port 4321');

  const portBusyPs = analyzePastedError('Error: listen EADDRINUSE: address already in use :::4321', {
    preferredShell: 'powershell',
  });
  assert.ok(
    portBusyPs.matches[0].command?.command.includes('Get-NetTCPConnection -LocalPort 4321'),
    'Expected PowerShell Get-NetTCPConnection check for port 4321'
  );

  const connRefused = analyzePastedError('Failed to load resource: net::ERR_CONNECTION_REFUSED at http://localhost:5173');
  assert.equal(connRefused.kind, 'match');
  assert.equal(connRefused.matches[0].guideSlug, 'localhost-wont-open');
  assert.equal(connRefused.matches[0].command, null);

  // JavaScript TypeError reading properties of undefined
  const jsTypeErr = analyzePastedError("Uncaught TypeError: Cannot read properties of undefined (reading 'map')\n    at renderList (app.js:18:12)");
  assert.equal(jsTypeErr.kind, 'match');
  assert.equal(jsTypeErr.matches[0].guideSlug, 'page-is-blank');
  assert.equal(jsTypeErr.matches[0].command, null, 'Blank-page guide uses DevTools check, not a shell command');
  assert.ok(jsTypeErr.matches[0].firstCheck.includes('app.js:18:12'), 'First check should cite exact file:line');

  // Git push rejected (non-fast-forward) prefers read-only diagnostic check before mutating git pull
  const gitErr = analyzePastedError(" ! [rejected] main -> main (non-fast-forward)\nerror: failed to push some refs to 'https://github.com/example/demo.git'");
  assert.equal(gitErr.kind, 'match');
  assert.equal(gitErr.matches[0].guideSlug, 'git-push-rejected');
  assert.equal(gitErr.matches[0].command?.command, 'git status -sb');
  assert.equal(gitErr.matches[0].command?.readOnly, true);
  assert.ok(
    gitErr.matches[0].whatToDoNext.includes('git pull --rebase origin main'),
    'Safe fix command belongs in What to do next after diagnostic check'
  );

  // Vercel missing environment variable
  const vercelEnv = analyzePastedError('Vercel build failed: Missing required environment variable PUBLIC_DEMO_API_URL in production');
  assert.equal(vercelEnv.kind, 'match');
  assert.equal(vercelEnv.matches[0].guideSlug, 'works-locally-fails-on-vercel');
  assert.ok(vercelEnv.matches[0].firstCheck.includes('PUBLIC_DEMO_API_URL'));
  assert.equal(vercelEnv.matches[0].command?.command, 'npm run build');

  // Every match provides the complete 4-part actionable flow
  for (const m of [modEsmPs.matches[0], gitErr.matches[0], vercelEnv.matches[0]]) {
    assert.ok(m.firstCheck.length > 15);
    assert.ok(m.whyThisMatches.errorLine.length > 3 && m.whyThisMatches.explanation.length > 15);
    assert.ok(m.whatToDoNext.length > 15);
    assert.ok(m.howToVerify.length > 15);
  }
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

test('Stronger root-cause clues rank strictly above generic build wrappers in noisy logs', () => {
  const noisyLog = `14:02:11.201 Running "npm run build"
14:02:14.889 [vite] Rollup failed to resolve import
Error: Cannot find module './Header' imported from /vercel/path0/src/pages/index.astro
14:02:14.912 Error: Command "npm run build" exited with 1
Vercel build failed`;

  const res = analyzePastedError(noisyLog);
  assert.equal(res.kind, 'multiple');
  assert.equal(res.didYouMean, null, 'Normal English "resolve" in Vite log must not trigger ERESOLVE Did-you-mean');
  assert.ok(res.matches.length >= 2 && res.matches.length <= 3);
  assert.equal(
    res.matches[0].guideSlug,
    'module-not-found',
    'Concrete Cannot find module ./Header clue MUST rank before generic npm/Vercel build exit wrapper'
  );
  assert.equal(res.matches[0].specificity, 'root-cause');
  assert.ok(res.matches[0].firstCheck.includes('./Header'), 'First check must reference ./Header');
  assert.ok(res.matches[0].firstCheck.includes('src/pages/index.astro'), 'First check must reference src/pages/index.astro');
  assert.equal(res.matches[1].guideSlug, 'works-locally-fails-on-vercel');
  assert.equal(res.matches[1].specificity, 'wrapper');
  assert.ok(res.matches[1].secondaryClueNote, 'Secondary wrapper should explain why #1 comes first');
  for (const m of res.matches) {
    assert.ok(m.distinguishHint.length > 10, `Missing distinguishHint on ${m.guideSlug}`);
  }
});

test('Mistyped error names return a separate Did-you-mean suggestion without faking an exact match', () => {
  const typoRes = analyzePastedError("ModuelNotFoundError: No moduel named 'flask'");
  assert.equal(typoRes.kind, 'vague', 'Typo must not masquerade as an exact match');
  assert.equal(typoRes.matches.length, 0);
  assert.ok(typoRes.didYouMean, 'Should offer Did you mean suggestion');
  assert.equal(typoRes.didYouMean.rawToken, 'ModuelNotFoundError');
  assert.equal(typoRes.didYouMean.suggestedTerm, 'ModuleNotFoundError');
  assert.equal(typoRes.didYouMean.guideSlug, 'module-not-found');

  // Re-analyzing the suggestedQuery yields the exact Python module-not-found match
  const rechecked = analyzePastedError(typoRes.didYouMean.suggestedQuery);
  assert.equal(rechecked.kind, 'match');
  assert.equal(rechecked.matches[0].guideSlug, 'module-not-found');
  assert.ok(rechecked.matches[0].firstCheck.includes('flask'));

  // Bare 404 asks one specific missing detail (failed URL / request line) and produces no false Did-you-mean
  const bare404 = analyzePastedError('404');
  assert.equal(bare404.kind, 'vague');
  assert.equal(bare404.didYouMean, null);
  assert.ok(/Request URL|request line/i.test(bare404.guidance?.missingDetailQuestion || ''));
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
  assert.ok(stuckPage.includes('Copy redacted bug report'), 'Missing Copy redacted bug report button');
});

test('Secret redactor masks fictional headers, API keys, JWTs, passwords, and connection strings while preserving original text', () => {
  const fictionalLog = [
    'Error: 401 Unauthorized calling https://api.example.test/v1/items?api_key=demo_query_secret_999',
    'Authorization: Bearer demo_bearer_token_abc123456789',
    'JWT: eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJzdWIiOiJzdHVkZW50XzEifQ.fictionalSigValue12345',
    'OPENAI_KEY=sk-proj-fictionalDemoKey1234567890abcd',
    'DATABASE_URL=postgresql://student_admin:SuperSecretDemoPass99@db.example.test:5432/appdb',
    'DB_PASSWORD=anotherFictionalPassword42',
    '    at loadItems (C:\\Users\\troy_demo\\projects\\app\\src\\api.ts:24:9)',
  ].join('\n');

  const res = redactErrorLog(fictionalLog);
  assert.ok(res.totalRedacted >= 6, `Expected at least 6 redactions, got ${res.totalRedacted}`);
  assert.equal(res.redactedText.includes('demo_bearer_token_abc123456789'), false);
  assert.equal(res.redactedText.includes('fictionalSigValue12345'), false);
  assert.equal(res.redactedText.includes('sk-proj-fictionalDemoKey1234567890abcd'), false);
  assert.equal(res.redactedText.includes('SuperSecretDemoPass99'), false);
  assert.equal(res.redactedText.includes('anotherFictionalPassword42'), false);
  assert.equal(res.redactedText.includes('demo_query_secret_999'), false);
  assert.equal(res.redactedText.includes('troy_demo'), false);
  // Structural clues stay intact for debugging
  assert.ok(res.redactedText.includes('postgresql://[REDACTED_USER]:[REDACTED_PASSWORD]@db.example.test:5432/appdb'));
  assert.ok(res.redactedText.includes('401 Unauthorized'));
  assert.ok(res.redactedText.includes('C:\\Users\\<user>\\projects\\app\\src\\api.ts:24:9'));
});

test('Stack frame highlighter prefers app-code frames over node_modules/runtime frames and builds complete redacted bug reports', () => {
  const jsStack = `TypeError: Cannot read properties of undefined (reading 'map')
    at renderWithHooks (file:///workspace/node_modules/react-dom/cjs/react-dom.development.js:14985:18)
    at finalizeResolution (node:internal/modules/esm/resolve:265:11)
    at TaskList (file:///Users/student/demo/src/components/TaskList.tsx:42:17)
    at App (file:///Users/student/demo/src/App.tsx:19:5)`;

  const jsFrame = extractUsefulStackFrame(jsStack);
  assert.ok(jsFrame, 'Expected JS stack frame');
  assert.equal(jsFrame.source, 'js-stacktrace-parser');
  assert.equal(jsFrame.isLikelyAppCode, true);
  assert.equal(jsFrame.skippedFrameworkFrames, 2);
  assert.ok(jsFrame.file.includes('src/components/TaskList.tsx'));
  assert.equal(jsFrame.file.includes('student'), false, 'Local username must be redacted in displayed frame path');
  assert.equal(jsFrame.lineNumber, 42);
  assert.equal(jsFrame.methodName, 'TaskList');

  const jsAnalysis = analyzePastedError(jsStack);
  assert.ok(
    jsAnalysis.matches[0].firstCheck.includes('TaskList.tsx:42:17'),
    'First check should also point to likely app-code frame rather than react-dom in node_modules'
  );
  const jsReport = buildRedactedBugReport({ rawLog: jsStack, analysis: jsAnalysis });
  assert.equal(
    jsReport.markdown.includes('student'),
    false,
    'Local username must be redacted across EVERY section of the bug report (summary, starting point, excerpt, and first check)'
  );

  // Python traceback prefers user's own script over site-packages
  const pyTrace = `Traceback (most recent call last):
  File "/home/alex/expense-app/summary.py", line 19, in main
    load_csv("data.csv")
  File "/usr/lib/python3.12/csv.py", line 112, in __next__
    return self.reader.__next__()
KeyError: 'amount'`;
  const pyFrame = extractUsefulStackFrame(pyTrace);
  assert.ok(pyFrame, 'Expected Python traceback frame');
  assert.equal(pyFrame.source, 'python-traceback');
  assert.equal(pyFrame.isLikelyAppCode, true);
  assert.ok(pyFrame.file.includes('summary.py'));
  assert.equal(pyFrame.lineNumber, 19);

  // Plain log without frames gracefully returns null and still builds a complete report
  const plainLog = `Authorization: Bearer secret_fictional_token_xyz987\n-bash: node: command not found`;
  assert.equal(extractUsefulStackFrame(plainLog), null);
  const analysis = analyzePastedError(plainLog);
  const report = buildRedactedBugReport({ rawLog: plainLog, analysis });
  assert.equal(report.markdown.includes('secret_fictional_token_xyz987'), false);
  assert.ok(report.markdown.includes('**Error summary:**'));
  assert.ok(report.markdown.includes('**Redacted log excerpt:**'));
  assert.ok(report.markdown.includes('**Suggested first check:**'));
  assert.equal(report.caveat, REDACTION_CAVEAT);
});
