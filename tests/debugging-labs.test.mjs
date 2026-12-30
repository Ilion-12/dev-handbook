import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {
  DEBUGGING_LABS,
  DEFAULT_LAB_ID,
  evaluateLabScore,
  getLabById,
} from '../src/data/debugging-labs.ts';
import { analyzePastedError } from '../src/lib/error-analyzer.ts';

test('Debugging Lab defines 3 stable scenarios with complete 4-step diagnosis and fix explanations', () => {
  const ids = DEBUGGING_LABS.map((l) => l.id);
  assert.deepEqual(ids, [
    'blank-task-list',
    'vercel-preview-vs-production',
    'sql-left-join-dropped-rows',
  ]);
  assert.equal(getLabById(null).id, DEFAULT_LAB_ID);
  assert.equal(getLabById('unknown-lab').id, DEFAULT_LAB_ID);
  assert.equal(getLabById('vercel-preview-vs-production').id, 'vercel-preview-vs-production');
  assert.equal(getLabById('sql-left-join-dropped-rows').id, 'sql-left-join-dropped-rows');

  for (const lab of DEBUGGING_LABS) {
    assert.ok(lab.clueCount === 4, `Expected 4 clues on ${lab.id}`);
    assert.ok(lab.diagnosisHint.length > 15, `Missing diagnosisHint on ${lab.id}`);
    assert.ok(lab.fixHint.length > 15, `Missing fixHint on ${lab.id}`);

    const correctDiag = lab.diagnosisOptions.filter((o) => o.correct);
    assert.equal(correctDiag.length, 1, `Expected exactly 1 correct diagnosis on ${lab.id}`);
    assert.ok(lab.diagnosisOptions.length >= 3, `Expected >= 3 diagnosis choices on ${lab.id}`);
    for (const opt of lab.diagnosisOptions) {
      assert.ok(opt.explanation.length > 20, `Missing explanation for diagnosis ${opt.id}`);
    }

    const correctFix = lab.fixOptions.filter((o) => o.correct);
    assert.equal(correctFix.length, 1, `Expected exactly 1 correct fix on ${lab.id}`);
    assert.ok(lab.fixOptions.length >= 3, `Expected >= 3 fix choices on ${lab.id}`);
    for (const opt of lab.fixOptions) {
      assert.ok(opt.explanation.length > 20, `Missing explanation for fix ${opt.id}`);
    }
  }
});

test('evaluateLabScore awards 100 and all 4 badges for clean runs and clamps penalties cleanly', () => {
  const perfect = evaluateLabScore({
    wrongAttempts: 0,
    hintsUsed: 0,
    cluesInspected: 4,
    totalClues: 4,
  });
  assert.equal(perfect.score, 100);
  assert.deepEqual(perfect.achievements, [
    'First Root Cause',
    'Zero-Hint Detective',
    'Full Inspector',
    'First-Try Fixer',
  ]);

  const withHintsAndRetries = evaluateLabScore({
    wrongAttempts: 2,
    hintsUsed: 1,
    cluesInspected: 2,
    totalClues: 4,
  });
  assert.equal(withHintsAndRetries.score, 60);
  assert.deepEqual(withHintsAndRetries.achievements, ['First Root Cause']);

  const floorCheck = evaluateLabScore({
    wrongAttempts: 10,
    hintsUsed: 5,
    cluesInspected: 1,
    totalClues: 4,
  });
  assert.equal(floorCheck.score, 40);
});

test('Cross-links from Paste Your Error, Vercel guide, SQL lesson/guide, and Supabase schema are intact', () => {
  const vercelMatch = analyzePastedError(
    'Vercel build failed: Missing required environment variable PUBLIC_DEMO_API_URL during production build'
  );
  assert.equal(vercelMatch.kind, 'match');
  assert.equal(
    vercelMatch.matches[0].practiceLab?.url,
    '/stuck/debugging-lab?lab=vercel-preview-vs-production'
  );

  const vercelGuide = fs.readFileSync(path.resolve('content/stuck/works-locally-fails-on-vercel.md'), 'utf8');
  assert.ok(
    vercelGuide.includes('/stuck/debugging-lab?lab=vercel-preview-vs-production'),
    'Vercel troubleshooting guide must link to Vercel debugging lab'
  );

  const sqlLesson = fs.readFileSync(path.resolve('content/learn/databases-sql-and-rls.md'), 'utf8');
  assert.ok(
    sqlLesson.includes('/stuck/debugging-lab?lab=sql-left-join-dropped-rows'),
    'SQL lesson must link to SQL LEFT JOIN debugging lab'
  );

  const sqlGuide = fs.readFileSync(path.resolve('content/stuck/database-and-sql-errors.md'), 'utf8');
  assert.ok(
    sqlGuide.includes('/stuck/debugging-lab?lab=sql-left-join-dropped-rows'),
    'SQL troubleshooting guide must link to SQL LEFT JOIN debugging lab'
  );

  // Confirm Supabase schema supports multi-scenario IDs without needing a new migration
  const schema = fs.readFileSync(
    path.resolve('supabase/migrations/20261229000001_dev_handbook_schema.sql'),
    'utf8'
  );
  assert.ok(schema.includes('UNIQUE (user_id, scenario_id)'), 'Expected per-user multi-scenario unique constraint');
});
