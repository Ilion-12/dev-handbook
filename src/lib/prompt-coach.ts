/**
 * Pure client-side "Prompt Coach" engine for Dev Handbook (/ai/prompt-coach).
 *
 * - Runs 100% locally in memory (zero network requests, zero storage, zero URL state).
 * - Identifies 5 distinct intents: create a new project, edit an existing project,
 *   debug an issue, learn a concept, or review code.
 * - Produces a complete, ready-to-use rewritten prompt with ZERO bracketed placeholders
 *   (`[...]`) so users can copy and send it immediately as-is.
 * - Preserves explicit constraints and facts, keeps detailed prompts concise, and
 *   generates prompt-specific "What was unclear" and "What improved" explanations.
 */

export type PromptGoal = 'auto' | 'create' | 'edit' | 'debug' | 'learn' | 'review';
export type ResolvedPromptGoal = Exclude<PromptGoal, 'auto'>;

export interface PromptFeedbackItem {
  title: string;
  detail: string;
}

export interface PromptCoachResult {
  kind: 'empty' | 'coached';
  resolvedGoal: ResolvedPromptGoal;
  goalLabel: string;
  isAlreadyClear: boolean;
  originalPrompt: string;
  improvedPrompt: string;
  whatWasUnclear: PromptFeedbackItem[];
  whatImproved: PromptFeedbackItem[];
}

export interface FictionalPromptExample {
  id: string;
  label: string;
  goal: ResolvedPromptGoal;
  prompt: string;
}

export const PROMPT_GOAL_LABELS: Record<ResolvedPromptGoal, string> = {
  create: 'Create a new project',
  edit: 'Edit an existing project',
  debug: 'Debug an issue',
  learn: 'Learn a concept',
  review: 'Review code',
};

export const FICTIONAL_PROMPT_EXAMPLES: FictionalPromptExample[] = [
  {
    id: 'art-ecommerce-example',
    label: 'New project: Online art store',
    goal: 'create',
    prompt: 'create a ecommerce website about arts',
  },
  {
    id: 'hint-example',
    label: 'Ask for a hint (Python cart total)',
    goal: 'learn',
    prompt:
      'Give me one hint for my Python cart_total.py script. It prints 0.00 instead of 42.50 when looping over demo_items. Do not rewrite my whole file — wait for my attempt first.',
  },
  {
    id: 'debug-login-example',
    label: 'Debug an issue (login crash)',
    goal: 'debug',
    prompt: 'fix my login',
  },
  {
    id: 'small-change-example',
    label: 'Detailed change with acceptance checks',
    goal: 'edit',
    prompt:
      'In my vanilla JS study planner (index.html and app.js), add a subject filter dropdown above the task list. Constraints: no external libraries, keep localStorage key study-planner:v1 unchanged, and make sure it works at 390px mobile width. Done when: selecting "Math" shows only Math tasks, selecting "All" restores every task, and existing unit tests still pass.',
  },
];

function detectGoal(text: string, chosen: PromptGoal): ResolvedPromptGoal {
  if (chosen !== 'auto') return chosen;

  const lower = text.toLowerCase();

  if (/\b(review|audit|critique|git diff|pull request|\bpr\b|code quality|check my code)\b/.test(lower)) {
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
    /\b(explain|learn|teach|understand|how does|what is|difference between|one hint|give me a hint|walk me through|concept|mental model)\b/.test(
      lower
    )
  ) {
    return 'learn';
  }

  // Distinguish creating a new project from editing an existing project
  const signalsExisting =
    /\b(in my|to my|existing|current|already have|above the|inside my|update my|refactor|add .+ to |checkout|dropdown|navbar|sidebar|route|endpoint|component|button|filter|modal)\b/.test(
      lower
    ) || /\b[\w-]+\.(?:js|ts|tsx|jsx|py|sql|astro|html|css)\b/i.test(text);

  const signalsNewProject =
    /\b(create|build|make|start|design|develop)\s+(?:a|an|me\s+a|me\s+an)\s+[^.!?\n]{2,40}\b(website|site|web\s*app|webapp|app|application|store|shop|ecommerce|e-commerce|marketplace|portfolio|blog|platform|tool|game|cli|dashboard)\b/.test(
      lower
    ) || /\b(from scratch|new project|new website|new app)\b/.test(lower);

  if (signalsNewProject && !signalsExisting) {
    return 'create';
  }
  if (signalsExisting || /\b(add|edit|change|update|modify|implement|integrate|extend)\b/.test(lower)) {
    return 'edit';
  }
  if (/\b(create|build|make)\b/.test(lower)) {
    return 'create';
  }
  return 'learn';
}

function extractConstraints(text: string): string[] {
  const found: string[] = [];
  const patterns: RegExp[] = [
    /\b(?:do not|don't|never|without|avoid|no)\s+[^.!?\n]{3,95}/gi,
    /\b(?:must|keep|only use|using only|limit to|under \d+\s+\w+|works? (?:on|at) [^.!?\n]{3,55}|wait for my attempt[^.!?\n]{0,55}|one hint[^.!?\n]{0,55})/gi,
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
  hasAudienceOrContentDetails: boolean;
  hasPaymentOrAuthChoice: boolean;
  constraints: string[];
}

function inspectSignals(text: string): PromptSignals {
  const lower = text.toLowerCase();
  const hasTechOrStack =
    /\b(python|javascript|typescript|node\.?js|react|next\.?js|astro|vue|svelte|html|css|sql|postgres|postgresql|supabase|firebase|vercel|docker|git|bash|powershell|express|fastapi|django|flask|tailwind|vanilla js|shopify|stripe)\b/i.test(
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
    /\b(currently|right now|already have|existing|in scope|out of scope|mvp|first version|v1|only need|above the|inside my|in my |pages?:|features?:)\b/.test(
      lower
    );
  const constraints = extractConstraints(text);
  const hasConstraints =
    constraints.length > 0 ||
    /\b(constraint|requirements?|no external|without|do not|don't|keep |only |wait for my attempt|one hint|mobile|responsive|accessible)\b/i.test(
      lower
    );
  const hasVerificationOrDoneCheck =
    /\b(done when|acceptance|verify|verified|test|tests pass|unit test|check that|expected output|confirm|success criteria|how (?:i|to) know it works)\b/i.test(
      lower
    );
  const hasReviewFocus =
    /\b(bugs?|edge cases?|security|readability|performance|accessibility|sql injection|xss|must fix|optional|naming)\b/i.test(
      lower
    );
  const hasAudienceOrContentDetails =
    /\b(prints|paintings|digital downloads|sculptures|originals|handmade|customers|collectors|students|buyers|gallery|catalog|cart|checkout)\b/i.test(
      lower
    );
  const hasPaymentOrAuthChoice =
    /\b(stripe|paypal|paymongo|mock checkout|demo checkout|no real payments|no login|guest checkout|auth|accounts?)\b/i.test(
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
    hasAudienceOrContentDetails,
    hasPaymentOrAuthChoice,
    constraints,
  };
}

function extractSubjectPhrase(text: string): string {
  const clean = text.trim().replace(/[.!?]+$/, '');
  const aboutMatch = clean.match(/\b(?:about|for|selling|focused on)\s+(.+)$/i);
  if (aboutMatch && aboutMatch[1]) {
    return aboutMatch[1].trim();
  }
  const stripped = clean
    .replace(/^(?:please\s+)?(?:help me\s+)?(?:create|build|make|design|develop|fix|debug|add|update|edit|explain|review)\s+(?:a|an|my|the)?\s*/i, '')
    .trim();
  return stripped || clean;
}

function isEcommerceArtRequest(text: string): boolean {
  const lower = text.toLowerCase();
  const isStore = /\b(e-?commerce|online store|store|shop|marketplace|storefront)\b/.test(lower);
  const isArt = /\b(arts?|artwork|paintings?|prints?|illustrations?|gallery|artists?)\b/.test(lower);
  return isStore && isArt;
}

function isEcommerceRequest(text: string): boolean {
  return /\b(e-?commerce|online store|store|shop|marketplace|storefront|checkout|cart)\b/i.test(text);
}

function formatConstraintsClause(constraints: string[]): string {
  if (constraints.length === 0) return '';
  return `Respect these explicit constraints: ${constraints.join('; ')}.`;
}

function buildCreateResult(
  original: string,
  signals: PromptSignals
): Omit<PromptCoachResult, 'kind' | 'resolvedGoal' | 'goalLabel' | 'originalPrompt'> {
  const unclear: PromptFeedbackItem[] = [];
  const improved: PromptFeedbackItem[] = [];

  if (isEcommerceArtRequest(original)) {
    if (!signals.hasScopeOrCurrentState) {
      unclear.push({
        title: 'First-version scope and shopping flow were unspecified',
        detail:
          '“An ecommerce website about arts” could range from a simple catalog with a demo cart to a full multi-vendor marketplace with artist dashboards and shipping calculators.',
      });
    }
    if (!signals.hasAudienceOrContentDetails) {
      unclear.push({
        title: 'Artwork type and catalog details were open-ended',
        detail:
          'Selling physical prints, one-of-a-kind paintings, or digital downloads changes what metadata (dimensions, medium, stock/edition count, shipping) each artwork page needs.',
      });
    }
    if (!signals.hasTechOrStack || !signals.hasPaymentOrAuthChoice) {
      unclear.push({
        title: 'Tech stack, payments, and accounts were left unchosen',
        detail:
          'Without guidance on whether to keep payments mock-only for v1 or which stack you prefer, an AI often over-engineers auth and payment webhooks too early.',
      });
    }

    const constraintsText = formatConstraintsClause(signals.constraints);
    const lines = [
      'Help me plan and build a clean first version (v1) of an online art store.',
      '',
      'Core shopping flow for v1:',
      '- Art catalog gallery with category/medium filters (such as paintings, prints, and digital art) and search.',
      '- Artwork detail view showing high-resolution imagery, artist name, medium, dimensions, price, and availability.',
      '- Shopping cart where visitors can add, update quantities, or remove pieces and see the order total.',
      '- A simple mock checkout summary flow (no live payment processing required yet unless I opt in).',
      '- Responsive layout that showcases artwork cleanly on both desktop and mobile screens.',
      '',
      'Technical flexibility & next steps:',
      `- ${signals.hasTechOrStack ? 'Use the tech stack I mentioned above and explain the folder structure before generating code.' : 'Keep the tech stack flexible — recommend a simple, maintainable web stack (such as Next.js, Astro, or plain HTML/CSS/JS depending on my comfort level) and start with local sample artwork data before adding a database.'}`,
      '- Keep payments and user accounts optional for v1 so I can get a working storefront running first, and explain what would change when I am ready for real payments.',
    ];
    if (constraintsText) lines.push(`- ${constraintsText}`);
    lines.push(
      '',
      'Before writing code, briefly ask me 2–3 quick questions if needed (whether I am selling physical originals/prints or digital downloads, whether I want a specific framework, and whether demo checkout is enough for v1), then outline the smallest file structure and how I will test each page.'
    );

    improved.push(
      {
        title: 'Clarified the art-store shopping flow',
        detail:
          'Turned “ecommerce website about arts” into concrete storefront screens — filterable art gallery, artwork details (medium, dimensions, artist, price), cart, and mock checkout — so the AI designs for art rather than generic electronics.',
      },
      {
        title: 'Scoped a realistic first version while keeping stack and payments flexible',
        detail:
          'Starts with sample catalog data and demo checkout instead of locking you into complex payment webhooks or an unrequested framework on step one.',
      },
      {
        title: 'Added an actionable clarification step the AI can follow directly',
        detail:
          'Asks the receiving AI to confirm physical vs. digital art and stack preference up front so you get tailored code with zero fill-in-the-blank templates.',
      }
    );

    return {
      isAlreadyClear: unclear.length === 0,
      improvedPrompt: lines.join('\n'),
      whatWasUnclear: unclear,
      whatImproved: improved,
    };
  }

  // General "create a new project" rewrite
  const subject = extractSubjectPhrase(original);
  const ecommerce = isEcommerceRequest(original);

  if (!signals.hasScopeOrCurrentState) {
    unclear.push({
      title: 'First-version (v1) features were not bounded',
      detail: `“${original}” describes the broad product idea, but does not separate essential v1 pages from nice-to-have features to build later.`,
    });
  }
  if (!signals.hasTechOrStack) {
    unclear.push({
      title: 'Preferred tech stack and data storage were not stated',
      detail:
        'Leaving the stack unmentioned can make an AI assume heavy backend infrastructure when a simpler frontend + sample data setup would get you moving faster.',
    });
  }
  if (!signals.hasVerificationOrDoneCheck) {
    unclear.push({
      title: 'No clear finish line for the first working version',
      detail:
        'Adding 2–3 concrete checks (user flows or mobile responsiveness) helps the AI deliver a cohesive working prototype instead of scattered snippets.',
    });
  }

  const isAlreadyClear = unclear.length === 0;
  if (isAlreadyClear) {
    return {
      isAlreadyClear: true,
      improvedPrompt: `${original.trim()}\n\nBefore writing code, briefly outline the smallest file structure and list 2–3 quick checks I can run to confirm the first version works end to end.`,
      whatWasUnclear: [],
      whatImproved: [
        {
          title: 'Kept your already-detailed prompt intact and concise',
          detail:
            'Your original prompt already covered the project scope, stack/constraints, and finish line — only a short architecture-and-verification instruction was added.',
        },
      ],
    };
  }

  const constraintsText = formatConstraintsClause(signals.constraints);
  const lines = [
    `Help me plan and build a clean first version (v1) of ${subject}.`,
    '',
    'Recommended v1 scope:',
    ecommerce
      ? '- Focus on the core browsing, item detail, shopping cart, and mock checkout flow first (keep live payments and accounts optional for v1).'
      : '- Focus on the 2–3 core user flows needed for a working end-to-end prototype, starting with realistic sample data instead of complex setup.',
    '- Make the interface clean, accessible by keyboard, and responsive on both desktop and mobile screens.',
    '',
    'Technical approach & flexibility:',
    signals.hasTechOrStack
      ? '- Use the tech stack mentioned in my request and explain the file structure before writing code.'
      : '- Treat the tech stack and backend as flexible — recommend one simple, beginner-friendly stack for v1 and briefly explain why it fits.',
  ];
  if (constraintsText) lines.push(`- ${constraintsText}`);
  lines.push(
    '- Include a short checklist of how I can test the core user flows locally to confirm v1 works.',
    '',
    'If any product choice would significantly change the design (such as target users, preferred stack, or whether data needs to persist in a database right away), ask me 2–3 brief clarifying questions before generating files.'
  );

  improved.push(
    {
      title: `Scoped a clear v1 around ${subject}`,
      detail:
        'Guides the AI to deliver a small, working end-to-end prototype with sample data rather than overbuilding features you have not asked for yet.',
    },
    {
      title: 'Kept unspecified technical choices flexible',
      detail:
        'Instead of guessing or locking in an unrequested framework or database, it tells the AI to propose a practical default and ask brief clarifying questions first.',
    },
    {
      title: 'Added a clear local verification check',
      detail:
        'Ensures the reply includes concrete steps you can run yourself to verify the first version works.',
    }
  );

  return {
    isAlreadyClear: false,
    improvedPrompt: lines.join('\n'),
    whatWasUnclear: unclear.slice(0, 3),
    whatImproved: improved,
  };
}

function buildEditResult(
  original: string,
  signals: PromptSignals
): Omit<PromptCoachResult, 'kind' | 'resolvedGoal' | 'goalLabel' | 'originalPrompt'> {
  const unclear: PromptFeedbackItem[] = [];
  const improved: PromptFeedbackItem[] = [];

  if (!signals.hasTechOrStack && !signals.hasFileOrCodeContext) {
    unclear.push({
      title: 'Existing codebase stack and files were not mentioned',
      detail:
        'When editing an existing project, knowing the framework, relevant files, and current data shape prevents the AI from suggesting incompatible code.',
    });
  }
  if (!signals.hasScopeOrCurrentState && !signals.hasConstraints) {
    unclear.push({
      title: 'In-scope vs. out-of-scope boundaries were unclear',
      detail:
        'Without a boundary (for example, mock flow vs. live third-party integration, or which existing behavior must stay untouched), edits can sprawl across unrelated files.',
    });
  }
  if (!signals.hasVerificationOrDoneCheck) {
    unclear.push({
      title: 'Missing acceptance checks to confirm the change works',
      detail:
        'Spelling out 2–3 observable behaviors or tests ensures the proposed edit handles both the happy path and key edge cases.',
    });
  }

  const isAlreadyClear = unclear.length === 0;
  if (isAlreadyClear) {
    return {
      isAlreadyClear: true,
      improvedPrompt: `${original.trim()}\n\nBefore editing files, briefly list the exact files you plan to touch and one edge case to watch for so I can confirm the scope.`,
      whatWasUnclear: [],
      whatImproved: [
        {
          title: 'Preserved your concise, well-scoped request without adding bloat',
          detail:
            'Your original prompt already gave the existing files, constraints, and acceptance checks — adding a quick pre-edit file check keeps changes safe and easy to review.',
        },
      ],
    };
  }

  const subject = extractSubjectPhrase(original);
  const isCheckout = /\bcheckout\b/i.test(original);
  const constraintsText = formatConstraintsClause(signals.constraints);

  const lines = [
    `Help me add ${subject} to my existing project with the smallest safe set of changes.`,
    '',
    'How to scope this change:',
    isCheckout
      ? '- Start with a clear v1 checkout flow (order summary, item validation, empty-cart guard, and confirmation state) while keeping live payment integration optional unless I ask for a specific provider.'
      : '- Keep existing working features, data keys, and routes intact — change only the files directly needed for this feature.',
  ];
  if (constraintsText) lines.push(`- ${constraintsText}`);
  lines.push(
    '- Plan for both desktop and mobile layouts and handle empty or invalid input cleanly.',
    '',
    'How to respond:',
    signals.hasTechOrStack || signals.hasFileOrCodeContext
      ? '- Based on the stack and files I mentioned above, list the smallest set of files to update, one edge case to watch for, and 2–3 concrete checks that prove the feature works before writing code.'
      : '- First ask me 2–3 quick questions about what stack/files currently exist in my repo and whether this first pass should use mock data or a real backend, then propose the smallest file plan and acceptance checks before editing code.'
  );

  improved.push(
    {
      title: `Framed "${subject}" as an incremental edit to an existing project`,
      detail:
        'Tells the AI to protect your existing code and work in small, reviewable file changes instead of rebuilding from scratch.',
    },
    {
      title: isCheckout
        ? 'Clarified the first-version checkout flow without forcing a payment provider'
        : 'Set clear scope and edge-case boundaries',
      detail: isCheckout
        ? 'Focuses v1 on order summary, empty-cart handling, and confirmation while keeping payment providers flexible.'
        : 'Prevents scope creep by asking for a minimal file plan and edge-case callout before code is written.',
    },
    {
      title: 'Added an actionable clarification & verification step',
      detail:
        'Instructs the receiving AI to ask about your existing files first (if not yet shared) and define concrete checks so you know when the change is done.',
    }
  );

  return {
    isAlreadyClear: false,
    improvedPrompt: lines.join('\n'),
    whatWasUnclear: unclear.slice(0, 3),
    whatImproved: improved,
  };
}

function buildDebugResult(
  original: string,
  signals: PromptSignals
): Omit<PromptCoachResult, 'kind' | 'resolvedGoal' | 'goalLabel' | 'originalPrompt'> {
  const unclear: PromptFeedbackItem[] = [];
  const improved: PromptFeedbackItem[] = [];

  if (!signals.hasExpectedBehavior) {
    unclear.push({
      title: 'Expected behavior was not stated',
      detail:
        'Saying what should happen when the feature works helps separate a real bug from a misunderstanding of how the API or UI is supposed to behave.',
    });
  }
  if (!signals.hasErrorDetails) {
    unclear.push({
      title: 'Exact observed error or status code was missing',
      detail:
        'Without the exact error message, HTTP status, or wrong output, an AI can only guess generic causes instead of targeting your real failure.',
    });
  }
  if (!signals.hasFileOrCodeContext) {
    unclear.push({
      title: 'Relevant file or code snippet was not included',
      detail:
        'Pointing to the failing file and the surrounding 10–25 sanitized lines lets the AI pinpoint the exact line instead of writing unrelated sample code.',
    });
  }

  const isAlreadyClear = unclear.length === 0;
  if (isAlreadyClear) {
    return {
      isAlreadyClear: true,
      improvedPrompt: `${original.trim()}\n\nExplain the likely root cause in plain English, point to the exact line to inspect first, and tell me how to verify the fix without rewriting unrelated code.`,
      whatWasUnclear: [],
      whatImproved: [
        {
          title: 'Kept your detailed bug report concise and actionable',
          detail:
            'Your original prompt already gave the error, expected behavior, and code context — the closing instruction keeps the fix targeted and verifiable.',
        },
      ],
    };
  }

  const subject = extractSubjectPhrase(original);
  const constraintsText = formatConstraintsClause(signals.constraints);

  const lines = [
    `Help me diagnose and fix this issue: ${original.trim()}.`,
    '',
    'Debugging approach:',
    '- Do not guess blindly or rewrite unrelated files.',
    signals.hasErrorDetails && signals.hasFileOrCodeContext
      ? '- Explain what the error means in plain English, point to the exact line causing it, and suggest the smallest targeted fix plus one check to verify it.'
      : `- First give me the top 2–3 diagnostic checks for ${subject} (such as checking Console/Network status codes and server logs), and ask me for the exact error message, expected behavior, and the relevant 10–25 sanitized lines of code before proposing a full fix.`,
    '- Remind me to verify the fix with a quick test case (both a valid and an invalid input) once we find the root cause.',
  ];
  if (constraintsText) lines.push(`- ${constraintsText}`);

  improved.push(
    {
      title: 'Replaced a vague fix request with a step-by-step debugging workflow',
      detail:
        'Stops the AI from guessing a generic rewrite by asking it to diagnose the root cause first and request only the missing error details.',
    },
    {
      title: 'Preserved your intent with zero fill-in-the-blank brackets',
      detail:
        'You can paste this directly as-is — the receiving AI will immediately guide your first checks and ask specifically for the error line and snippet it needs.',
    },
    {
      title: 'Built in verification after the fix',
      detail:
        'Encourages testing both normal and failure inputs so you know the bug is genuinely fixed.',
    }
  );

  return {
    isAlreadyClear: false,
    improvedPrompt: lines.join('\n'),
    whatWasUnclear: unclear.slice(0, 3),
    whatImproved: improved,
  };
}

function buildLearnResult(
  original: string,
  signals: PromptSignals
): Omit<PromptCoachResult, 'kind' | 'resolvedGoal' | 'goalLabel' | 'originalPrompt'> {
  const unclear: PromptFeedbackItem[] = [];
  const improved: PromptFeedbackItem[] = [];

  if (!signals.hasTechOrStack) {
    unclear.push({
      title: 'Language or tool context was not named',
      detail:
        'Concepts like async code, scope, or modules behave differently across Python, JavaScript, and SQL — naming your stack gives you runnable examples.',
    });
  }
  if (!signals.hasConstraints && !signals.hasExpectedBehavior && original.length < 75) {
    unclear.push({
      title: 'Learning format and depth were open-ended',
      detail:
        'Without asking for a short runnable example or a single hint first, explanations often turn into long textbook essays.',
    });
  }

  const isAlreadyClear = unclear.length === 0;
  if (isAlreadyClear) {
    return {
      isAlreadyClear: true,
      improvedPrompt: original.trim(),
      whatWasUnclear: [],
      whatImproved: [
        {
          title: 'Kept your strong learning prompt intact',
          detail:
            'Your original prompt already named the topic, context, and helpful learning constraints — it is ready to send as-is.',
        },
      ],
    };
  }

  const constraintsText = formatConstraintsClause(signals.constraints);
  const lines = [
    `${original.trim().replace(/[.!?]*$/, '')}.`,
    '',
    'How to explain it:',
    '- Explain the core idea in plain English first without heavy jargon.',
    signals.hasTechOrStack
      ? '- Show one tiny runnable example (under 15 lines) with its exact expected output.'
      : '- If my language is not specified yet, use a short, beginner-friendly JavaScript or Python example (under 15 lines) with its expected output, or ask which language I am learning.',
    '- End with one small practice question or hint I can try myself before seeing the solution.',
  ];
  if (constraintsText) lines.push(`- ${constraintsText}`);

  improved.push(
    {
      title: 'Structured the explanation around a tiny runnable example',
      detail:
        'Prevents long walls of theory by asking for plain English, under 15 lines of runnable code, and exact expected output.',
    },
    {
      title: 'Added active recall so you actually retain the concept',
      detail:
        'Ends with a small practice check or hint before revealing the answer.',
    }
  );

  return {
    isAlreadyClear: false,
    improvedPrompt: lines.join('\n'),
    whatWasUnclear: unclear.slice(0, 3),
    whatImproved: improved,
  };
}

function buildReviewResult(
  original: string,
  signals: PromptSignals
): Omit<PromptCoachResult, 'kind' | 'resolvedGoal' | 'goalLabel' | 'originalPrompt'> {
  const unclear: PromptFeedbackItem[] = [];
  const improved: PromptFeedbackItem[] = [];

  if (!signals.hasFileOrCodeContext) {
    unclear.push({
      title: 'No code snippet or sanitized git diff was attached yet',
      detail:
        'A real review needs the actual lines you changed (with secrets removed) to catch concrete bugs instead of repeating generic style advice.',
    });
  }
  if (!signals.hasReviewFocus) {
    unclear.push({
      title: 'Review priorities were unspecified',
      detail:
        'Asking specifically for bugs, edge cases, security/secrets, or readability keeps feedback focused on what matters most before you commit.',
    });
  }

  const isAlreadyClear = unclear.length === 0;
  if (isAlreadyClear) {
    return {
      isAlreadyClear: true,
      improvedPrompt: `${original.trim()}\n\nGroup findings into "Must Fix" vs "Optional" and cite the exact lines for each point.`,
      whatWasUnclear: [],
      whatImproved: [
        {
          title: 'Kept your focused review prompt concise',
          detail:
            'Your prompt already supplied the code context and review criteria; adding Must Fix vs Optional grouping makes the feedback faster to act on.',
        },
      ],
    };
  }

  const constraintsText = formatConstraintsClause(signals.constraints);
  const lines = [
    `${original.trim().replace(/[.!?]*$/, '')}.`,
    '',
    'Review guidelines:',
    '- Prioritize real bugs, unhandled edge cases, security or secret-handling issues, and unclear naming.',
    '- Group feedback into "Must Fix" vs "Optional" and do not rewrite working code unnecessarily.',
    '- Suggest 1–2 focused tests or manual checks I should run after applying any Must Fix change.',
  ];
  if (constraintsText) lines.push(`- ${constraintsText}`);
  if (!signals.hasFileOrCodeContext) {
    lines.push(
      '',
      'If I have not pasted my code or git diff yet, ask me to share the sanitized diff (15–50 lines with any secrets removed) and tell me what details would help you review it best.'
    );
  }

  improved.push(
    {
      title: 'Defined concrete review criteria and severity grouping',
      detail:
        'Focuses the reviewer on bugs, edge cases, and security while separating Must Fix items from optional style tweaks.',
    },
    {
      title: 'Made the prompt usable immediately even before pasting the diff',
      detail:
        'Uses a direct conditional instruction instead of empty brackets so the AI knows how to proceed cleanly.',
    }
  );

  return {
    isAlreadyClear: false,
    improvedPrompt: lines.join('\n'),
    whatWasUnclear: unclear.slice(0, 3),
    whatImproved: improved,
  };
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
      improvedPrompt: '',
      whatWasUnclear: [],
      whatImproved: [],
    };
  }

  const signals = inspectSignals(trimmed);
  let built: Omit<PromptCoachResult, 'kind' | 'resolvedGoal' | 'goalLabel' | 'originalPrompt'>;

  if (resolvedGoal === 'create') {
    built = buildCreateResult(trimmed, signals);
  } else if (resolvedGoal === 'edit') {
    built = buildEditResult(trimmed, signals);
  } else if (resolvedGoal === 'debug') {
    built = buildDebugResult(trimmed, signals);
  } else if (resolvedGoal === 'review') {
    built = buildReviewResult(trimmed, signals);
  } else {
    built = buildLearnResult(trimmed, signals);
  }

  return {
    kind: 'coached',
    resolvedGoal,
    goalLabel,
    originalPrompt: trimmed,
    ...built,
  };
}
