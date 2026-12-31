import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {
  PROJECT_COMPANION_STORAGE_KEY,
  EXPENSE_SUMMARY_COMPANION,
  getProjectCompanion,
  createEmptyCompanionState,
  parseCompanionState,
  loadCompanionState,
  saveCompanionState,
  setProjectStepCompleted,
  toggleProjectStep,
  resetProjectSteps,
  computeCompanionProgress,
  generateProjectReadme,
} from '../src/lib/project-companion.ts';
import { LEARNING_STORAGE_KEY } from '../src/lib/learning-store.ts';

const ROOT = process.cwd();

test('Project Builder Companion config uses stable IDs distinct from whole-lesson completion storage', () => {
  assert.notEqual(PROJECT_COMPANION_STORAGE_KEY, LEARNING_STORAGE_KEY);
  const cfg = getProjectCompanion('expense-summary');
  assert.ok(cfg);
  assert.equal(cfg.projectId, 'expense-summary');
  assert.equal(cfg.milestones.length, 6);

  const ids = cfg.milestones.map((m) => m.id);
  assert.equal(new Set(ids).size, 6);
  for (const step of cfg.milestones) {
    assert.ok(step.action.length > 20, `Step ${step.id} should describe what to do`);
    assert.ok(step.verify.length > 20, `Step ${step.id} should describe what confirms it works`);
  }
});

test('Checklist progress tracks "3 of 6 steps complete", next unfinished step, unchecking, and reload persistence', () => {
  const cfg = EXPENSE_SUMMARY_COMPANION;
  const mem = new Map();
  const mockStorage = {
    getItem: (k) => (mem.has(k) ? mem.get(k) : null),
    setItem: (k, v) => mem.set(k, v),
  };

  let state = createEmptyCompanionState();
  let summary = computeCompanionProgress(state, cfg);
  assert.equal(summary.label, '0 of 6 steps complete');
  assert.equal(summary.nextStep?.id, 'setup-starter-files');
  assert.equal(summary.isAllDone, false);

  // Check 3 steps
  state = toggleProjectStep(state, cfg, cfg.milestones[0].id);
  state = toggleProjectStep(state, cfg, cfg.milestones[1].id);
  state = toggleProjectStep(state, cfg, cfg.milestones[2].id);
  saveCompanionState(state, mockStorage);

  // Simulate reload from storage
  const reloaded = loadCompanionState(mockStorage);
  summary = computeCompanionProgress(reloaded, cfg);
  assert.equal(summary.completedCount, 3);
  assert.equal(summary.label, '3 of 6 steps complete');
  assert.equal(summary.percent, 50);
  assert.equal(summary.nextStep?.id, cfg.milestones[3].id);

  // Uncheck step 2 and verify count + next unfinished step update accurately
  const afterUncheck = setProjectStepCompleted(reloaded, cfg, cfg.milestones[1].id, false);
  summary = computeCompanionProgress(afterUncheck, cfg);
  assert.equal(summary.completedCount, 2);
  assert.equal(summary.label, '2 of 6 steps complete');
  assert.equal(summary.nextStep?.id, cfg.milestones[1].id);

  // Reset checklist
  const cleared = resetProjectSteps(afterUncheck, cfg.projectId);
  assert.equal(computeCompanionProgress(cleared, cfg).label, '0 of 6 steps complete');

  // Corrupt storage falls back safely
  assert.equal(parseCompanionState('{bad-json').version, 1);
});

test('README generator produces complete placeholder-free output for minimal and full learner inputs', () => {
  const cfg = EXPENSE_SUMMARY_COMPANION;

  // Minimal input: blank name/desc fall back cleanly, optional fields omitted
  const minimal = generateProjectReadme(cfg, {
    projectName: '',
    description: '',
    includeCategoryFilter: false,
    includeUnitTests: false,
    whatChanged: '',
    whatLearned: '   ',
    nextImprovements: '',
  });

  assert.doesNotMatch(minimal, /\[[^\]]+\]/, 'Generated README must contain zero bracketed placeholders');
  assert.match(minimal, /^# Python Expense Summary CLI/m);
  assert.match(minimal, /## Setup/);
  assert.match(minimal, /## Input CSV Format/);
  assert.match(minimal, /date,category,description,amount/);
  assert.match(minimal, /## Usage/);
  assert.match(minimal, /python expense_summary\.py expenses\.csv/);
  assert.match(minimal, /## Example Output/);
  assert.match(minimal, /Grand Total:\s+\$91\.00/);
  assert.doesNotMatch(minimal, /--category/, 'Should not claim --category flag when unchecked');
  assert.doesNotMatch(minimal, /## Running Tests/, 'Should not claim tests when unchecked');
  assert.doesNotMatch(minimal, /## What I Changed & Added/);
  assert.doesNotMatch(minimal, /## Design Decisions & What I Learned/);
  assert.doesNotMatch(minimal, /## Next Improvements/);

  // Complete input with optional learner details + real flags & tests enabled
  const complete = generateProjectReadme(cfg, {
    projectName: 'Campus Budget Tracker CLI',
    description: 'CLI script I built to track my weekly campus spending from CSV exports.',
    includeCategoryFilter: true,
    includeUnitTests: true,
    whatChanged: 'Added a --monthly flag to group rows by YYYY-MM.\nFormatted totals to always align on two decimal places.',
    whatLearned: 'Using Decimal instead of float avoids binary rounding drift like $0.30000000000000004.',
    nextImprovements: 'Add JSON export for simple web charting.',
  });

  assert.doesNotMatch(complete, /\[[^\]]+\]/, 'Complete README must contain zero bracketed placeholders');
  assert.match(complete, /^# Campus Budget Tracker CLI/m);
  assert.match(complete, /--category Food/);
  assert.match(complete, /## Running Tests/);
  assert.match(complete, /python -m unittest -v/);
  assert.match(complete, /## What I Changed & Added/);
  assert.match(complete, /- Added a --monthly flag/);
  assert.match(complete, /## Design Decisions & What I Learned/);
  assert.match(complete, /Using Decimal instead of float/);
  assert.match(complete, /## Next Improvements/);
  assert.match(complete, /Add JSON export/);
});

test('README sample CSV, commands, and UI wiring match the actual examples/expense-summary project', () => {
  const realCsv = fs
    .readFileSync(path.join(ROOT, 'examples/expense-summary/expenses.csv'), 'utf8')
    .replace(/\r\n/g, '\n')
    .trim();
  const realScript = fs.readFileSync(path.join(ROOT, 'examples/expense-summary/expense_summary.py'), 'utf8');
  assert.equal(EXPENSE_SUMMARY_COMPANION.sampleCsv.trim(), realCsv);
  assert.match(realScript, /--category/);

  const componentSrc = fs.readFileSync(path.join(ROOT, 'src/components/ProjectBuilderCompanion.astro'), 'utf8');
  assert.match(componentSrc, /Copy README/);
  assert.match(componentSrc, /Download README\.md/);
  assert.match(componentSrc, /data-no-auto-copy/);
  assert.doesNotMatch(componentSrc, /\bfetch\(/, 'Companion must remain 100% browser-local with zero network requests');

  const projectsIndex = fs.readFileSync(path.join(ROOT, 'src/pages/projects/index.astro'), 'utf8');
  assert.match(projectsIndex, /\/projects\/expense-summary#builder-companion/);
});
