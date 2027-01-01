/**
 * Pure client-side "Prompt Coach" engine for Dev Handbook (/ai/prompt-coach).
 *
 * - Runs 100% locally in memory (zero network requests, zero storage, zero URL state).
 * - First normalizes typos, swapped letters, duplicate words, and clearly joined words
 *   while protecting code blocks, inline code, paths, URLs, env vars, Taglish, valid
 *   compounds, and user constraints.
 * - Separates spelling/spacing edits ("Text corrections") from structural/meaning feedback.
 * - Produces genuinely distinct, tailored, placeholder-free rewrites for real user tasks
 *   (e.g. school attendance app, online art store, mobile layout fix, Python debugging,
 *   existing-project edits, learning hints, and code reviews) without inventing stacks or causes.
 * - Keeps optional ideas outside the copied prompt and keeps already-clear prompts concise.
 */

import {
  normalizePromptText,
  type SpellChecker,
  type TextCorrection,
} from './text-normalizer.ts';

export type { SpellChecker, TextCorrection } from './text-normalizer.ts';

export type PromptGoal = 'auto' | 'create' | 'edit' | 'debug' | 'learn' | 'review';
export type ResolvedPromptGoal = Exclude<PromptGoal, 'auto'>;

export interface PromptFeedbackItem {
  title: string;
  detail: string;
}

export interface PromptCoachOptions {
  spellChecker?: SpellChecker | null;
  acceptedSuggestions?: Iterable<string>;
}

export interface PromptCoachResult {
  kind: 'empty' | 'coached';
  resolvedGoal: ResolvedPromptGoal;
  goalLabel: string;
  isAlreadyClear: boolean;
  originalPrompt: string;
  correctedPrompt: string;
  appliedCorrections: TextCorrection[];
  suggestedCorrections: TextCorrection[];
  improvedPrompt: string;
  optionalIdeas: string[];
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
    id: 'school-attendance-typo-example',
    label: 'Typos & joined words: School attendance app',
    goal: 'create',
    prompt: 'crate a schol atendance app for teachers with loginpage and export csv, no paid API',
  },
  {
    id: 'mobile-layout-taglish-example',
    label: 'Taglish mobile layout fix (390px)',
    goal: 'debug',
    prompt:
      'pa help po sa navbar ko sa mobile 390px nag ooverlap yung menu button sa `Header.astro`, keep the current layout and do not add tailwind',
  },
  {
    id: 'python-debug-example',
    label: 'Python debugging (with typo & snippet)',
    goal: 'debug',
    prompt: 'fix my pyhton script `grades.py`, it prints None instead of 85.5 when calling calc_avg([80, 91])',
  },
  {
    id: 'small-change-example',
    label: 'Already-clear edit with acceptance checks',
    goal: 'edit',
    prompt:
      'In my vanilla JS study planner (index.html and app.js), add a subject filter dropdown above the task list. Constraints: no external libraries, keep localStorage key study-planner:v1 unchanged, and make sure it works at 390px mobile width. Done when: selecting "Math" shows only Math tasks, selecting "All" restores every task, and existing unit tests still pass.',
  },
];

interface ExtractedSlots {
  techStack: string[];
  files: string[];
  viewports: string[];
  constraints: string[];
  additionalTasks: string[];
  observedOutput: string | null;
  expectedOutput: string | null;
  callExpression: string | null;
  conflicts: Array<{ title: string; detail: string; clarifyLine: string }>;
  isTaglish: boolean;
  isMobileLayoutFix: boolean;
  isSchoolAttendance: boolean;
  isArtStore: boolean;
  isEcommerce: boolean;
  hasCodeOrFile: boolean;
  hasErrorDetails: boolean;
  hasExpectedBehavior: boolean;
  hasScopeOrCurrentState: boolean;
  hasVerificationOrDoneCheck: boolean;
  hasReviewFocus: boolean;
  hasAudienceOrContentDetails: boolean;
  hasPaymentOrAuthChoice: boolean;
}

const KNOWN_STACKS: Array<{ label: string; regex: RegExp }> = [
  { label: 'Python', regex: /\bpython\b/i },
  { label: 'JavaScript', regex: /\b(javascript|vanilla js|\bjs\b)\b/i },
  { label: 'TypeScript', regex: /\b(typescript|\bts\b)\b/i },
  { label: 'React', regex: /\breact\b/i },
  { label: 'Next.js', regex: /\bnext\.?js\b/i },
  { label: 'Astro', regex: /\bastro\b/i },
  { label: 'Vue', regex: /\bvue(?:\.?js)?\b/i },
  { label: 'Svelte', regex: /\bsvelte(?:kit)?\b/i },
  { label: 'Node.js', regex: /\bnode\.?js\b/i },
  { label: 'Express', regex: /\bexpress\b/i },
  { label: 'FastAPI', regex: /\bfastapi\b/i },
  { label: 'Django', regex: /\bdjango\b/i },
  { label: 'Flask', regex: /\bflask\b/i },
  { label: 'HTML/CSS', regex: /\b(html|css)\b/i },
  { label: 'Tailwind', regex: /\btailwind(?:css)?\b/i },
  { label: 'SQL/PostgreSQL', regex: /\b(postgres|postgresql|mysql|sqlite|\bsql\b)\b/i },
  { label: 'Supabase', regex: /\bsupabase\b/i },
  { label: 'Firebase', regex: /\bfirebase\b/i },
  { label: 'Vercel', regex: /\bvercel\b/i },
  { label: 'Docker', regex: /\bdocker\b/i },
];

function extractFiles(text: string): string[] {
  const found: string[] = [];
  const seen = new Set<string>();
  const regex = /`([^`\n]{2,70}\.(?:js|mjs|cjs|ts|tsx|jsx|py|sql|astro|html|css|scss|json|md|yml|yaml|sh|ps1|csv))`|\b([\w./-]+\.(?:js|mjs|cjs|ts|tsx|jsx|py|sql|astro|html|css|scss|json|md|yml|yaml|sh|ps1|csv))\b/gi;
  for (const m of text.matchAll(regex)) {
    const f = (m[1] || m[2] || '').trim();
    const key = f.toLowerCase();
    if (f && !seen.has(key)) {
      seen.add(key);
      found.push(f);
    }
  }
  return found.slice(0, 6);
}

function extractViewports(text: string): string[] {
  const found: string[] = [];
  const seen = new Set<string>();
  for (const m of text.matchAll(/\b(\d{3,4})\s*px\b/gi)) {
    const vp = `${m[1]} px`;
    if (!seen.has(vp)) {
      seen.add(vp);
      found.push(vp);
    }
  }
  return found;
}

function extractConstraints(text: string): string[] {
  const found: string[] = [];
  const seen = new Set<string>();

  // Split by sentence/comma/semicolon/and-boundary for clean negation/preservation clauses
  const clauses = text.split(
    /(?<=[.!?])\s+|[\n;]+|,\s+|\band\s+also\b|\band\s+(?=(?:do not|don't|keep|no |without|never|avoid|only |must |make sure|add |include ))/i
  );
  const constraintStart =
    /^(?:constraints?:\s*)?(?:do not|don't|never|without|avoid|no\s+(?:paid|external|backend|database|login|auth|real payments|libraries|frameworks|tailwind|bootstrap)|keep\s+(?:the\s+)?(?:current|existing|same|localStorage)|only\s+use|using\s+only|must\s+|wait\s+for\s+my\s+attempt|one\s+hint|huwag|wag\s+)/i;

  for (const rawClause of clauses) {
    const trimmed = rawClause.trim().replace(/[.!?]+$/, '');
    if (constraintStart.test(trimmed)) {
      const clean = trimmed.replace(/^constraints?:\s*/i, '').trim();
      const key = clean.toLowerCase();
      if (clean.length >= 6 && clean.length <= 120 && !seen.has(key)) {
        seen.add(key);
        found.push(clean);
      }
    }
  }

  // Fallback regex scan for mid-sentence constraints that didn't start a clause
  const fallbackPatterns: RegExp[] = [
    /\b(?:no\s+(?:paid\s+api|paid\s+services?|external\s+libraries?|backend|database|framework|tailwind))\b/gi,
    /\b(?:keep\s+the\s+current\s+layout|keep\s+existing\s+[\w\s]{2,30}|do\s+not\s+add\s+[\w.-]{2,30}|do\s+not\s+rewrite\s+[\w\s]{2,35}|don't\s+rewrite\s+[\w\s]{2,35}|wait\s+for\s+my\s+attempt[^.!?\n]{0,40})\b/gi,
  ];
  for (const rx of fallbackPatterns) {
    for (const m of text.matchAll(rx)) {
      const clean = m[0].trim();
      const key = clean.toLowerCase();
      if (!seen.has(key) && !found.some((existing) => existing.toLowerCase().includes(key))) {
        seen.add(key);
        found.push(clean);
      }
    }
  }

  return found.slice(0, 6);
}

function extractAdditionalTasks(text: string): string[] {
  const tasks: string[] = [];
  const seen = new Set<string>();
  const add = (label: string) => {
    const key = label.toLowerCase();
    if (!seen.has(key)) {
      seen.add(key);
      tasks.push(label);
    }
  };

  if (/\blogin(?:\s+page|\s+form)?\b/i.test(text) && !/\bno\s+login\b/i.test(text)) {
    add('login page/flow');
  }
  if (/\bexport\s+(?:to\s+)?csv\b|\bcsv\s+export\b/i.test(text)) {
    add('CSV export');
  }
  if (/\bimport\s+csv\b/i.test(text)) {
    add('CSV import');
  }
  if (/\b(?:add|write|include)\s+(?:a\s+)?(?:unit\s+)?tests?\b/i.test(text)) {
    add('automated tests');
  }
  if (/\bdark\s+mode\b/i.test(text)) {
    add('dark mode support');
  }
  if (/\bsearch\b|\bfilter\b/i.test(text) && /\b(?:with|and|add)\b/i.test(text)) {
    add('search/filtering');
  }
  if (/\bcheckout\b/i.test(text) && !/\bno\s+checkout\b/i.test(text)) {
    add('checkout flow');
  }

  // Capture explicit secondary requests such as "also add a close button on Escape"
  const alsoMatches = text.matchAll(/\b(?:and\s+)?also\s+((?:add|include|support|create|build|show|allow|make|handle)\s+[^.!?\n,;]{3,70})/gi);
  for (const m of alsoMatches) {
    if (m[1]) add(m[1].trim());
  }

  return tasks;
}

function detectConflictingConstraints(text: string): Array<{ title: string; detail: string; clarifyLine: string }> {
  const lower = text.toLowerCase();
  const conflicts: Array<{ title: string; detail: string; clarifyLine: string }> = [];

  const noExternalLibs = /\b(no external libraries|without external libraries|vanilla js only|plain html\/css\/js only|no frameworks?)\b/.test(lower);
  const wantsFrameworkOrLib = /\b(use|with|add)\s+(react|next\.?js|tailwind|bootstrap|vue|angular|chakra|mui)\b/.test(lower) && !/\b(do not|don't|no|without)\s+(?:add|use)\s+(react|next\.?js|tailwind|bootstrap|vue|angular)\b/.test(lower);
  if (noExternalLibs && wantsFrameworkOrLib) {
    conflicts.push({
      title: 'Conflicting library constraints detected',
      detail:
        'Your prompt asks for no external libraries/frameworks while also requesting a framework or CSS library. Clarifying which one takes priority avoids contradictory code.',
      clarifyLine:
        'Note: My prompt mentions both zero external libraries and a framework/library — ask me which constraint wins before writing code.',
    });
  }

  const noBackendOrDb = /\b(no backend|without a backend|no server|no database|static only|offline only|browser[- ]only)\b/.test(lower);
  const wantsMultiUserSync = /\b(real-?time chat|multi-?user sync|sync across devices|live payments|stripe webhooks|email verification|shared cloud database)\b/.test(lower);
  if (noBackendOrDb && wantsMultiUserSync) {
    conflicts.push({
      title: 'Offline/no-backend constraint conflicts with multi-user or cloud sync',
      detail:
        'Features like cross-device sync, live multi-user updates, or server webhooks require a backend or database, so keeping it strictly browser-only needs a clear fallback.',
      clarifyLine:
        'Note: If keeping the app browser-only conflicts with multi-user/cloud features I mentioned, ask whether to keep a local demo in v1 or add a lightweight backend.',
    });
  }

  const noPaidApi = /\b(no paid api|no paid service|free only|zero cost|no credit card)\b/.test(lower);
  const wantsPaidService = /\b(gpt-?4|openai api|claude api|twilio sms|paid stripe)\b/.test(lower);
  if (noPaidApi && wantsPaidService) {
    conflicts.push({
      title: 'Free-only constraint conflicts with a paid API requirement',
      detail:
        'Your prompt asks for no paid APIs while also referencing a metered paid API. Stating whether to use mock responses or a free-tier alternative prevents wasted setup.',
      clarifyLine:
        'Note: Keep the solution free-only — if a mentioned API requires billing, suggest a local mock or free alternative first.',
    });
  }

  return conflicts;
}

function inspectSlots(corrected: string): ExtractedSlots {
  const lower = corrected.toLowerCase();

  const techStack = KNOWN_STACKS.filter((s) => {
    // Do not count negated tech ("do not add tailwind") as the active project stack
    const negated = new RegExp(`\\b(?:do not|don't|no|without|avoid)\\s+(?:add|use|using)?\\s*${s.label.split('/')[0]}`, 'i');
    return s.regex.test(corrected) && !negated.test(corrected);
  }).map((s) => s.label);

  const files = extractFiles(corrected);
  const viewports = extractViewports(corrected);
  const constraints = extractConstraints(corrected);
  const additionalTasks = extractAdditionalTasks(corrected);
  const conflicts = detectConflictingConstraints(corrected);

  // Extract observed vs expected ("prints None instead of 85.5", "returns [] instead of ...")
  // Preserve decimal numbers like 85.5 while stopping before clauses like "when calling ..."
  let observedOutput: string | null = null;
  let expectedOutput: string | null = null;
  const insteadMatch = corrected.match(
    /\b(?:prints?|returns?|outputs?|shows?|gives?)\s+([^\n,;]{1,45}?)\s+instead\s+of\s+([^\n,;]{1,45}?)(?=\s+(?:when|if|because|while|for|but)\b|\.(?:\s|$)|[!?\n,;]|$)/i
  );
  if (insteadMatch) {
    observedOutput = insteadMatch[1].trim();
    expectedOutput = insteadMatch[2].trim();
  }

  const callMatch = corrected.match(/\b([a-zA-Z_][\w]*\([^\n)]{0,50}\))/);
  const callExpression = callMatch ? callMatch[1] : null;

  const isTaglish = /\b(po|pa-?fix|pa\s*help|patulong|naman|sa |ko |yung |nag |ooverlap|ayaw|gumagana|hindi|bakit|paano|paki)\b/i.test(lower);

  const isMobileLayoutFix =
    /\b(overlap|overlaps|overlapping|ooverlap|overflow|cut off|clipped|squished|misaligned|layout|navbar|menu button|mobile menu|hamburger|mobile|responsive|390\s*px|320\s*px)\b/i.test(
      lower
    ) && /\b(fix|pa-?fix|help|pa\s*help|overlap|overlaps|overlapping|ooverlap|overflow|broken|cut off|clipped|issue|bug|wrong|weird|messy)\b/i.test(lower);

  const isSchoolAttendance =
    /\b(attendance|present|absent|roll call)\b/i.test(lower) &&
    /\b(school|teacher|teachers|student|students|class|classes|classroom|section)\b/i.test(lower);

  const isStore = /\b(e-?commerce|online store|store|shop|marketplace|storefront)\b/i.test(lower);
  const isArtStore = isStore && /\b(arts?|artwork|paintings?|prints?|illustrations?|gallery|artists?)\b/i.test(lower);
  const isEcommerce = isStore || /\b(checkout|shopping cart)\b/i.test(lower);

  const hasCodeOrFile =
    files.length > 0 ||
    /```|`[^`]+`|\b(line \d+|function |const |def |SELECT |class |git diff)\b/i.test(corrected) ||
    Boolean(callExpression);

  const hasErrorDetails =
    Boolean(observedOutput) ||
    isMobileLayoutFix ||
    /\b(typeerror|referenceerror|syntaxerror|modulenotfounderror|keyerror|valueerror|indexerror|attributeerror|nameerror|importerror|zerodivisionerror|runtimeerror|traceback|error:|exception|eaddrinuse|non-fast-forward|cors|401|403|404|422|500|throws?|crashes?|returns? (?:\[\]|null|undefined|0(?:\.0+)?)|prints? )\b/i.test(
      corrected
    );

  const hasExpectedBehavior =
    Boolean(expectedOutput) ||
    /\b(expected|instead of|should (?:return|print|show|render|allow|save|redirect|not overlap)|want it to|supposed to)\b/i.test(
      lower
    );

  const hasScopeOrCurrentState =
    /\b(currently|right now|already have|existing|in scope|out of scope|mvp|first version|v1|only need|above the|inside my|in my |pages?:|features?:)\b/.test(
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
    /\b(prints|paintings|digital downloads|sculptures|originals|handmade|customers|collectors|students|teachers|buyers|gallery|catalog|cart|checkout)\b/i.test(
      lower
    );

  const hasPaymentOrAuthChoice =
    /\b(stripe|paypal|paymongo|mock checkout|demo checkout|no real payments|no login|guest checkout|auth|accounts?|login)\b/i.test(
      lower
    );

  return {
    techStack,
    files,
    viewports,
    constraints,
    additionalTasks,
    observedOutput,
    expectedOutput,
    callExpression,
    conflicts,
    isTaglish,
    isMobileLayoutFix,
    isSchoolAttendance,
    isArtStore,
    isEcommerce,
    hasCodeOrFile,
    hasErrorDetails,
    hasExpectedBehavior,
    hasScopeOrCurrentState,
    hasVerificationOrDoneCheck,
    hasReviewFocus,
    hasAudienceOrContentDetails,
    hasPaymentOrAuthChoice,
  };
}

function detectGoal(corrected: string, chosen: PromptGoal, slots: ExtractedSlots): ResolvedPromptGoal {
  if (chosen !== 'auto') return chosen;

  const lower = corrected.toLowerCase();

  if (/\b(review|audit|critique|git diff|pull request|\bpr\b|code quality|check my code|pacheck)\b/.test(lower)) {
    return 'review';
  }
  if (
    slots.isMobileLayoutFix ||
    /\b(fix|debug|bug|error|exception|traceback|crash|failing|fails|broken|not working|typeerror|syntaxerror|undefined|401|403|404|500|cors|rejected|prints none|returns none|ayaw gumana|hindi gumagana|nag ooverlap|nagcrash|nagerror)\b/.test(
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

  const signalsNewProject =
    /\b(create|build|make|start|design|develop|gumawa|gagawa)\s+(?:a|an|me\s+a|me\s+an|ng)?\s*[^.!?\n]{1,50}\b(website|site|web\s*app|webapp|app|application|store|shop|ecommerce|e-commerce|marketplace|portfolio|blog|platform|tool|tracker|system|game|cli|dashboard)\b/.test(
      lower
    ) || /\b(from scratch|new project|new website|new app)\b/.test(lower);

  const signalsExisting =
    slots.files.length > 0 ||
    /\b(in my|to my|existing|current|already have|above the|inside my|update my|refactor|add .+ to |checkout|dropdown|navbar|sidebar|route|endpoint|component|button|filter|modal)\b/.test(
      lower
    );

  if (signalsNewProject && (!signalsExisting || slots.isSchoolAttendance || slots.isArtStore)) {
    return 'create';
  }
  if (signalsExisting || /\b(add|edit|change|update|modify|implement|integrate|extend)\b/.test(lower)) {
    return 'edit';
  }
  if (/\b(create|build|make|gumawa)\b/.test(lower)) {
    return 'create';
  }
  return 'learn';
}

function extractSubjectPhrase(text: string): string {
  const clean = text.trim().replace(/[.!?]+$/, '');
  const aboutMatch = clean.match(/\b(?:about|for|selling|focused on)\s+(.+)$/i);
  if (aboutMatch && aboutMatch[1] && !/\b(?:teachers|students|mobile)\b/i.test(aboutMatch[1])) {
    return aboutMatch[1].trim();
  }
  const stripped = clean
    .replace(
      /^(?:please\s+)?(?:help me\s+)?(?:pa\s*help(?:\s+po)?\s+)?(?:create|build|make|design|develop|fix|debug|add|update|edit|explain|review)\s+(?:a|an|my|the)?\s*/i,
      ''
    )
    .trim();
  return stripped || clean;
}

function formatConstraintBullets(constraints: string[]): string[] {
  return constraints.map((c) => `- Constraint: ${c}.`);
}

function buildCreateResult(
  corrected: string,
  slots: ExtractedSlots
): Omit<
  PromptCoachResult,
  'kind' | 'resolvedGoal' | 'goalLabel' | 'originalPrompt' | 'correctedPrompt' | 'appliedCorrections' | 'suggestedCorrections'
> {
  const unclear: PromptFeedbackItem[] = [];
  const improved: PromptFeedbackItem[] = [];
  const optionalIdeas: string[] = [];

  for (const conflict of slots.conflicts) {
    unclear.push({ title: conflict.title, detail: conflict.detail });
  }

  // 1. Dedicated School Attendance App handling (does NOT invent stack or paid services)
  if (slots.isSchoolAttendance) {
    if (slots.techStack.length === 0) {
      unclear.push({
        title: 'Tech stack and data storage were not chosen yet',
        detail:
          'Saying whether you want a browser-only localStorage prototype or a free-tier database (with zero paid APIs) prevents the AI from assuming an unwanted framework or paid backend.',
      });
    }
    if (!slots.hasScopeOrCurrentState) {
      unclear.push({
        title: 'Attendance workflow details were left broad',
        detail:
          'Defining the exact v1 classroom flow (class roster, daily Present/Absent/Late statuses, and CSV columns) keeps the first version small and immediately usable by teachers.',
      });
    }
    if (!slots.hasVerificationOrDoneCheck) {
      unclear.push({
        title: 'No finish-line checks for attendance marking and CSV export',
        detail:
          'Adding concrete checks (marking a class, reloading saved records, and opening the exported CSV) makes it easy to confirm v1 works.',
      });
    }

    const wantsLogin = slots.additionalTasks.includes('login page/flow');
    const wantsCsv = slots.additionalTasks.includes('CSV export');

    const lines: string[] = [
      'Help me plan and build a clean first version (v1) of a school attendance app for teachers.',
      '',
      'Core v1 features to include:',
      '- Class and student roster view where a teacher selects a class and date.',
      '- Fast daily attendance marking (Present, Absent, Late) with a daily summary count.',
    ];
    if (wantsLogin) {
      lines.push(
        '- Teacher login page: keep authentication simple and self-contained for v1 (for example, local demo credentials or free open-source auth if I choose a backend).'
      );
    }
    if (wantsCsv) {
      lines.push(
        '- Export to CSV button that downloads the selected class/date attendance table (`date,student_name,status`) directly in the browser with no paid service.'
      );
    }
    lines.push('', 'Technical approach & constraints:');
    if (slots.techStack.length > 0) {
      lines.push(`- Use the stack I mentioned (${slots.techStack.join(', ')}) and outline the minimal file structure first.`);
    } else {
      lines.push(
        '- Do not assume a heavy stack — recommend one simple, free web stack (such as plain HTML/CSS/JS with localStorage, or a lightweight framework if I prefer) before writing files.'
      );
    }
    lines.push(...formatConstraintBullets(slots.constraints));
    for (const c of slots.conflicts) lines.push(`- ${c.clarifyLine}`);
    lines.push(
      '',
      'Verification checks for v1:',
      '- Marking students Present/Absent/Late updates the class totals immediately and persists across page refresh.',
      wantsCsv
        ? '- Clicking Export CSV produces a valid CSV file with clean headers and matching student rows.'
        : '- Viewing another date shows accurate records without overwriting earlier days.',
      '- Works cleanly on both desktop and mobile screens.',
      '',
      'Before generating code, ask me at most 2–3 brief questions if needed (whether this v1 should stay single-device localStorage or share data across devices, and which framework I am most comfortable with), then show the smallest file plan first.'
    );

    improved.push(
      {
        title: 'Turned your school attendance idea into concrete teacher workflows',
        detail: `Kept every requested part (${['daily attendance marking', wantsLogin ? 'login page' : '', wantsCsv ? 'CSV export' : ''].filter(Boolean).join(', ')}) and defined the exact v1 screens without inventing extra modules.`,
      },
      {
        title: 'Preserved your constraints without forcing a stack or paid service',
        detail:
          slots.constraints.length > 0
            ? `Explicitly carried over "${slots.constraints.join('; ')}" and instructed the AI to keep stack/auth free and flexible.`
            : 'Kept the framework and storage choice flexible so you can start with a lightweight v1.',
      },
      {
        title: 'Added concrete verification checks for attendance and CSV output',
        detail:
          'Gives you clear pass/fail checks (marking persistence, CSV header/row accuracy, and mobile layout) to confirm the app works.',
      }
    );

    optionalIdeas.push(
      'Optional v2 idea (kept outside the copied prompt): monthly attendance percentage reports per student.',
      'Optional v2 idea (kept outside the copied prompt): importing a class roster from a CSV file.'
    );

    return {
      isAlreadyClear: unclear.length === 0,
      improvedPrompt: lines.join('\n'),
      optionalIdeas,
      whatWasUnclear: unclear.slice(0, 3),
      whatImproved: improved,
    };
  }

  // 2. Dedicated Online Art Store handling
  if (slots.isArtStore) {
    if (!slots.hasScopeOrCurrentState) {
      unclear.push({
        title: 'First-version scope and shopping flow were unspecified',
        detail:
          '“An ecommerce website about arts” could range from a simple catalog with a demo cart to a full multi-vendor marketplace with artist dashboards and shipping calculators.',
      });
    }
    if (!slots.hasAudienceOrContentDetails) {
      unclear.push({
        title: 'Artwork type and catalog details were open-ended',
        detail:
          'Selling physical prints, one-of-a-kind paintings, or digital downloads changes what metadata (dimensions, medium, stock/edition count, shipping) each artwork page needs.',
      });
    }
    if (slots.techStack.length === 0 || !slots.hasPaymentOrAuthChoice) {
      unclear.push({
        title: 'Tech stack, payments, and accounts were left unchosen',
        detail:
          'Without stating that stack and live payments are flexible, an AI often over-engineers auth and payment webhooks before you have a working storefront.',
      });
    }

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
      slots.techStack.length > 0
        ? `- Use the stack I mentioned (${slots.techStack.join(', ')}) and explain the folder structure before generating code.`
        : '- Keep the tech stack flexible — recommend a simple, maintainable web stack (such as Next.js, Astro, or plain HTML/CSS/JS depending on my comfort level) and start with local sample artwork data before adding a database.',
      '- Keep payments and user accounts optional for v1 so I can get a working storefront running first, and explain what would change when I am ready for real payments.',
    ];
    lines.push(...formatConstraintBullets(slots.constraints));
    for (const c of slots.conflicts) lines.push(`- ${c.clarifyLine}`);
    lines.push(
      '',
      'Before writing code, briefly ask me 2–3 quick questions if needed (whether I am selling physical originals/prints or digital downloads, whether I want a specific framework, and whether demo checkout is enough for v1), then outline the smallest file structure and how I will test each page.'
    );

    improved.push(
      {
        title: 'Clarified the art-store shopping flow',
        detail:
          'Turned “ecommerce website about arts” into concrete storefront screens — filterable art gallery, artwork details (medium, dimensions, artist, price), cart, and mock checkout.',
      },
      {
        title: 'Scoped a realistic first version while keeping stack and payments flexible',
        detail:
          'Starts with sample artwork data and demo checkout instead of locking you into complex payment webhooks or an unrequested framework on step one.',
      },
      {
        title: 'Added an actionable clarification step the AI can follow directly',
        detail:
          'Asks the receiving AI to confirm physical vs. digital art and framework preference up front with zero fill-in-the-blank brackets.',
      }
    );

    optionalIdeas.push(
      'Optional v2 idea: artist bio pages and saved favorites/wishlist.',
      'Optional v2 idea: real payment checkout integration once the catalog and cart work end-to-end.'
    );

    return {
      isAlreadyClear: unclear.length === 0,
      improvedPrompt: lines.join('\n'),
      optionalIdeas,
      whatWasUnclear: unclear.slice(0, 3),
      whatImproved: improved,
    };
  }

  // 3. General "create a new project" rewrite
  const subject = extractSubjectPhrase(corrected);

  if (!slots.hasScopeOrCurrentState) {
    unclear.push({
      title: 'First-version (v1) features were not bounded',
      detail: `“${corrected}” describes the broad goal, but does not separate essential v1 flows from later extras.`,
    });
  }
  if (slots.techStack.length === 0) {
    unclear.push({
      title: 'Preferred tech stack and data storage were not stated',
      detail:
        'Leaving the stack unmentioned can make an AI assume heavy infrastructure when a simpler frontend + sample data setup fits better.',
    });
  }
  if (!slots.hasVerificationOrDoneCheck) {
    unclear.push({
      title: 'No clear finish line for the first working version',
      detail:
        'Listing 2–3 concrete user checks helps the AI deliver a cohesive working prototype instead of disconnected snippets.',
    });
  }

  if (unclear.length === 0) {
    return {
      isAlreadyClear: true,
      improvedPrompt: `${corrected}\n\nBefore writing code, briefly outline the smallest file structure and 2–3 quick checks to confirm the first version works end to end.`,
      optionalIdeas: [],
      whatWasUnclear: [],
      whatImproved: [
        {
          title: 'Kept your already-clear prompt concise and intact',
          detail:
            'Your original prompt already defined the project scope, constraints, and verification checks — only a brief pre-code plan check was added.',
        },
      ],
    };
  }

  const lines = [
    `Help me plan and build a clean first version (v1) of ${subject}.`,
    '',
    'Recommended v1 scope:',
    slots.isEcommerce
      ? '- Focus on browsing, item details, shopping cart, and a mock checkout flow first (keep live payments and accounts optional for v1).'
      : '- Focus on the 2–3 core user flows needed for a working end-to-end prototype, starting with realistic sample data.',
    ...(slots.additionalTasks.length > 0
      ? [`- Make sure to include these explicitly requested parts: ${slots.additionalTasks.join(', ')}.`]
      : []),
    '- Make the interface accessible by keyboard and responsive on desktop and mobile.',
    '',
    'Technical approach & constraints:',
    slots.techStack.length > 0
      ? `- Use the tech stack mentioned above (${slots.techStack.join(', ')}) and explain the file structure before writing code.`
      : '- Treat the tech stack and backend as flexible — recommend one simple stack for v1 without inventing extra paid services, and briefly explain why it fits.',
    ...formatConstraintBullets(slots.constraints),
    ...slots.conflicts.map((c) => `- ${c.clarifyLine}`),
    '- Include 2–3 concrete local checks I can run to verify v1 works.',
    '',
    'Before generating files, ask me 2–3 brief clarifying questions only if a choice would significantly change the structure (such as preferred stack or whether data needs a database right away).',
  ];

  improved.push(
    {
      title: `Scoped a clear v1 around ${subject}`,
      detail: 'Guides the AI to deliver a small, working end-to-end prototype instead of overbuilding unrequested features.',
    },
    {
      title: 'Kept unspecified technical choices flexible',
      detail: 'Tells the AI to propose a practical default and ask brief clarifying questions rather than inventing a stack.',
    },
    {
      title: 'Added concrete verification checks',
      detail: 'Ensures the answer includes specific user flows you can test locally to confirm v1 works.',
    }
  );

  return {
    isAlreadyClear: false,
    improvedPrompt: lines.join('\n'),
    optionalIdeas,
    whatWasUnclear: unclear.slice(0, 3),
    whatImproved: improved,
  };
}

function buildDebugResult(
  corrected: string,
  slots: ExtractedSlots
): Omit<
  PromptCoachResult,
  'kind' | 'resolvedGoal' | 'goalLabel' | 'originalPrompt' | 'correctedPrompt' | 'appliedCorrections' | 'suggestedCorrections'
> {
  const unclear: PromptFeedbackItem[] = [];
  const improved: PromptFeedbackItem[] = [];
  const optionalIdeas: string[] = [];

  for (const conflict of slots.conflicts) {
    unclear.push({ title: conflict.title, detail: conflict.detail });
  }

  // 1. Dedicated Mobile / Responsive Layout Fix (including Taglish like "pa help po sa navbar ko sa mobile 390px...")
  if (slots.isMobileLayoutFix) {
    const vp = slots.viewports[0] || '390 px';
    const fileLabel = slots.files.length > 0 ? slots.files.map((f) => `\`${f}\``).join(', ') : null;

    if (!fileLabel) {
      unclear.push({
        title: 'Relevant header/CSS file was not named yet',
        detail:
          'Naming the component or stylesheet responsible for the navbar lets the AI inspect the exact layout rules instead of guessing generic CSS.',
      });
    }
    if (!slots.hasVerificationOrDoneCheck) {
      unclear.push({
        title: `No pass/fail check specified for ${vp} and desktop`,
        detail: `Stating what "fixed" looks like at ${vp} (no menu overlap, 0 horizontal scroll, readable tap targets) prevents a fix that breaks desktop alignment.`,
      });
    }

    const extraTasks = slots.additionalTasks.filter((t) => !/login|checkout/i.test(t));
    const lines = [
      `Help me fix a mobile layout overlap issue${fileLabel ? ` in ${fileLabel}` : ''}${extraTasks.length > 0 ? ` and ${extraTasks.join(' and ')}` : ''}.`,
      '',
      'Problem reported & requested changes:',
      `- On mobile (${vp}), the navbar / mobile menu overlaps surrounding content.`,
      ...extraTasks.map((task) => `- Additional requested change: ${task}.`),
      slots.techStack.length > 0 ? `- Current stack: ${slots.techStack.join(', ')}.` : '- Keep the existing tech stack as-is — do not introduce new CSS frameworks.',
      '',
      'Constraints to preserve:',
      ...(slots.constraints.length > 0
        ? formatConstraintBullets(slots.constraints)
        : ['- Keep the current overall layout and desktop styling intact; make only the smallest targeted CSS/markup fix needed.']),
      ...slots.conflicts.map((c) => `- ${c.clarifyLine}`),
      '',
      'How to diagnose and respond:',
      fileLabel
        ? `- Do not guess unseen styles — if I have not pasted ${fileLabel} and its navbar CSS yet, ask me for those lines first, then pinpoint the exact width/flex/position rule causing the overlap.`
        : '- Ask me to share the navbar HTML/component and its CSS rules first, then explain which layout rule causes the overlap before proposing the smallest targeted fix.',
      '',
      'How I will verify the fix:',
      `- At ${vp} mobile width: the menu sits cleanly without overlapping the brand or page content, and horizontal overflow is 0 px.`,
      ...extraTasks.map((task) => `- Confirm the requested extra change works cleanly: ${task}.`),
      '- On desktop width: the existing header alignment and spacing remain unchanged.',
    ];

    improved.push(
      {
        title: `Added a test at ${vp} because you reported that the menu overlaps on mobile`,
        detail: `Requires verifying both ${vp} (no overlap, 0 px horizontal overflow) and desktop alignment so the fix does not regress wider screens.`,
      },
      {
        title: fileLabel
          ? `Pinned the fix to ${fileLabel} and preserved your exact constraints`
          : 'Kept the fix scoped to your existing layout and constraints',
        detail:
          slots.constraints.length > 0
            ? `Explicitly preserved "${slots.constraints.join('; ')}"${extraTasks.length > 0 ? ` and retained "${extraTasks.join('; ')}"` : ''} so nothing you asked for is dropped.`
            : 'Prevents the AI from replacing your layout or pulling in an external CSS framework.',
      },
      {
        title: 'Prevented blind CSS guessing',
        detail:
          'Instructs the AI to inspect your actual component/CSS rules first rather than inventing a root cause before seeing the code.',
      }
    );

    if (slots.isTaglish) {
      improved.push({
        title: 'Translated your Taglish bug report into clear technical criteria without losing intent',
        detail: 'Kept your exact technical details (file name, viewport width, and constraints) intact.',
      });
    }

    return {
      isAlreadyClear: unclear.length === 0,
      improvedPrompt: lines.join('\n'),
      optionalIdeas,
      whatWasUnclear: unclear.slice(0, 3),
      whatImproved: improved.slice(0, 3),
    };
  }

  // 2. Targeted Code Debugging (e.g., Python `grades.py` printing `None` instead of `85.5`)
  if (slots.hasCodeOrFile && (slots.observedOutput || slots.expectedOutput || slots.hasErrorDetails)) {
    const fileLabel = slots.files.length > 0 ? slots.files.map((f) => `\`${f}\``).join(', ') : null;
    const langLabel = slots.techStack.length > 0 ? slots.techStack.join(', ') : null;

    if (!/```/.test(corrected)) {
      unclear.push({
        title: 'The failing function code has not been pasted yet',
        detail: `You gave clear symptoms${fileLabel ? ` in ${fileLabel}` : ''}, so the receiving AI should ask for the relevant 10–25 lines before claiming the exact cause instead of guessing.`,
      });
    }
    if (!slots.hasVerificationOrDoneCheck) {
      unclear.push({
        title: 'Edge-case check after the fix was not mentioned',
        detail:
          'Testing both your failing case and one edge case (such as an empty list or invalid input) confirms the fix does not introduce a second bug.',
      });
    }

    const lines = [
      `Help me debug my ${langLabel ? `${langLabel} ` : ''}code${fileLabel ? ` in ${fileLabel}` : ''}.`,
      '',
      'Observed vs. expected behavior:',
      slots.observedOutput && slots.expectedOutput
        ? `- Actual result: it outputs \`${slots.observedOutput}\` instead of \`${slots.expectedOutput}\`${slots.callExpression ? ` when calling \`${slots.callExpression}\`` : ''}.`
        : `- Issue: ${corrected}`,
      ...(slots.constraints.length > 0 ? ['', 'Constraints:', ...formatConstraintBullets(slots.constraints)] : []),
      ...slots.conflicts.map((c) => `- ${c.clarifyLine}`),
      '',
      'How to respond:',
      '- Do not guess unseen code or rewrite unrelated parts of the file.',
      /```/.test(corrected)
        ? '- Point to the exact line causing the wrong output, explain why it happens in plain English, and show the smallest targeted fix.'
        : `- If I have not pasted ${fileLabel || 'the failing function'} yet, ask me to paste the relevant 10–25 lines first (or give me the top 1–2 lines to inspect, such as checking whether the function returns a value vs. prints it).`,
      '',
      'How I will verify the fix:',
      slots.callExpression && slots.expectedOutput
        ? `- Running \`${slots.callExpression}\` returns \`${slots.expectedOutput}\` (not \`${slots.observedOutput || 'the wrong value'}\`).`
        : '- Re-running the failing input produces the expected output cleanly.',
      '- Include one extra edge-case test I can run right after applying the fix.',
    ];

    improved.push(
      {
        title: 'Preserved your exact file, input, and observed vs. expected output',
        detail:
          slots.callExpression && slots.expectedOutput
            ? `Kept ${fileLabel || 'your script'}, \`${slots.callExpression}\`, actual \`${slots.observedOutput}\`, and expected \`${slots.expectedOutput}\` verbatim.`
            : 'Structured the symptom and expected result cleanly so the AI can focus straight on the bug.',
      },
      {
        title: 'Stopped the AI from guessing unseen lines or rewriting the whole file',
        detail:
          'Asks for the exact failing lines first (when not pasted yet) and requests the smallest targeted fix with a plain-English explanation.',
      },
      {
        title: 'Added a concrete verification & edge-case check',
        detail: 'Turns your expected value into a pass/fail check you can run immediately after fixing the bug.',
      }
    );

    return {
      isAlreadyClear: unclear.length === 0,
      improvedPrompt: lines.join('\n'),
      optionalIdeas,
      whatWasUnclear: unclear.slice(0, 3),
      whatImproved: improved,
    };
  }

  // 3. General Debug Request
  if (!slots.hasExpectedBehavior) {
    unclear.push({
      title: 'Expected behavior was not stated',
      detail: 'Saying what should happen when it works separates a real bug from an API or UI misunderstanding.',
    });
  }
  if (!slots.hasErrorDetails) {
    unclear.push({
      title: 'Exact observed error or wrong output was missing',
      detail: 'Without the exact error line, status code, or wrong output, an AI can only guess generic causes.',
    });
  }
  if (!slots.hasCodeOrFile) {
    unclear.push({
      title: 'Relevant file or code snippet was not included',
      detail: 'Naming the file and sharing 10–25 sanitized lines lets the AI pinpoint the exact cause.',
    });
  }

  if (unclear.length === 0) {
    return {
      isAlreadyClear: true,
      improvedPrompt: `${corrected}\n\nExplain the likely root cause in plain English, point to the exact line to inspect first, and show how to verify the fix without rewriting unrelated code.`,
      optionalIdeas: [],
      whatWasUnclear: [],
      whatImproved: [
        {
          title: 'Kept your detailed bug report concise and actionable',
          detail: 'Your prompt already gave the error, expected behavior, and code context — only a targeted root-cause and verification instruction was added.',
        },
      ],
    };
  }

  const subject = extractSubjectPhrase(corrected);
  const lines = [
    `Help me diagnose and fix this issue: ${corrected}.`,
    '',
    'Debugging approach:',
    '- Do not guess a root cause blindly or rewrite unrelated files.',
    `- First give me the top 2–3 diagnostic checks for ${subject} (such as Console errors, Network status codes, or server logs), and ask me for the exact error message, expected behavior, and the relevant 10–25 sanitized lines of code before proposing a fix.`,
    '- Once we identify the cause, give the smallest targeted fix and one check for both a valid and an invalid input.',
    ...formatConstraintBullets(slots.constraints),
    ...slots.conflicts.map((c) => `- ${c.clarifyLine}`),
  ];

  improved.push(
    {
      title: 'Replaced a vague fix request with a step-by-step diagnostic flow',
      detail: 'Prevents generic rewrites by asking the AI to guide your first checks and request only the missing error details.',
    },
    {
      title: 'Built in verification for both normal and failure inputs',
      detail: 'Ensures you can confirm the bug is genuinely resolved after applying the fix.',
    }
  );

  return {
    isAlreadyClear: false,
    improvedPrompt: lines.join('\n'),
    optionalIdeas,
    whatWasUnclear: unclear.slice(0, 3),
    whatImproved: improved,
  };
}

function buildEditResult(
  corrected: string,
  slots: ExtractedSlots
): Omit<
  PromptCoachResult,
  'kind' | 'resolvedGoal' | 'goalLabel' | 'originalPrompt' | 'correctedPrompt' | 'appliedCorrections' | 'suggestedCorrections'
> {
  // If the user chose "Edit an existing project" for a mobile layout overlap fix (e.g., fixing navbar overlap + adding Escape close),
  // use the tailored mobile-layout builder so viewport checks and extra tasks are preserved cleanly.
  if (slots.isMobileLayoutFix) {
    return buildDebugResult(corrected, slots);
  }

  const unclear: PromptFeedbackItem[] = [];
  const improved: PromptFeedbackItem[] = [];
  const optionalIdeas: string[] = [];

  for (const conflict of slots.conflicts) {
    unclear.push({ title: conflict.title, detail: conflict.detail });
  }

  if (slots.techStack.length === 0 && !slots.hasCodeOrFile) {
    unclear.push({
      title: 'Existing codebase stack and files were not mentioned',
      detail: 'Knowing the framework and target files prevents the AI from suggesting incompatible edits.',
    });
  }
  if (!slots.hasScopeOrCurrentState && slots.constraints.length === 0) {
    unclear.push({
      title: 'In-scope vs. out-of-scope boundaries were unclear',
      detail: 'Stating what must stay untouched prevents edits from sprawling across unrelated files.',
    });
  }
  if (!slots.hasVerificationOrDoneCheck) {
    unclear.push({
      title: 'Missing acceptance checks to confirm the edit works',
      detail: 'Naming 2–3 observable behaviors ensures the edit handles both the happy path and edge cases.',
    });
  }

  if (unclear.length === 0) {
    return {
      isAlreadyClear: true,
      improvedPrompt: `${corrected}\n\nBefore editing files, briefly list the exact files you plan to touch and one edge case to watch for so I can confirm the scope.`,
      optionalIdeas: [],
      whatWasUnclear: [],
      whatImproved: [
        {
          title: 'Preserved your concise, well-scoped request without adding bloat',
          detail: 'Your prompt already supplied the existing files, constraints, and acceptance checks — adding a quick pre-edit file list keeps changes safe to review.',
        },
      ],
    };
  }

  const subject = extractSubjectPhrase(corrected);
  const isCheckout = /\bcheckout\b/i.test(corrected);

  const lines = [
    `Help me update my existing project to ${subject.startsWith('add ') ? subject : `add ${subject}`} with the smallest safe set of changes.`,
    '',
    'Scope & constraints:',
    isCheckout
      ? '- Start with a clear v1 checkout flow (order summary, item validation, empty-cart guard, and confirmation state) while keeping live payment integration optional unless I name a provider.'
      : '- Keep existing working features, data keys, and routes intact — change only the files directly needed.',
    ...(slots.files.length > 0 ? [`- Target files mentioned: ${slots.files.map((f) => `\`${f}\``).join(', ')}.`] : []),
    ...formatConstraintBullets(slots.constraints),
    ...slots.conflicts.map((c) => `- ${c.clarifyLine}`),
    '- Handle empty or invalid input cleanly and verify both desktop and mobile layouts.',
    '',
    'How to respond:',
    slots.techStack.length > 0 || slots.hasCodeOrFile
      ? '- List the smallest set of files to edit, one edge case to watch for, and 2–3 concrete checks that prove the feature works before writing code.'
      : '- First ask me 2–3 quick questions about what stack and files currently exist in my repo (and whether v1 should use local/mock data), then propose the smallest file plan and verification checks before editing code.',
  ];

  improved.push(
    {
      title: `Scoped "${subject}" as an incremental edit to an existing project`,
      detail: 'Tells the AI to protect your existing code and propose minimal, reviewable file edits rather than rebuilding.',
    },
    {
      title: isCheckout
        ? 'Clarified first-version checkout behavior without forcing a payment provider'
        : 'Added clear boundaries and verification checks',
      detail: isCheckout
        ? 'Covers order summary, empty-cart handling, and confirmation while keeping payment providers flexible.'
        : 'Asks for a file plan, edge-case callout, and concrete pass/fail checks before code is written.',
    }
  );

  return {
    isAlreadyClear: false,
    improvedPrompt: lines.join('\n'),
    optionalIdeas,
    whatWasUnclear: unclear.slice(0, 3),
    whatImproved: improved,
  };
}

function buildLearnResult(
  corrected: string,
  slots: ExtractedSlots
): Omit<
  PromptCoachResult,
  'kind' | 'resolvedGoal' | 'goalLabel' | 'originalPrompt' | 'correctedPrompt' | 'appliedCorrections' | 'suggestedCorrections'
> {
  const unclear: PromptFeedbackItem[] = [];
  const improved: PromptFeedbackItem[] = [];

  if (slots.techStack.length === 0 && !slots.hasCodeOrFile) {
    unclear.push({
      title: 'Language or tool context was not named',
      detail: 'Naming Python, JavaScript, SQL, or Git ensures the explanation uses runnable examples in the stack you are learning.',
    });
  }
  if (slots.constraints.length === 0 && !slots.hasExpectedBehavior && corrected.length < 75) {
    unclear.push({
      title: 'Desired depth and example format were open-ended',
      detail: 'Asking for a short runnable example or a single hint first prevents long textbook essays.',
    });
  }

  if (unclear.length === 0) {
    return {
      isAlreadyClear: true,
      improvedPrompt: corrected,
      optionalIdeas: [],
      whatWasUnclear: [],
      whatImproved: [
        {
          title: 'Kept your strong learning prompt intact',
          detail: 'Your prompt already named the topic, context, and helpful learning constraints — it is ready to send as-is.',
        },
      ],
    };
  }

  const lines = [
    `${corrected.replace(/[.!?]*$/, '')}.`,
    '',
    'How to explain it:',
    '- Explain the core idea in plain English first without heavy jargon.',
    slots.techStack.length > 0
      ? `- Show one tiny runnable ${slots.techStack.join(' / ')} example (under 15 lines) with its exact expected output.`
      : '- Use one tiny runnable example (under 15 lines) with its exact expected output, and ask which language I am learning if it is not obvious.',
    '- End with one small practice question or hint I can try before seeing the solution.',
    ...formatConstraintBullets(slots.constraints),
  ];

  improved.push(
    {
      title: 'Anchored the explanation to a tiny runnable example',
      detail: 'Prevents walls of theory by asking for plain English, under 15 lines of code, and exact expected output.',
    },
    {
      title: 'Added active recall at the end',
      detail: 'Requests a small follow-up check or hint so you can verify you understood the concept.',
    }
  );

  return {
    isAlreadyClear: false,
    improvedPrompt: lines.join('\n'),
    optionalIdeas: [],
    whatWasUnclear: unclear.slice(0, 3),
    whatImproved: improved,
  };
}

function buildReviewResult(
  corrected: string,
  slots: ExtractedSlots
): Omit<
  PromptCoachResult,
  'kind' | 'resolvedGoal' | 'goalLabel' | 'originalPrompt' | 'correctedPrompt' | 'appliedCorrections' | 'suggestedCorrections'
> {
  const unclear: PromptFeedbackItem[] = [];
  const improved: PromptFeedbackItem[] = [];

  if (!slots.hasCodeOrFile) {
    unclear.push({
      title: 'No code snippet or sanitized git diff was attached yet',
      detail: 'A useful review needs the actual lines you changed (with secrets removed) to catch real bugs.',
    });
  }
  if (!slots.hasReviewFocus) {
    unclear.push({
      title: 'Review priorities were unspecified',
      detail: 'Naming priorities (bugs, edge cases, security, readability) keeps feedback focused before you commit.',
    });
  }

  if (unclear.length === 0) {
    return {
      isAlreadyClear: true,
      improvedPrompt: `${corrected}\n\nGroup findings into "Must Fix" vs "Optional" and cite the exact lines for each point.`,
      optionalIdeas: [],
      whatWasUnclear: [],
      whatImproved: [
        {
          title: 'Kept your focused review prompt concise',
          detail: 'Your prompt already gave code context and review criteria; grouping by Must Fix vs Optional makes the feedback faster to act on.',
        },
      ],
    };
  }

  const lines = [
    `${corrected.replace(/[.!?]*$/, '')}.`,
    '',
    'Review guidelines:',
    '- Prioritize real bugs, unhandled edge cases, security/secret-handling issues, and unclear naming.',
    '- Group feedback into "Must Fix" vs "Optional" and do not rewrite working code unnecessarily.',
    '- Suggest 1–2 focused tests or manual checks to run after applying any Must Fix change.',
    ...formatConstraintBullets(slots.constraints),
  ];
  if (!slots.hasCodeOrFile) {
    lines.push(
      '',
      'If I have not pasted my code or git diff yet, ask me to share the sanitized diff (15–50 lines with secrets removed) before giving line-level feedback.'
    );
  }

  improved.push(
    {
      title: 'Defined concrete review criteria and Must Fix vs Optional grouping',
      detail: 'Keeps the review centered on bugs, edge cases, and security instead of nitpicking style.',
    },
    {
      title: 'Kept the prompt ready to paste immediately',
      detail: 'Uses a clear conditional instruction instead of empty placeholders if the diff is not attached yet.',
    }
  );

  return {
    isAlreadyClear: false,
    improvedPrompt: lines.join('\n'),
    optionalIdeas: [],
    whatWasUnclear: unclear.slice(0, 3),
    whatImproved: improved,
  };
}

export function coachPrompt(
  rawInput: string,
  chosenGoal: PromptGoal = 'auto',
  options: PromptCoachOptions = {}
): PromptCoachResult {
  const norm = normalizePromptText(rawInput, {
    spellChecker: options.spellChecker,
    acceptedSuggestions: options.acceptedSuggestions,
  });

  if (!norm.originalText) {
    const fallbackGoal: ResolvedPromptGoal = chosenGoal === 'auto' ? 'learn' : chosenGoal;
    return {
      kind: 'empty',
      resolvedGoal: fallbackGoal,
      goalLabel: PROMPT_GOAL_LABELS[fallbackGoal],
      isAlreadyClear: false,
      originalPrompt: '',
      correctedPrompt: '',
      appliedCorrections: [],
      suggestedCorrections: [],
      improvedPrompt: '',
      optionalIdeas: [],
      whatWasUnclear: [],
      whatImproved: [],
    };
  }

  const slots = inspectSlots(norm.correctedText);
  const resolvedGoal = detectGoal(norm.correctedText, chosenGoal, slots);
  const goalLabel = PROMPT_GOAL_LABELS[resolvedGoal];

  let built: Omit<
    PromptCoachResult,
    'kind' | 'resolvedGoal' | 'goalLabel' | 'originalPrompt' | 'correctedPrompt' | 'appliedCorrections' | 'suggestedCorrections'
  >;

  if (resolvedGoal === 'create') {
    built = buildCreateResult(norm.correctedText, slots);
  } else if (resolvedGoal === 'edit') {
    built = buildEditResult(norm.correctedText, slots);
  } else if (resolvedGoal === 'debug') {
    built = buildDebugResult(norm.correctedText, slots);
  } else if (resolvedGoal === 'review') {
    built = buildReviewResult(norm.correctedText, slots);
  } else {
    built = buildLearnResult(norm.correctedText, slots);
  }

  return {
    kind: 'coached',
    resolvedGoal,
    goalLabel,
    originalPrompt: norm.originalText,
    correctedPrompt: norm.correctedText,
    appliedCorrections: norm.appliedCorrections,
    suggestedCorrections: norm.suggestedCorrections,
    ...built,
  };
}
