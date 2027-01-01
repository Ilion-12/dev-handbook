/**
 * Quick Practice & Daily Review — typed question bank and spaced-repetition engine.
 *
 * Pilot lessons:
 * - Python Basics (`start-here/programming-basics-python`)
 * - JavaScript Basics (`start-here/programming-basics-javascript`)
 * - Git & GitHub (`start-here/git-and-github`)
 *
 * Review progress is stored locally under `dev-handbook:practice-review:v1` so it
 * remains strictly separate from whole-lesson completion (`dev-handbook:learning:v2`)
 * and works for guests without accounts, API keys, or database changes.
 */

export const PRACTICE_REVIEW_STORAGE_KEY = 'dev-handbook:practice-review:v1';

export type PracticeTaskType = 'predict-output' | 'spot-bug' | 'pick-command';

export interface PracticeOption {
  id: 'a' | 'b' | 'c' | 'd';
  label: string;
}

export interface PracticeQuestion {
  id: string;
  lessonSlug: 'programming-basics-python' | 'programming-basics-javascript' | 'git-and-github';
  lessonId: string;
  lessonTitle: string;
  taskType: PracticeTaskType;
  taskLabel: string;
  prompt: string;
  code?: string;
  codeLanguage?: 'python' | 'javascript' | 'text';
  options: PracticeOption[];
  correctOptionId: 'a' | 'b' | 'c' | 'd';
  explanation: string;
  expectedLabel?: string;
  expectedValue?: string;
  sectionUrl: string;
  sectionLabel: string;
}

export interface PracticeLessonMeta {
  slug: PracticeQuestion['lessonSlug'];
  lessonId: string;
  title: string;
  shortTitle: string;
  url: string;
  practiceUrl: string;
}

export interface QuestionReviewRecord {
  questionId: string;
  attempts: number;
  correctCount: number;
  missedCount: number;
  streak: number;
  lastResult: 'correct' | 'missed';
  intervalDays: number;
  lastPracticedDay: string; // YYYY-MM-DD (local calendar day)
  nextReviewDay: string; // YYYY-MM-DD (local calendar day)
  updatedAt: string; // ISO timestamp
}

export interface PracticeReviewState {
  version: 1;
  questions: Record<string, QuestionReviewRecord>;
}

export interface DailyReviewStatus {
  todayDay: string;
  practicedCount: number;
  totalQuestions: number;
  dueQueue: PracticeQuestion[];
  totalDueCount: number;
  missedDueCount: number;
  nextReviewDay: string | null;
  nextReviewCount: number;
  daysUntilNext: number | null;
  nextReviewLabel: string | null;
}

export const PRACTICE_LESSONS: PracticeLessonMeta[] = [
  {
    slug: 'programming-basics-python',
    lessonId: 'start-here/programming-basics-python',
    title: '2A. Programming Basics (Python Track)',
    shortTitle: 'Python Basics',
    url: '/start-here/programming-basics-python',
    practiceUrl: '/start-here/programming-basics-python#quick-practice',
  },
  {
    slug: 'programming-basics-javascript',
    lessonId: 'start-here/programming-basics-javascript',
    title: '2B. Programming Basics (JavaScript Track)',
    shortTitle: 'JavaScript Basics',
    url: '/start-here/programming-basics-javascript',
    practiceUrl: '/start-here/programming-basics-javascript#quick-practice',
  },
  {
    slug: 'git-and-github',
    lessonId: 'start-here/git-and-github',
    title: '3. Git & GitHub: Commits, Pulls & Pull Requests',
    shortTitle: 'Git & GitHub',
    url: '/start-here/git-and-github',
    practiceUrl: '/start-here/git-and-github#quick-practice',
  },
];

export const PRACTICE_QUESTIONS: PracticeQuestion[] = [
  // --- Python Basics (3 questions) ---
  {
    id: 'py-predict-loop-total',
    lessonSlug: 'programming-basics-python',
    lessonId: 'start-here/programming-basics-python',
    lessonTitle: 'Python Basics',
    taskType: 'predict-output',
    taskLabel: 'Predict the output',
    prompt: 'What does this Python snippet print?',
    code: `minutes = [20, 15, 25]
total = 0
for m in minutes:
    if m >= 20:
        total += m
print(f"Focused minutes: {total}")`,
    codeLanguage: 'python',
    options: [
      { id: 'a', label: 'Focused minutes: 60' },
      { id: 'b', label: 'Focused minutes: 45' },
      { id: 'c', label: 'Focused minutes: 25' },
      { id: 'd', label: 'Focused minutes: 20' },
    ],
    correctOptionId: 'b',
    explanation:
      'The loop visits every number in minutes, but total += m only runs when m >= 20. It adds 20 and 25 (45 total) and skips 15.',
    expectedLabel: 'Expected output',
    expectedValue: 'Focused minutes: 45',
    sectionUrl: '/start-here/programming-basics-python#walk-through-the-starter-script',
    sectionLabel: 'Walk through the starter script',
  },
  {
    id: 'py-spot-bug-missing-return',
    lessonSlug: 'programming-basics-python',
    lessonId: 'start-here/programming-basics-python',
    lessonTitle: 'Python Basics',
    taskType: 'spot-bug',
    taskLabel: 'Spot the bug',
    prompt: 'Why does this script print "Goal reached!" followed by "None" on the second line?',
    code: `def check_goal(total, target):
    if total >= target:
        print("Goal reached!")

result = check_goal(8.0, 7.0)
print(result)`,
    codeLanguage: 'python',
    options: [
      { id: 'a', label: 'Python cannot compare decimal floats with >=.' },
      { id: 'b', label: 'check_goal prints the text instead of returning it, so result gets None.' },
      { id: 'c', label: 'target must be passed as a keyword argument (target=7.0).' },
      { id: 'd', label: 'Every if statement in Python requires an else branch.' },
    ],
    correctOptionId: 'b',
    explanation:
      'When a Python function finishes without a return statement, it automatically returns None. Calling print() inside check_goal prints the message, and then print(result) prints the returned None.',
    expectedLabel: 'Fix',
    expectedValue: 'return "Goal reached!"  # then print(result) prints Goal reached! once',
    sectionUrl: '/start-here/programming-basics-python#common-mistakes-in-python-and-what-they-look-like',
    sectionLabel: 'Common mistakes in Python',
  },
  {
    id: 'py-spot-bug-str-concat',
    lessonSlug: 'programming-basics-python',
    lessonId: 'start-here/programming-basics-python',
    lessonTitle: 'Python Basics',
    taskType: 'spot-bug',
    taskLabel: 'Spot the bug',
    prompt: 'This snippet raises TypeError: can only concatenate str (not "float") to str. Which change fixes it cleanly?',
    code: `total = 8.0
print("Total hours: " + total)`,
    codeLanguage: 'python',
    options: [
      { id: 'a', label: 'Change total = 8.0 to total = 8' },
      { id: 'b', label: 'Use an f-string: print(f"Total hours: {total:.1f}")' },
      { id: 'c', label: 'Wrap print in quotes' },
      { id: 'd', label: 'Write total += "Total hours: "' },
    ],
    correctOptionId: 'b',
    explanation:
      'Python does not automatically convert numbers to strings when using +. An f-string formats the float safely into the output text without raising a TypeError.',
    expectedLabel: 'Expected output after fix',
    expectedValue: 'Total hours: 8.0',
    sectionUrl: '/start-here/programming-basics-python#common-mistakes-in-python-and-what-they-look-like',
    sectionLabel: 'Common mistakes in Python',
  },

  // --- JavaScript Basics (3 questions) ---
  {
    id: 'js-predict-loop-sum',
    lessonSlug: 'programming-basics-javascript',
    lessonId: 'start-here/programming-basics-javascript',
    lessonTitle: 'JavaScript Basics',
    taskType: 'predict-output',
    taskLabel: 'Predict the output',
    prompt: 'What does running this JavaScript snippet with Node print?',
    code: `const scores = [55, 72, 60, 88];
let passed = 0;
for (const score of scores) {
  if (score >= 60) {
    passed += 1;
  }
}
console.log(\`\${passed} of \${scores.length} passed\`);`,
    codeLanguage: 'javascript',
    options: [
      { id: 'a', label: '2 of 4 passed' },
      { id: 'b', label: '3 of 4 passed' },
      { id: 'c', label: '4 of 4 passed' },
      { id: 'd', label: '3 of 3 passed' },
    ],
    correctOptionId: 'b',
    explanation:
      'Because the condition uses >= (greater than or equal to), 72, 60, and 88 all count (3 scores), while 55 does not. scores.length remains 4.',
    expectedLabel: 'Expected output',
    expectedValue: '3 of 4 passed',
    sectionUrl: '/start-here/programming-basics-javascript#try-a-small-variation',
    sectionLabel: 'Try a small variation',
  },
  {
    id: 'js-spot-bug-const-reassign',
    lessonSlug: 'programming-basics-javascript',
    lessonId: 'start-here/programming-basics-javascript',
    lessonTitle: 'JavaScript Basics',
    taskType: 'spot-bug',
    taskLabel: 'Spot the bug',
    prompt: 'This script crashes with TypeError: Assignment to constant variable. What caused it?',
    code: `const hoursList = [1.5, 2.0, 1.0];
const total = 0;
for (const h of hoursList) {
  total += h;
}
console.log(total);`,
    codeLanguage: 'javascript',
    options: [
      { id: 'a', label: 'hoursList must be declared with let instead of const.' },
      { id: 'b', label: 'total is declared with const, so total += h cannot reassign it — use let total = 0.' },
      { id: 'c', label: 'for...of loops cannot use const for h.' },
      { id: 'd', label: 'JavaScript cannot add decimals with +=.' },
    ],
    correctOptionId: 'b',
    explanation:
      'Keep const for bindings that never get reassigned (like hoursList and each loop item h), and use let for running totals or counters whose value changes on each pass.',
    expectedLabel: 'Expected output after changing to let total = 0',
    expectedValue: '4.5',
    sectionUrl: '/start-here/programming-basics-javascript#common-mistakes-in-javascript-and-what-they-look-like',
    sectionLabel: 'Common mistakes in JavaScript',
  },
  {
    id: 'js-predict-strict-equality',
    lessonSlug: 'programming-basics-javascript',
    lessonId: 'start-here/programming-basics-javascript',
    lessonTitle: 'JavaScript Basics',
    taskType: 'predict-output',
    taskLabel: 'Predict the output',
    prompt: 'A form field gives you the text string "7". What do these two comparisons print?',
    code: `const input = "7";
console.log(input == 7, input === 7);`,
    codeLanguage: 'javascript',
    options: [
      { id: 'a', label: 'true true' },
      { id: 'b', label: 'false false' },
      { id: 'c', label: 'true false' },
      { id: 'd', label: 'false true' },
    ],
    correctOptionId: 'c',
    explanation:
      'Loose equality (==) silently converts "7" into the number 7, returning true. Strict equality (===) checks both value and type, so "7" === 7 is false. Convert input explicitly with Number(input) and compare with ===.',
    expectedLabel: 'Expected output',
    expectedValue: 'true false',
    sectionUrl: '/start-here/programming-basics-javascript#walk-through-the-four-building-blocks',
    sectionLabel: 'Walk through the four building blocks',
  },

  // --- Git & GitHub (3 questions) ---
  {
    id: 'git-pick-next-create-branch',
    lessonSlug: 'git-and-github',
    lessonId: 'start-here/git-and-github',
    lessonTitle: 'Git & GitHub',
    taskType: 'pick-command',
    taskLabel: 'Pick the next Git command',
    prompt:
      'You just pulled the latest main branch and want to create and switch to a new branch called docs/add-setup-note before editing README.md. Which command should you run next?',
    code: `Current branch: main (up to date with origin/main)
Goal: create and switch to docs/add-setup-note`,
    codeLanguage: 'text',
    options: [
      { id: 'a', label: 'git push -u origin docs/add-setup-note' },
      { id: 'b', label: 'git switch -c docs/add-setup-note' },
      { id: 'c', label: 'git commit -m "docs/add-setup-note"' },
      { id: 'd', label: 'git pull origin docs/add-setup-note' },
    ],
    correctOptionId: 'b',
    explanation:
      'git switch -c <branch-name> creates a new local branch from your current commit and switches onto it right away so main stays clean.',
    expectedLabel: 'Next command',
    expectedValue: 'git switch -c docs/add-setup-note',
    sectionUrl: '/start-here/git-and-github#branch-commit-and-push-your-change',
    sectionLabel: 'Branch, commit, and push your change',
  },
  {
    id: 'git-spot-bug-unstaged-commit',
    lessonSlug: 'git-and-github',
    lessonId: 'start-here/git-and-github',
    lessonTitle: 'Git & GitHub',
    taskType: 'pick-command',
    taskLabel: 'Spot the bug & pick the fix',
    prompt:
      'You edited README.md and ran git commit -m "docs: add setup", but Git printed "nothing added to commit". Looking at git status -sb below, what command do you need before committing?',
    code: `$ git status -sb
## docs/add-setup-note
 M README.md`,
    codeLanguage: 'text',
    options: [
      { id: 'a', label: 'git add README.md' },
      { id: 'b', label: 'git init -b main' },
      { id: 'c', label: 'git switch main' },
      { id: 'd', label: 'git log --oneline -n 2' },
    ],
    correctOptionId: 'a',
    explanation:
      'A space before M (" M README.md") means the file is modified on disk but not staged yet. Running git add README.md stages it so git commit can record the snapshot.',
    expectedLabel: 'Command to stage before committing',
    expectedValue: 'git add README.md',
    sectionUrl: '/start-here/git-and-github#common-mistake-forgetting-to-stage-edits-before-committing',
    sectionLabel: 'Common mistake: forgetting to stage edits',
  },
  {
    id: 'git-pick-next-push-upstream',
    lessonSlug: 'git-and-github',
    lessonId: 'start-here/git-and-github',
    lessonTitle: 'Git & GitHub',
    taskType: 'pick-command',
    taskLabel: 'Pick the next Git command',
    prompt:
      'You committed your edit on a new local branch docs/add-goals. You now want to upload that branch to GitHub for the first time and link it to origin so you can open a pull request. Which command should you run?',
    code: `$ git log --oneline --decorate -n 2
a4f91c2 (HEAD -> docs/add-goals) docs: add learning goals to README
9e210b8 (main) chore: initialize practice repository`,
    codeLanguage: 'text',
    options: [
      { id: 'a', label: 'git add .' },
      { id: 'b', label: 'git pull origin main' },
      { id: 'c', label: 'git push -u origin docs/add-goals' },
      { id: 'd', label: 'git switch main' },
    ],
    correctOptionId: 'c',
    explanation:
      'git push -u origin docs/add-goals uploads your local branch commits to GitHub and sets upstream tracking (-u) so future pushes and pull requests know the remote branch.',
    expectedLabel: 'Next command',
    expectedValue: 'git push -u origin docs/add-goals',
    sectionUrl: '/start-here/git-and-github#branch-commit-and-push-your-change',
    sectionLabel: 'Branch, commit, and push your change',
  },
];

const QUESTIONS_BY_ID = new Map(PRACTICE_QUESTIONS.map((q) => [q.id, q]));

export function getPracticeQuestionsForLesson(lessonSlug: string): PracticeQuestion[] {
  return PRACTICE_QUESTIONS.filter((q) => q.lessonSlug === lessonSlug);
}

export function getPracticeQuestionById(id: string): PracticeQuestion | null {
  return QUESTIONS_BY_ID.get(id) ?? null;
}

export function createEmptyPracticeState(): PracticeReviewState {
  return { version: 1, questions: {} };
}

/** Formats a Date as a local calendar day key (`YYYY-MM-DD`). */
export function toLocalDayKey(date: Date = new Date()): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function parseDayKeyToUtcMs(dayKey: string): number {
  const [y, m, d] = dayKey.split('-').map(Number);
  return Date.UTC(y, (m || 1) - 1, d || 1);
}

/** Adds `days` calendar days to a `YYYY-MM-DD` key safely across DST boundaries. */
export function addDaysToDayKey(dayKey: string, days: number): string {
  const ms = parseDayKeyToUtcMs(dayKey) + days * 86_400_000;
  const dt = new Date(ms);
  const y = dt.getUTCFullYear();
  const m = String(dt.getUTCMonth() + 1).padStart(2, '0');
  const d = String(dt.getUTCDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

/** Returns integer calendar day difference (`toDay - fromDay`). */
export function diffDayKeys(fromDay: string, toDay: string): number {
  return Math.round((parseDayKeyToUtcMs(toDay) - parseDayKeyToUtcMs(fromDay)) / 86_400_000);
}

/** Spaced intervals for consecutive correct answers: 1 day -> 3 days -> 7 days -> 14 days. */
export function computeNextIntervalDays(isCorrect: boolean, previousStreak: number): {
  nextStreak: number;
  intervalDays: number;
} {
  if (!isCorrect) {
    return { nextStreak: 0, intervalDays: 1 };
  }
  const nextStreak = previousStreak + 1;
  if (nextStreak === 1) return { nextStreak, intervalDays: 1 };
  if (nextStreak === 2) return { nextStreak, intervalDays: 3 };
  if (nextStreak === 3) return { nextStreak, intervalDays: 7 };
  return { nextStreak, intervalDays: 14 };
}

export function parsePracticeState(raw: string | null): PracticeReviewState {
  if (!raw) return createEmptyPracticeState();
  try {
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object' || !parsed.questions || typeof parsed.questions !== 'object') {
      return createEmptyPracticeState();
    }
    const questions: Record<string, QuestionReviewRecord> = {};
    for (const [id, rec] of Object.entries(parsed.questions as Record<string, unknown>)) {
      if (!QUESTIONS_BY_ID.has(id) || !rec || typeof rec !== 'object') continue;
      const r = rec as Partial<QuestionReviewRecord>;
      if (typeof r.nextReviewDay !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(r.nextReviewDay)) continue;
      questions[id] = {
        questionId: id,
        attempts: typeof r.attempts === 'number' && r.attempts >= 1 ? r.attempts : 1,
        correctCount: typeof r.correctCount === 'number' && r.correctCount >= 0 ? r.correctCount : 0,
        missedCount: typeof r.missedCount === 'number' && r.missedCount >= 0 ? r.missedCount : 0,
        streak: typeof r.streak === 'number' && r.streak >= 0 ? r.streak : 0,
        lastResult: r.lastResult === 'missed' ? 'missed' : 'correct',
        intervalDays: typeof r.intervalDays === 'number' && r.intervalDays >= 1 ? r.intervalDays : 1,
        lastPracticedDay:
          typeof r.lastPracticedDay === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(r.lastPracticedDay)
            ? r.lastPracticedDay
            : r.nextReviewDay,
        nextReviewDay: r.nextReviewDay,
        updatedAt: typeof r.updatedAt === 'string' ? r.updatedAt : new Date().toISOString(),
      };
    }
    return { version: 1, questions };
  } catch {
    return createEmptyPracticeState();
  }
}

export function loadPracticeState(storage?: Pick<Storage, 'getItem'> | null): PracticeReviewState {
  try {
    const target = storage ?? (typeof window !== 'undefined' ? window.localStorage : null);
    if (!target) return createEmptyPracticeState();
    return parsePracticeState(target.getItem(PRACTICE_REVIEW_STORAGE_KEY));
  } catch {
    return createEmptyPracticeState();
  }
}

export function savePracticeState(
  state: PracticeReviewState,
  storage?: Pick<Storage, 'setItem'> | null
): void {
  try {
    const target = storage ?? (typeof window !== 'undefined' ? window.localStorage : null);
    if (!target) return;
    target.setItem(PRACTICE_REVIEW_STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore storage errors in restricted contexts
  }
}

/**
 * Records a learner's answer for a question and returns the updated state + schedule record.
 * Missed answers revisit the next day (+1 day); consecutive correct answers space out to 1, 3, 7, 14 days.
 */
export function recordPracticeAnswer(
  state: PracticeReviewState,
  questionId: string,
  isCorrect: boolean,
  now: Date = new Date()
): { state: PracticeReviewState; record: QuestionReviewRecord } {
  const todayDay = toLocalDayKey(now);
  const existing = state.questions[questionId];
  const prevStreak = existing?.streak ?? 0;
  const { nextStreak, intervalDays } = computeNextIntervalDays(isCorrect, prevStreak);

  const record: QuestionReviewRecord = {
    questionId,
    attempts: (existing?.attempts ?? 0) + 1,
    correctCount: (existing?.correctCount ?? 0) + (isCorrect ? 1 : 0),
    missedCount: (existing?.missedCount ?? 0) + (isCorrect ? 0 : 1),
    streak: nextStreak,
    lastResult: isCorrect ? 'correct' : 'missed',
    intervalDays,
    lastPracticedDay: todayDay,
    nextReviewDay: addDaysToDayKey(todayDay, intervalDays),
    updatedAt: now.toISOString(),
  };

  return {
    state: {
      version: 1,
      questions: {
        ...state.questions,
        [questionId]: record,
      },
    },
    record,
  };
}

export function formatRelativeReviewDay(todayDay: string, targetDay: string): string {
  const delta = diffDayKeys(todayDay, targetDay);
  if (delta <= 0) return `Today (${targetDay})`;
  if (delta === 1) return `Tomorrow (${targetDay})`;
  return `In ${delta} days (${targetDay})`;
}

/**
 * Builds the Daily Review queue (up to `maxItems`, default 5) from practiced questions only.
 * Priority:
 * 1) Missed questions that are due (`lastResult === 'missed'`)
 * 2) Most overdue due questions (`nextReviewDay` ascending)
 * 3) Lowest streak first
 */
export function buildDailyReviewStatus(
  state: PracticeReviewState,
  now: Date = new Date(),
  maxItems = 5
): DailyReviewStatus {
  const todayDay = toLocalDayKey(now);
  const practicedRecords = Object.values(state.questions).filter((r) => QUESTIONS_BY_ID.has(r.questionId));

  const dueRecords = practicedRecords
    .filter((r) => r.nextReviewDay <= todayDay)
    .sort((a, b) => {
      const aMissed = a.lastResult === 'missed' ? 0 : 1;
      const bMissed = b.lastResult === 'missed' ? 0 : 1;
      if (aMissed !== bMissed) return aMissed - bMissed;
      if (a.nextReviewDay !== b.nextReviewDay) return a.nextReviewDay.localeCompare(b.nextReviewDay);
      if (a.streak !== b.streak) return a.streak - b.streak;
      return a.questionId.localeCompare(b.questionId);
    });

  const dueQueue = dueRecords
    .slice(0, maxItems)
    .map((r) => QUESTIONS_BY_ID.get(r.questionId))
    .filter((q): q is PracticeQuestion => Boolean(q));

  const missedDueCount = dueRecords.filter((r) => r.lastResult === 'missed').length;

  const upcomingRecords = practicedRecords
    .filter((r) => r.nextReviewDay > todayDay)
    .sort((a, b) => a.nextReviewDay.localeCompare(b.nextReviewDay));

  const nextReviewDay = upcomingRecords.length > 0 ? upcomingRecords[0].nextReviewDay : null;
  const nextReviewCount = nextReviewDay
    ? upcomingRecords.filter((r) => r.nextReviewDay === nextReviewDay).length
    : 0;
  const daysUntilNext = nextReviewDay ? diffDayKeys(todayDay, nextReviewDay) : null;
  const nextReviewLabel = nextReviewDay ? formatRelativeReviewDay(todayDay, nextReviewDay) : null;

  return {
    todayDay,
    practicedCount: practicedRecords.length,
    totalQuestions: PRACTICE_QUESTIONS.length,
    dueQueue,
    totalDueCount: dueRecords.length,
    missedDueCount,
    nextReviewDay,
    nextReviewCount,
    daysUntilNext,
    nextReviewLabel,
  };
}
