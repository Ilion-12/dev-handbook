import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {
  PRACTICE_REVIEW_STORAGE_KEY,
  PRACTICE_LESSONS,
  PRACTICE_QUESTIONS,
  getPracticeQuestionsForLesson,
  createEmptyPracticeState,
  loadPracticeState,
  savePracticeState,
  parsePracticeState,
  recordPracticeAnswer,
  buildDailyReviewStatus,
  addDaysToDayKey,
  toLocalDayKey,
} from '../src/lib/practice-review.ts';
import { LEARNING_STORAGE_KEY } from '../src/lib/learning-store.ts';

const ROOT = process.cwd();

test('Quick Practice provides 3 stable questions each for Python Basics, JavaScript Basics, and Git & GitHub', () => {
  assert.notEqual(PRACTICE_REVIEW_STORAGE_KEY, LEARNING_STORAGE_KEY);
  assert.equal(PRACTICE_LESSONS.length, 3);
  assert.equal(PRACTICE_QUESTIONS.length, 9);

  const ids = PRACTICE_QUESTIONS.map((q) => q.id);
  assert.equal(new Set(ids).size, 9, 'All practice question IDs must be unique and stable');

  for (const lesson of PRACTICE_LESSONS) {
    const qs = getPracticeQuestionsForLesson(lesson.slug);
    assert.equal(qs.length, 3, `Expected 3 questions for ${lesson.slug}`);
    const mdPath = path.join(ROOT, 'content/start-here', `${lesson.slug}.md`);
    assert.equal(fs.existsSync(mdPath), true, `Missing lesson markdown ${mdPath}`);
    const mdText = fs.readFileSync(mdPath, 'utf8').toLowerCase();

    for (const q of qs) {
      assert.ok(q.options.length >= 3, `Question ${q.id} needs multiple choices`);
      assert.ok(
        q.options.some((o) => o.id === q.correctOptionId),
        `Question ${q.id} correctOptionId must match an option`
      );
      assert.ok(q.explanation.length > 20, `Question ${q.id} needs plain-English explanation`);
      assert.ok(q.sectionUrl.startsWith(`/start-here/${lesson.slug}#`), `Question ${q.id} must link back to lesson section`);
      // Confirm the referenced section heading words appear in the lesson content
      const anchorPart = q.sectionUrl.split('#')[1];
      const firstWord = anchorPart.split('-')[0];
      assert.ok(mdText.includes(firstWord), `Anchor #${anchorPart} should match a heading in ${lesson.slug}.md`);
    }
  }
});

test('Spaced review schedules missed items next day and spaces correct answers at 1, 3, and 7 days', () => {
  const day0 = new Date(2027, 0, 2, 10, 0, 0); // 2027-01-02
  const day0Key = toLocalDayKey(day0);

  let state = createEmptyPracticeState();

  // Missed question -> next day (+1)
  const missRes = recordPracticeAnswer(state, 'py-predict-loop-total', false, day0);
  state = missRes.state;
  assert.equal(missRes.record.streak, 0);
  assert.equal(missRes.record.intervalDays, 1);
  assert.equal(missRes.record.lastResult, 'missed');
  assert.equal(missRes.record.nextReviewDay, addDaysToDayKey(day0Key, 1));

  // Correct 1st time -> +1 day
  const c1 = recordPracticeAnswer(state, 'js-predict-loop-sum', true, day0);
  state = c1.state;
  assert.equal(c1.record.streak, 1);
  assert.equal(c1.record.intervalDays, 1);
  assert.equal(c1.record.nextReviewDay, addDaysToDayKey(day0Key, 1));

  // Correct 2nd consecutive time (on day + 1) -> +3 days
  const day1 = new Date(2027, 0, 3, 10, 0, 0);
  const c2 = recordPracticeAnswer(state, 'js-predict-loop-sum', true, day1);
  state = c2.state;
  assert.equal(c2.record.streak, 2);
  assert.equal(c2.record.intervalDays, 3);
  assert.equal(c2.record.nextReviewDay, addDaysToDayKey(toLocalDayKey(day1), 3));

  // Correct 3rd consecutive time (on day + 4) -> +7 days
  const day4 = new Date(2027, 0, 6, 10, 0, 0);
  const c3 = recordPracticeAnswer(state, 'js-predict-loop-sum', true, day4);
  state = c3.state;
  assert.equal(c3.record.streak, 3);
  assert.equal(c3.record.intervalDays, 7);
  assert.equal(c3.record.nextReviewDay, addDaysToDayKey(toLocalDayKey(day4), 7));

  // Missing after a streak resets to streak 0 and +1 day
  const day11 = new Date(2027, 0, 13, 10, 0, 0);
  const reset = recordPracticeAnswer(state, 'js-predict-loop-sum', false, day11);
  assert.equal(reset.record.streak, 0);
  assert.equal(reset.record.intervalDays, 1);
  assert.equal(reset.record.nextReviewDay, addDaysToDayKey(toLocalDayKey(day11), 1));
});

test('Daily Review prioritizes missed items, caps sessions at 5, persists reload, and handles empty/caught-up states', () => {
  const mem = new Map();
  const mockStorage = {
    getItem: (k) => (mem.has(k) ? mem.get(k) : null),
    setItem: (k, v) => mem.set(k, v),
  };

  const day0 = new Date(2027, 0, 2, 9, 0, 0);
  const day1 = new Date(2027, 0, 3, 9, 0, 0);

  // Empty state (0 practiced)
  let state = loadPracticeState(mockStorage);
  let status = buildDailyReviewStatus(state, day0);
  assert.equal(status.practicedCount, 0);
  assert.equal(status.dueQueue.length, 0);
  assert.equal(status.nextReviewDay, null);

  // Practice 7 questions on day 0: 5 correct, 2 missed
  const sampleIds = PRACTICE_QUESTIONS.slice(0, 7).map((q) => q.id);
  for (let i = 0; i < sampleIds.length; i++) {
    const isCorrect = i < 5; // last 2 are missed
    state = recordPracticeAnswer(state, sampleIds[i], isCorrect, day0).state;
  }
  savePracticeState(state, mockStorage);

  // Reload from storage on same day -> caught up, next review is tomorrow
  const reloaded = loadPracticeState(mockStorage);
  status = buildDailyReviewStatus(reloaded, day0);
  assert.equal(status.practicedCount, 7);
  assert.equal(status.dueQueue.length, 0);
  assert.equal(status.nextReviewDay, addDaysToDayKey(toLocalDayKey(day0), 1));
  assert.match(status.nextReviewLabel || '', /^Tomorrow/);

  // Next day -> 7 due, capped at 5, missed 2 come FIRST!
  const nextDayStatus = buildDailyReviewStatus(reloaded, day1);
  assert.equal(nextDayStatus.totalDueCount, 7);
  assert.equal(nextDayStatus.missedDueCount, 2);
  assert.equal(nextDayStatus.dueQueue.length, 5);
  assert.deepEqual(
    [nextDayStatus.dueQueue[0].id, nextDayStatus.dueQueue[1].id].sort(),
    [sampleIds[5], sampleIds[6]].sort()
  );

  // Corrupt storage parses safely
  assert.equal(parsePracticeState('not-json').version, 1);
});

test('Quick Practice & Daily Review UI components stay strictly browser-local and wired to Dashboard & Learn', () => {
  const qpSrc = fs.readFileSync(path.join(ROOT, 'src/components/QuickPractice.astro'), 'utf8');
  const drSrc = fs.readFileSync(path.join(ROOT, 'src/pages/learn/review.astro'), 'utf8');
  const dashSrc = fs.readFileSync(path.join(ROOT, 'src/pages/dashboard/index.astro'), 'utf8');
  const learnSrc = fs.readFileSync(path.join(ROOT, 'src/pages/learn/index.astro'), 'utf8');

  assert.doesNotMatch(qpSrc, /\bfetch\(/);
  assert.doesNotMatch(drSrc, /\bfetch\(/);
  assert.match(qpSrc, /Retry this question/);
  assert.match(qpSrc, /✓ Correct/);
  assert.match(qpSrc, /✕ Not quite/);
  assert.match(drSrc, /All caught up for today/);
  assert.match(dashSrc, /\/learn\/review/);
  assert.match(learnSrc, /\/learn\/review/);
});
