/**
 * Pure client-side "Prompt Coach" engine for Dev Handbook (/ai/prompt-coach).
 *
 * - Runs 100% locally in memory (zero network requests, zero storage, zero URL state).
 * - Preserves the user's intent and constraints verbatim.
 * - Uses explicit labeled placeholders (e.g. `[paste the exact error]`) for missing facts
 *   and never invents fake code, fake errors, or fake business rules.
 */

export type PromptGoal = 'auto' | 'learn' | 'debug' | 'build' | 'review';

export interface PromptGap {
  title: string;
  whyItMatters: string;
}

export interface PromptCoachResult {
  kind: 'empty' | 'coached';
  resolvedGoal: Exclude<PromptGoal, 'auto'>;
  goalLabel: string;
  isAlreadyClear: boolean;
  originalPrompt: string;
  whatAlreadyWorks: string[];
  whatToImprove: PromptGap[];
  suggestedDraft: string;
  followUpQuestion: string | null;
}

export interface FictionalPromptExample {
  id: string;
  label: string;
  goal: Exclude<PromptGoal, 'auto'>;
  prompt: string;
}

export const PROMPT_GOAL_LABELS: Record<Exclude<PromptGoal, 'auto'>, string> = {
  learn: 'Learn a concept',
  debug: 'Debug an issue',
  build: 'Build a feature',
  review: 'Review code',
};

export const FICTIONAL_PROMPT_EXAMPLES: FictionalPromptExample[] = [
  {
    id: 'hint-example',
    label: 'Ask for a hint (Python cart total)',
    goal: 'learn',
    prompt:
      'Give me one hint for my Python cart_total.py script. It prints 0.00 instead of 42.50 when looping over demo_items. Do not rewrite my whole file — wait for my attempt first.',
  },
  {
    id: 'explain-error-example',
    label: 'Explain an error (login TypeError)',
    goal: 'debug',
    prompt:
      "fix my login - TypeError: Cannot read properties of undefined (reading 'email') in auth.js",
  },
  {
    id: 'small-change-example',
    label: 'Small code change with acceptance checks',
    goal: 'build',
    prompt:
      'In my vanilla JS study planner (index.html and app.js), add a subject filter dropdown above the task list. Constraints: no external libraries, keep localStorage key study-planner:v1 unchanged, and make sure it works at 390px mobile width. Done when: selecting "Math" shows only Math tasks, selecting "All" restores every task, and existing unit tests still pass.',
  },
];

function detectGoal(text: string, chosen: PromptGoal): Exclude<PromptGoal, 'auto'> {
  if (chosen !== 'auto') return chosen;

  const lower = text.toLowerCase();
  if (
    /\b(review|audit|critique|git diff|pull request|\bpr\b|code quality|refactor check)\b/.test(lower)
  ) {
    return 'review';
  }
  if (
    /\b(fix|debug|bug|error|exception|traceback|crash|failing|fails|broken|not working|typeerror|syntaxerror|undefined|401|403|404|500|cors|rejected)\b/.test(
      lower
    )
  ) {
    return 'debug';
  }
  if (
    /\b(explain|learn|teach|understand|how does|what is|difference between|hint|walk me through|concept|mental model)\b/.test(
      lower
    )
  ) {
    return 'learn';
  }
  if (
    /\b(add|build|create|implement|make|feature|checkout|dropdown|endpoint|page|component|form|filter|dashboard)\b/.test(
      lower
    )
  ) {
    return 'build';
  }
  return 'learn';
}

function extractConstraints(text: string): string[] {
  const found: string[] = [];
  const patterns: RegExp[] = [
    /\b(?:do not|don't|never|without|avoid|no)\s+[^.!?\n]{3,90}/gi,
    /\b(?:must|keep|only use|using only|limit to|under \d+\s+\w+|works? (?:on|at) [^.!?\n]{3,50}|wait for my attempt[^.!?\n]{0,50}|one hint[^.!?\n]{0,50})/gi,
  ];
  const seen = new Set<string>();
  for (const regex of patterns) {
    for (const match of text.matchAll(regex)) {
      const clean = match[0].trim().replace(/[,;:\s]+$/, '');
      const key = clean.toLowerCase();
      if (clean.length >= 6 && !seen.has(key)) {
        seen.add(key);
        found.push(clean);
      }
      if (found.length >= 5) return found;
    }
  }
  return found;
}

interface PromptSignals {
  hasTechOrStack: boolean;
  hasFileOrCodeContext: boolean;
  hasErrorDetails: boolean;
  hasExpectedBehavior: boolean;
  hasScopeOrCurrentState: boolean;
  hasConstraints: boolean;
  hasVerificationOrDoneCheck: boolean;
  hasReviewFocus: boolean;
  hasLearningContext: boolean;
  constraints: string[];
}

function inspectSignals(text: string): PromptSignals {
  const lower = text.toLowerCase();
  const hasTechOrStack =
    /\b(python|javascript|typescript|node\.?js|react|next\.?js|astro|vue|html|css|sql|postgres|postgresql|supabase|vercel|docker|git|bash|powershell|express|fastapi|django|flask|tailwind|vanilla js)\b/i.test(
      text
    );
  const hasFileOrCodeContext =
    /```|\b[\w-]+\.(?:js|ts|tsx|jsx|py|sql|astro|html|css|json|md|yml|yaml|sh|ps1)\b|\b(line \d+|function |const |def |SELECT |class |git diff)\b/i.test(
      text
    );
  const hasErrorDetails =
    /\b(typeerror|referenceerror|syntaxerror|modulenotfounderror|traceback|error:|exception|eaddrinuse|non-fast-forward|cors|401|403|404|422|500|returns? (?:\[\]|null|undefined|0(?:\.0+)?)|prints? )\b/i.test(
      text
    );
  const hasExpectedBehavior =
    /\b(expected|instead of|should (?:return|print|show|render|allow|save|redirect)|want it to|supposed to)\b/i.test(
      lower
    );
  const hasScopeOrCurrentState =
    /\b(currently|right now|already have|existing|in scope|out of scope|only need|above the|inside my|in my )\b/i.test(
      lower
    );
  const constraints = extractConstraints(text);
  const hasConstraints =
    constraints.length > 0 ||
    /\b(constraint|requirements?|no external|without|do not|don't|keep |only |wait for my attempt|one hint)\b/i.test(
      lower
    );
  const hasVerificationOrDoneCheck =
    /\b(done when|acceptance|verify|verified|test|tests pass|unit test|check that|expected output|confirm|how (?:i|to) know it works)\b/i.test(
      lower
    );
  const hasReviewFocus =
    /\b(bugs?|edge cases?|security|readability|performance|accessibility|sql injection|xss|must fix|optional|naming)\b/i.test(
      lower
    );
  const hasLearningContext =
    /\b(beginner|new to|confused by|understand|mental model|hint|example|compare|why does|my attempt)\b/i.test(
      lower
    );

  return {
    hasTechOrStack,
    hasFileOrCodeContext,
    hasErrorDetails,
    hasExpectedBehavior,
    hasScopeOrCurrentState,
    hasConstraints,
    hasVerificationOrDoneCheck,
    hasReviewFocus,
    hasLearningContext,
    constraints,
  };
}

function buildWorksList(text: string, signals: PromptSignals, goal: Exclude<PromptGoal, 'auto'>): string[] {
  const works: string[] = [];

  if (text.length >= 12) {
    works.push(`You stated a clear starting goal (${PROMPT_GOAL_LABELS[goal].toLowerCase()}).`);
  } else {
    works.push('You named the area you want help with right away.');
  }

  if (signals.hasTechOrStack) {
    works.push('You named the language, framework, or tool involved so the answer stays relevant to your stack.');
  }
  if (signals.hasFileOrCodeContext) {
    works.push('You included file, code, or line context instead of describing the project abstractly.');
  }
  if (signals.hasErrorDetails) {
    works.push('You included concrete observed behavior or an exact error phrase.');
  }
  if (signals.hasExpectedBehavior) {
    works.push('You explained what you expected to happen instead.');
  }
  if (signals.hasConstraints) {
    works.push('You set explicit constraints to keep the response focused and prevent unwanted rewrites.');
  }
  if (signals.hasVerificationOrDoneCheck) {
    works.push('You included clear success checks so you can verify the result yourself.');
  }

  return works.slice(0, 4);
}

function buildDraft(params: {
  original: string;
  goal: Exclude<PromptGoal, 'auto'>;
  signals: PromptSignals;
  isAlreadyClear: boolean;
}): string {
  const { original, goal, signals, isAlreadyClear } = params;
  const cleanOriginal = original.trim();
  const constraintLines =
    signals.constraints.length > 0
      ? signals.constraints.map((c) => `- Preserve constraint: ${c}`).join('\n')
      : null;

  if (isAlreadyClear) {
    return `${cleanOriginal}\n\nVerification reminder: Briefly list what I should check or run to confirm this works, and wait for my confirmation before making unrelated edits.`;
  }

  if (goal === 'debug') {
    const lines: string[] = [
      `Goal: Help me debug this issue without rewriting unrelated code.`,
      `Original request: "${cleanOriginal}"`,
      '',
      `Stack / environment: ${signals.hasTechOrStack ? '(stated above)' : '[add language, framework, and OS/runtime]'}`,
      `Expected behavior: ${signals.hasExpectedBehavior ? '(stated above)' : '[describe what should happen when it works]'}`,
      `Observed error / result: ${signals.hasErrorDetails ? '(stated above)' : '[paste the exact error message, status code, or wrong output]'}`,
      '',
      'Relevant code (sanitized — no passwords or API keys):',
      signals.hasFileOrCodeContext ? '[keep or paste the 10–25 lines around the failing line]' : '[paste the 10–25 relevant lines and file name]',
      '',
      'How to respond:',
      '- Explain the likely root cause in plain English and cite the exact line to inspect.',
      '- Give me one concrete first check (or one hint) before showing a full fix.',
    ];
    if (constraintLines) lines.push(constraintLines);
    return lines.join('\n');
  }

  if (goal === 'build') {
    const lines: string[] = [
      `Goal: Help me plan and build this small change cleanly.`,
      `Original request: "${cleanOriginal}"`,
      '',
      `What currently exists: ${signals.hasScopeOrCurrentState || signals.hasTechOrStack ? '(stated above — add any key file names if missing)' : '[describe your current stack, files, and what already works]'}`,
      `In scope: [list the exact 1–3 things this change should do]`,
      `Out of scope: [list what should NOT be changed yet]`,
      '',
      'Constraints:',
      constraintLines || '- Keep changes minimal and avoid adding unnecessary libraries or accounts.',
      '',
      `How I will know it works: ${signals.hasVerificationOrDoneCheck ? '(stated above)' : '[list 2–3 concrete checks or test cases that prove it works]'}`,
      '',
      'First step: List the smallest set of files to edit and one edge case to watch for before writing code.',
    ];
    return lines.join('\n');
  }

  if (goal === 'review') {
    const lines: string[] = [
      `Goal: Review my code change and catch real issues before I merge it.`,
      `Original request: "${cleanOriginal}"`,
      '',
      `Review focus: ${signals.hasReviewFocus ? '(stated above)' : '[choose 1–3: bugs/edge cases, security & secrets, readability, or tests]'}`,
      'Constraints:',
      constraintLines || '- Group feedback into "Must Fix" vs "Optional" and do not rewrite working code unnecessarily.',
      '',
      'Code or git diff (sanitized — remove all secrets):',
      signals.hasFileOrCodeContext ? '[keep or paste the relevant snippet / git diff]' : '[paste your sanitized git diff or 15–40 lines of code]',
      '',
      'Include one concrete test or manual check I should run to verify any suggested fix.',
    ];
    return lines.join('\n');
  }

  // goal === 'learn'
  const lines: string[] = [
    `Goal: Help me understand this concept clearly and practice it myself.`,
    `Original request: "${cleanOriginal}"`,
    '',
    `My context / level: ${signals.hasTechOrStack ? '(language/topic stated above)' : '[add your language/topic and current experience level]'}`,
    `What feels unclear: [name the exact step, line, or behavior that confuses you]`,
    '',
    'How to respond:',
    '- Explain it in plain English with one small runnable example (under 15 lines) and its expected output.',
    '- Give me one tiny exercise or hint first — wait for my attempt before showing the full answer.',
  ];
  if (constraintLines) lines.push(constraintLines);
  return lines.join('\n');
}

export function coachPrompt(rawInput: string, chosenGoal: PromptGoal = 'auto'): PromptCoachResult {
  const trimmed = rawInput.trim();
  const resolvedGoal = detectGoal(trimmed, chosenGoal);
  const goalLabel = PROMPT_GOAL_LABELS[resolvedGoal];

  if (!trimmed) {
    return {
      kind: 'empty',
      resolvedGoal,
      goalLabel,
      isAlreadyClear: false,
      originalPrompt: '',
      whatAlreadyWorks: [],
      whatToImprove: [],
      suggestedDraft: '',
      followUpQuestion: null,
    };
  }

  const signals = inspectSignals(trimmed);
  const whatAlreadyWorks = buildWorksList(trimmed, signals, resolvedGoal);
  const gaps: PromptGap[] = [];

  if (resolvedGoal === 'debug') {
    if (!signals.hasExpectedBehavior) {
      gaps.push({
        title: 'Add the expected behavior',
        whyItMatters:
          'Without knowing what should happen, an AI assistant has to guess whether the bug is in your logic, UI, or data shape.',
      });
    }
    if (!signals.hasErrorDetails) {
      gaps.push({
        title: 'Include the exact observed error or wrong output',
        whyItMatters:
          'The exact error message, HTTP status code, or printed value narrows down the root cause immediately instead of producing generic guesses.',
      });
    }
    if (!signals.hasFileOrCodeContext) {
      gaps.push({
        title: 'Include the relevant file name and 10–25 lines of code',
        whyItMatters:
          'Showing the failing lines (with secrets removed) lets the assistant point to the exact bug instead of inventing a fictional example.',
      });
    }
    if (gaps.length < 3 && !signals.hasConstraints) {
      gaps.push({
        title: 'Ask for one hint or smallest fix first',
        whyItMatters:
          'Adding a constraint like "give me one hint first" stops the AI from rewriting your whole file before you understand the bug.',
      });
    }
  } else if (resolvedGoal === 'build') {
    if (!signals.hasScopeOrCurrentState && !signals.hasTechOrStack) {
      gaps.push({
        title: 'Describe what currently exists (stack and files)',
        whyItMatters:
          'Telling the assistant your current framework, files, or data structure prevents it from proposing an incompatible architecture.',
      });
    }
    if (!signals.hasConstraints && !signals.hasScopeOrCurrentState) {
      gaps.push({
        title: 'Define what is in scope (and any constraints)',
        whyItMatters:
          'Broad requests like "add checkout" can mean anything from a mock cart summary to Stripe webhooks — clear scope keeps the first step small and buildable.',
      });
    }
    if (!signals.hasVerificationOrDoneCheck) {
      gaps.push({
        title: 'State how you will know it works',
        whyItMatters:
          'Adding 2–3 concrete acceptance checks (such as inputs, UI states, or tests) gives both you and the AI a clear finish line.',
      });
    }
  } else if (resolvedGoal === 'review') {
    if (!signals.hasFileOrCodeContext) {
      gaps.push({
        title: 'Paste the sanitized git diff or code snippet',
        whyItMatters:
          'A code review needs the actual changed lines to spot real bugs instead of listing generic best practices.',
      });
    }
    if (!signals.hasReviewFocus) {
      gaps.push({
        title: 'Pick a clear review focus',
        whyItMatters:
          'Asking specifically for edge cases, security/secrets, or readability produces actionable findings instead of noisy style nitpicks.',
      });
    }
    if (!signals.hasConstraints) {
      gaps.push({
        title: 'Ask to separate "Must Fix" from "Optional"',
        whyItMatters:
          'Grouping findings by severity helps you fix real bugs first without getting overwhelmed by minor rewrites.',
      });
    }
  } else {
    // learn
    if (!signals.hasTechOrStack) {
      gaps.push({
        title: 'Name the language or tool you are learning',
        whyItMatters:
          'Many concepts (like async code, modules, or loops) look different in Python vs JavaScript — naming your stack gives you runnable examples.',
      });
    }
    if (!signals.hasLearningContext && trimmed.length < 60) {
      gaps.push({
        title: 'Say which specific part feels confusing',
        whyItMatters:
          'Naming what you already tried or where you got stuck skips basics you already know and focuses the explanation right where you need it.',
      });
    }
    if (!signals.hasConstraints && !signals.hasVerificationOrDoneCheck) {
      gaps.push({
        title: 'Ask for one small example or a hint before the full answer',
        whyItMatters:
          'Requesting a small runnable snippet plus a quick practice check helps you retain the concept instead of just reading a wall of text.',
      });
    }
  }

  const trimmedGaps = gaps.slice(0, 3);
  const isAlreadyClear = trimmedGaps.length === 0;

  // Build optional follow-up question ONLY when an important detail is missing
  let followUpQuestion: string | null = null;
  if (!isAlreadyClear) {
    if (resolvedGoal === 'debug') {
      if (!signals.hasErrorDetails && !signals.hasFileOrCodeContext) {
        followUpQuestion =
          'What exact error message or HTTP status appears when it fails, and which file handles that flow?';
      } else if (!signals.hasFileOrCodeContext) {
        followUpQuestion =
          'Which file and 10–25 lines trigger this behavior (with any tokens or passwords removed)?';
      } else if (!signals.hasExpectedBehavior) {
        followUpQuestion =
          'What exact output, redirect, or UI state did you expect to see instead?';
      }
    } else if (resolvedGoal === 'build') {
      if (!signals.hasScopeOrCurrentState && !signals.hasTechOrStack) {
        followUpQuestion =
          'What stack and files already exist in your project, and what is the smallest first version that counts as working?';
      } else if (!signals.hasVerificationOrDoneCheck) {
        followUpQuestion =
          'What 2–3 concrete user actions or tests will prove this feature works when you finish?';
      }
    } else if (resolvedGoal === 'review') {
      followUpQuestion = !signals.hasFileOrCodeContext
        ? 'Which file or sanitized git diff do you want reviewed, and should the review prioritize bugs or security?'
        : 'Are there any constraints (such as preserving an existing API shape or avoiding new dependencies) the reviewer should respect?';
    } else {
      followUpQuestion =
        'Which programming language are you using, and would you prefer a tiny runnable example or a single hint first?';
    }
  }

  const suggestedDraft = buildDraft({
    original: trimmed,
    goal: resolvedGoal,
    signals,
    isAlreadyClear,
  });

  return {
    kind: 'coached',
    resolvedGoal,
    goalLabel,
    isAlreadyClear,
    originalPrompt: trimmed,
    whatAlreadyWorks,
    whatToImprove: trimmedGaps,
    suggestedDraft,
    followUpQuestion,
  };
}
