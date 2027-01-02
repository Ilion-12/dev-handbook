/**
 * Pure client-side error analyzer for Dev Handbook's "Paste Your Error" panel.
 *
 * - Runs 100% locally in memory (never writes pasted text to storage, URLs, or network).
 * - Analyzes the exact log first while preserving technical values (paths, env vars, ports).
 * - Ranks concrete root causes strictly above generic wrapper summaries (e.g.
 *   `Cannot find module './Header'` before `Command "npm run build" exited with 1`).
 * - Returns an actionable 4-part flow: First check -> Why this matches -> What to do next -> How to verify.
 * - Prefers read-only diagnostic commands over mutating commands and honors shell preference.
 * - Detects mistyped error names into a separate "Did you mean ...?" suggestion using nearby clues.
 */

import type { TerminalShell } from './terminal-pref.ts';
import { damerauLevenshtein } from './text-normalizer.ts';

export type PatternSpecificity = 'root-cause' | 'wrapper' | 'context';

export interface ErrorPattern {
  /** Regex tested against ANSI-cleaned text */
  regex: RegExp;
  /** Short human-readable fallback label if needed */
  label: string;
  /** Weight (root-cause: 92-104; wrapper: 74-80; context-only: 8-14) */
  weight: number;
  /** Marks a distinctive error signature (required for a match; context-only clues cannot match alone) */
  distinctive: boolean;
  /** Specificity tier so concrete root causes always beat generic build wrappers */
  specificity?: PatternSpecificity;
}

export interface CopyableCommand {
  label: string;
  command: string;
  /** Indicates whether this command only inspects state without modifying files or Git history */
  readOnly?: boolean;
}

export interface PracticeLabLink {
  label: string;
  url: string;
}

export interface AnalyzeErrorOptions {
  /** User's preferred shell ('powershell' | 'bash'); explicit shell clues in the log take priority */
  preferredShell?: TerminalShell;
}

export interface EvidenceContext {
  cleaned: string;
  shell: TerminalShell;
  shellSource: 'log' | 'preference';
  matchedPhrase: string;
  evidenceLine: string;
  moduleTarget: string | null;
  importedFrom: string | null;
  commandName: string | null;
  envVarName: string | null;
  port: string;
  fileLocation: string | null;
  undefinedProp: string | null;
  gitBranch: string | null;
  conflictingPkg: string | null;
  isVercelLog: boolean;
}

export interface WhyThisMatches {
  errorLine: string;
  explanation: string;
}

export interface DidYouMeanSuggestion {
  rawToken: string;
  suggestedTerm: string;
  suggestedQuery: string;
  guideSlug: string;
  guideTitle: string;
  guideUrl: string;
  reason: string;
}

export interface ErrorSignatureRule {
  id: string;
  guideSlug: string;
  guideTitle: string;
  guideUrl: string;
  plainMeaning: string;
  firstCheck: string;
  whatToDoNext: string;
  howToVerify: string;
  /** Optional dynamic explanation builder using extracted technical values */
  buildDetails?: (ctx: EvidenceContext) => {
    plainMeaning?: string;
    firstCheck?: string;
    whatToDoNext?: string;
    howToVerify?: string;
  };
  /** Optional command builder — returns a read-only diagnostic command ONLY when backed by the guide */
  getCommand?: (cleanedText: string, shell?: TerminalShell) => CopyableCommand | null;
  /** Optional link to an interactive Debugging Lab matching this error */
  getPracticeLab?: (cleanedText: string) => PracticeLabLink | null;
  /** Short hint helping beginners distinguish this guide when multiple guides overlap */
  distinguishHint: string;
  patterns: ErrorPattern[];
}

export interface MatchedGuideResult {
  ruleId: string;
  guideSlug: string;
  guideTitle: string;
  guideUrl: string;
  matchedPhrase: string;
  evidenceLine: string;
  specificity: 'root-cause' | 'wrapper';
  firstCheck: string;
  whyThisMatches: WhyThisMatches;
  whatToDoNext: string;
  howToVerify: string;
  /** Backwards-compatible alias for whyThisMatches.explanation */
  plainMeaning: string;
  command: CopyableCommand | null;
  practiceLab: PracticeLabLink | null;
  distinguishHint: string;
  /** Present when this entry is a secondary wrapper clue below a stronger root cause */
  secondaryClueNote?: string;
  score: number;
}

export interface ErrorAnalysisResult {
  kind: 'empty' | 'match' | 'multiple' | 'vague';
  matches: MatchedGuideResult[];
  /** Effective shell used for copyable commands */
  effectiveShell: TerminalShell;
  /** Separate suggestion when an error name looks mistyped; never mixed into exact matches */
  didYouMean: DidYouMeanSuggestion | null;
  guidance?: {
    title: string;
    message: string;
    missingDetailQuestion: string;
    nextLineTip: string;
  };
}

export interface FictionalErrorExample {
  id: string;
  label: string;
  sample: string;
}

export const FICTIONAL_ERROR_EXAMPLES: FictionalErrorExample[] = [
  {
    id: 'powershell-not-recognized',
    label: 'PowerShell: command not recognized',
    sample: `PS C:\\Users\\student\\demo-project> python main.py
python : The term 'python' is not recognized as the name of a cmdlet, function, script file, or operable program.
At line:1 char:1
+ python main.py
+ ~~~~~~`,
  },
  {
    id: 'noisy-vercel-header-import',
    label: 'Noisy Vercel build log (stronger clue inside)',
    sample: `14:02:11.201 Running "npm run build"
14:02:14.889 [vite] Rollup failed to resolve import
Error: Cannot find module './Header' imported from /vercel/path0/src/pages/index.astro
14:02:14.912 Error: Command "npm run build" exited with 1
Vercel build failed`,
  },
  {
    id: 'js-typeerror-undefined',
    label: 'Browser JS: TypeError undefined',
    sample: `Uncaught (in promise) TypeError: Cannot read properties of undefined (reading 'map')
    at renderTasks (demo-app.js:18:27)
    at async loadTasks (demo-app.js:11:3)`,
  },
  {
    id: 'git-non-fast-forward',
    label: 'Git: push rejected (non-fast-forward)',
    sample: `To https://github.com/example-student/demo-repo.git
 ! [rejected]        main -> main (non-fast-forward)
error: failed to push some refs to 'https://github.com/example-student/demo-repo.git'
hint: Updates were rejected because the tip of your current branch is behind its remote counterpart.`,
  },
  {
    id: 'vercel-missing-env',
    label: 'Vercel: missing environment variable',
    sample: `Vercel build failed: Command "npm run build" exited with 1
Error: Missing required environment variable PUBLIC_DEMO_API_URL during production build.`,
  },
];

/**
 * Strips ANSI color codes, box-drawing characters, PowerShell squiggles, and extra spaces
 * while preserving original multiline structure and all technical values intact.
 */
export function normalizeErrorInput(raw: string): string {
  return raw
    .replace(/\u001b\[[0-9;?]*[ -/]*[@-~]/g, '')
    .replace(/\r\n?/g, '\n')
    .replace(/[│┌┐└┘├┤┬┴┼─]+/g, ' ')
    .replace(/^\s*\+\s*~+\s*$/gm, '')
    .replace(/[ \t]+/g, ' ')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

function extractPort(text: string): string {
  const portMatch = text.match(/(?:localhost|127\.0\.0\.1|0\.0\.0\.0|:::|port\s+):?(\d{2,5})\b/i);
  if (portMatch && portMatch[1]) {
    const n = Number(portMatch[1]);
    if (n >= 80 && n <= 65535) return String(n);
  }
  return '3000';
}

function looksLikePowerShell(text: string): boolean {
  return /\b(is not recognized as the name of a cmdlet|not recognized as an internal or external command|operable program|PS [A-Z]:\\|PowerShell|CommandNotFoundException)\b/i.test(
    text
  );
}

function looksLikeBash(text: string): boolean {
  return /(?:^|\n)\s*(?:-?bash:|zsh:|sh:\s+\d*:|\/bin\/(?:bash|sh|zsh))|\bcommand not found\b/i.test(text);
}

function resolveShell(cleaned: string, preferredShell?: TerminalShell): { shell: TerminalShell; source: 'log' | 'preference' } {
  if (looksLikePowerShell(cleaned)) return { shell: 'powershell', source: 'log' };
  if (looksLikeBash(cleaned)) return { shell: 'bash', source: 'log' };
  return { shell: preferredShell === 'bash' ? 'bash' : 'powershell', source: 'preference' };
}

function extractModuleTarget(text: string): string | null {
  const patterns = [
    /Cannot find module\s+['"`]([^'"`\n]{1,120})['"`]/i,
    /Cannot find package\s+['"`]([^'"`\n]{1,120})['"`]/i,
    /Failed to resolve import\s+['"`]([^'"`\n]{1,120})['"`]/i,
    /No module named\s+['"`]?([A-Za-z0-9_.-]{1,80})['"`]?/i,
  ];
  for (const re of patterns) {
    const m = text.match(re);
    if (m && m[1]) return m[1].trim();
  }
  return null;
}

function extractImportedFrom(text: string): string | null {
  const m = text.match(/\bimported from\s+['"`]?([^\s'"`\n]{2,160})['"`]?/i);
  if (!m || !m[1]) return null;
  // Clean Vercel's /vercel/path0/ prefix for readability while keeping the repo-relative path exact
  return m[1].replace(/^\/vercel\/path\d+\//, '');
}

function extractCommandName(text: string): string | null {
  const patterns = [
    /The term ['"`]([^'"`\n]{1,40})['"`] is not recognized/i,
    /['"`]([^'"`\n]{1,40})['"`] is not recognized as an internal or external command/i,
    /(?:-?bash|zsh|sh):\s*(?:line \d+:\s*)?([A-Za-z0-9_.-]{1,40}):\s*command not found/i,
    /^\s*([A-Za-z0-9_.-]{1,40})\s*:\s*The term/m,
  ];
  for (const re of patterns) {
    const m = text.match(re);
    if (m && m[1]) return m[1].trim();
  }
  return null;
}

function extractEnvVarName(text: string): string | null {
  const patterns = [
    /Missing(?: required)? environment variable\s+['"`]?([A-Z][A-Z0-9_]{2,60})['"`]?/i,
    /environment variable\s+['"`]?([A-Z][A-Z0-9_]{2,60})['"`]?\s+(?:is not defined|is not set|is missing|must be set)/i,
    /\b((?:PUBLIC|NEXT_PUBLIC|VITE|SUPABASE|DATABASE|API)_[A-Z0-9_]{2,50})\b/,
  ];
  for (const re of patterns) {
    const m = text.match(re);
    if (m && m[1]) return m[1].trim();
  }
  return null;
}

function extractFileLocation(text: string): string | null {
  const matches = Array.from(
    text.matchAll(/\b([A-Za-z0-9_./-]+\.(?:js|jsx|ts|tsx|mjs|cjs|astro|py|vue|svelte):\d+(?::\d+)?)\b/g)
  ).map((m) => m[1]);
  if (matches.length === 0) return null;
  // Prefer likely app-code file:line over node_modules / framework internals
  const appMatch = matches.find(
    (loc) => !/(?:node_modules|node:internal|react-dom|site-packages)/i.test(loc)
  );
  return appMatch || matches[0];
}

function extractUndefinedProp(text: string): string | null {
  const m = text.match(/\(reading ['"`]([^'"`\n]{1,40})['"`]\)|Cannot read propert(?:y|ies) ['"`]([^'"`\n]{1,40})['"`] of (?:undefined|null)/i);
  return (m && (m[1] || m[2])) ? (m[1] || m[2]).trim() : null;
}

function extractGitBranch(text: string): string | null {
  const m = text.match(/!\s*\[rejected\]\s+([A-Za-z0-9_./-]+)\s*->\s*([A-Za-z0-9_./-]+)/i);
  return m && m[2] ? m[2].trim() : null;
}

function extractConflictingPkg(text: string): string | null {
  const m = text.match(/Found:\s+([@a-z0-9_./-]+)@/i);
  return m && m[1] ? m[1].trim() : null;
}

function extractEvidenceLine(cleaned: string, matchedPhrase: string): string {
  const lines = cleaned.split('\n').map((l) => l.trim()).filter(Boolean);
  const needle = matchedPhrase.toLowerCase();
  const exact = lines.find((line) => line.toLowerCase().includes(needle));
  const chosen = exact || matchedPhrase;
  return chosen.length > 160 ? `${chosen.slice(0, 157)}...` : chosen;
}

export const ERROR_SIGNATURE_RULES: ErrorSignatureRule[] = [
  {
    id: 'command-not-found',
    guideSlug: 'command-not-found',
    guideTitle: '"command not found" or "is not recognized"',
    guideUrl: '/stuck/command-not-found#first-check-15-seconds-reopen-your-terminal',
    plainMeaning:
      'Your terminal cannot find that program in its PATH. Either you need to reopen your terminal after installing it, the program is not installed yet, or your OS uses a different command name (such as py or python3).',
    firstCheck:
      'Close and reopen your terminal (and VS Code), then check whether the executable is on your PATH.',
    whatToDoNext:
      'If the lookup prints nothing, install the tool (or re-run the installer with "Add to PATH" checked on Windows). If `py` or `python3` appears instead of `python`, use that command name.',
    howToVerify:
      'Open a new terminal window and run the tool with `--version` (for example `node --version` or `python --version`) and confirm it prints a version number with zero errors.',
    buildDetails: (ctx) => {
      const cmd = ctx.commandName;
      if (!cmd) return {};
      return {
        plainMeaning: `Your ${ctx.shell === 'powershell' ? 'PowerShell' : 'Bash/Zsh'} terminal could not find \`${cmd}\` on its PATH before your script even started running.`,
        firstCheck: `Reopen your terminal so it reloads PATH, then run the read-only lookup below to check whether \`${cmd}\` (or an alternate name like \`py\` / \`python3\`) is installed.`,
        howToVerify: `Open a brand-new terminal and run \`${cmd} --version\` (or \`py --version\` / \`python3 --version\` if that is what your system uses) and confirm a version prints.`,
      };
    },
    getCommand: (text, preferredShell) => {
      const { shell } = resolveShell(text, preferredShell);
      const cmd = extractCommandName(text);
      if (shell === 'powershell') {
        const list = cmd && !['python', 'py', 'node', 'git'].includes(cmd.toLowerCase())
          ? `${cmd}, python, py, node, git`
          : 'python, py, node, git';
        return {
          label: 'Windows PowerShell (read-only PATH lookup)',
          command: `Get-Command ${list} -ErrorAction SilentlyContinue`,
          readOnly: true,
        };
      }
      const bashList = cmd && !['python3', 'node', 'git'].includes(cmd.toLowerCase())
        ? `${cmd} python3 node git`
        : 'python3 node git';
      return {
        label: 'Bash / Zsh (read-only PATH lookup)',
        command: `which ${bashList}`,
        readOnly: true,
      };
    },
    distinguishHint:
      'Pick this when the terminal itself says the command/cmdlet does not exist (before your script even starts running).',
    patterns: [
      {
        regex: /is not recognized as the name of a cmdlet/i,
        label: 'is not recognized as the name of a cmdlet',
        weight: 98,
        distinctive: true,
        specificity: 'root-cause',
      },
      {
        regex: /not recognized as an internal or external command/i,
        label: 'not recognized as an internal or external command',
        weight: 98,
        distinctive: true,
        specificity: 'root-cause',
      },
      {
        regex: /the term ['"`]?[^'"`\n]{1,40}['"`]? is not recognized/i,
        label: 'term is not recognized',
        weight: 96,
        distinctive: true,
        specificity: 'root-cause',
      },
      {
        regex: /command not found/i,
        label: 'command not found',
        weight: 98,
        distinctive: true,
        specificity: 'root-cause',
      },
      {
        regex: /CommandNotFoundException/i,
        label: 'CommandNotFoundException',
        weight: 94,
        distinctive: true,
        specificity: 'root-cause',
      },
    ],
  },
  {
    id: 'module-not-found',
    guideSlug: 'module-not-found',
    guideTitle: '"module not found" or "Cannot find module"',
    guideUrl: '/stuck/module-not-found#first-check-confirm-your-current-folder',
    plainMeaning:
      'Node.js or Python cannot locate a package or local file you imported. Common causes are a wrong relative path or capitalization mismatch, running from the wrong folder, or a missing dependency install.',
    firstCheck:
      'Confirm your terminal is inside the project root (where package.json or your .py files live), then inspect the exact import path or installed packages.',
    whatToDoNext:
      'If the missing target starts with `./` or `../`, compare the import spelling, extension, and uppercase/lowercase letters with the real filename. If it is a third-party package, install it in the same environment you run.',
    howToVerify:
      'Re-run the exact command or build that failed and confirm it completes with zero module-not-found errors.',
    buildDetails: (ctx) => {
      const target = ctx.moduleTarget;
      const fromFile = ctx.importedFrom;
      const isPython = /ModuleNotFoundError|No module named/i.test(ctx.cleaned);
      const isRelative = target ? /^[./]/.test(target) : false;

      if (isPython && target) {
        return {
          plainMeaning: `Python could not find the module \`${target}\` in the interpreter currently running your script (often because it is not installed yet or was installed into a different virtual environment).`,
          firstCheck: `Run the read-only package list below to check whether \`${target}\` is installed in the exact Python executable you are running.`,
          whatToDoNext: `If \`${target}\` is missing from \`pip list\`, activate your project virtual environment (if you use one) and install it with \`python -m pip install ${target}\`. If \`${target}\` is your own local \`.py\` file, check your current folder and filename spelling.`,
          howToVerify: `Re-run your Python script (or \`python -c "import ${target}"\`) and confirm it runs without \`ModuleNotFoundError\`.`,
        };
      }

      if (target && isRelative) {
        const fileNote = fromFile ? ` in \`${fromFile}\`` : '';
        const linuxNote = ctx.isVercelLog
          ? ' Because this failed inside a Linux/Vercel build, pay special attention to uppercase/lowercase filename casing (for example `Header.astro` vs `header.astro`).'
          : '';
        return {
          plainMeaning: `The bundler or Node.js could not find the local file \`${target}\` imported${fileNote}.${linuxNote}`,
          firstCheck: `Open${fromFile ? ` \`${fromFile}\`` : ' the importing file'} and check the \`${target}\` import against the actual file path, extension, and letter casing on disk (and in Git via \`git ls-files\` if deploying to Vercel).`,
          whatToDoNext: `If the file has different capitalization (e.g. \`header\` vs \`Header\`), lives in another folder (e.g. \`../components/Header\`), or is missing its extension, update the import or rename the file with \`git mv\`. If the file was never committed, add and commit it.`,
          howToVerify: `Run \`npm run build\` (or your Node script) locally and confirm \`${target}\` resolves with zero import errors.`,
        };
      }

      if (target) {
        return {
          plainMeaning: `Node.js or your bundler could not resolve the package \`${target}\`${fromFile ? ` imported from \`${fromFile}\`` : ''}.`,
          firstCheck: `Confirm you are inside the project folder that contains \`package.json\`, and check whether \`${target}\` is listed under \`dependencies\` and present in \`node_modules/\`.`,
          whatToDoNext: `If \`${target}\` is missing from \`node_modules/\`, run \`npm install\`. If it is missing from \`package.json\`, install it with \`npm install ${target}\` and commit the updated lockfile.`,
          howToVerify: `Re-run the failing command or \`npm run build\` and confirm \`${target}\` resolves cleanly.`,
        };
      }

      return {};
    },
    getCommand: (text, preferredShell) => {
      if (/ModuleNotFoundError|No module named/i.test(text)) {
        return {
          label: 'Python (read-only: list packages in active interpreter)',
          command: 'python -m pip list',
          readOnly: true,
        };
      }
      const { shell } = resolveShell(text, preferredShell);
      return shell === 'powershell'
        ? {
            label: 'Windows PowerShell (read-only: verify folder & filenames)',
            command: 'pwd ; ls',
            readOnly: true,
          }
        : {
            label: 'Bash / Zsh (read-only: verify folder & filenames)',
            command: 'pwd && ls',
            readOnly: true,
          };
    },
    distinguishHint:
      'Pick this first whenever a specific missing file or package name appears (like `./Header` or `No module named ...`), even inside a longer Vercel/npm build log.',
    patterns: [
      {
        regex: /ERR_MODULE_NOT_FOUND/i,
        label: 'ERR_MODULE_NOT_FOUND',
        weight: 102,
        distinctive: true,
        specificity: 'root-cause',
      },
      {
        regex: /ModuleNotFoundError:\s*No module named\s+['"`]?[^\n'"`]{1,60}['"`]?/i,
        label: 'ModuleNotFoundError: No module named',
        weight: 102,
        distinctive: true,
        specificity: 'root-cause',
      },
      {
        regex: /Cannot find module\s+['"`]?[^\n'"`]{1,80}['"`]?/i,
        label: 'Cannot find module',
        weight: 100,
        distinctive: true,
        specificity: 'root-cause',
      },
      {
        regex: /No module named\s+['"`]?[^\n'"`]{1,60}['"`]?/i,
        label: 'No module named',
        weight: 98,
        distinctive: true,
        specificity: 'root-cause',
      },
      {
        regex: /Cannot find package\s+['"`]?[^\n'"`]{1,80}['"`]?/i,
        label: 'Cannot find package',
        weight: 98,
        distinctive: true,
        specificity: 'root-cause',
      },
      {
        regex: /Failed to resolve import\s+['"`]?[^\n'"`]{1,80}['"`]?/i,
        label: 'Failed to resolve import',
        weight: 96,
        distinctive: true,
        specificity: 'root-cause',
      },
    ],
  },
  {
    id: 'localhost-wont-open',
    guideSlug: 'localhost-wont-open',
    guideTitle: '"localhost won\'t open" or "This site can\'t be reached"',
    guideUrl: '/stuck/localhost-wont-open#first-check-verify-the-server-is-still-running-and-check-its-port',
    plainMeaning:
      'Either another program is already using your dev server port (EADDRINUSE), or no server is listening on the localhost port your browser tried to open (ERR_CONNECTION_REFUSED).',
    firstCheck:
      'Check the terminal where you started the dev server for the exact http://localhost:<port> URL — or if the port is already in use, inspect which process holds that port.',
    whatToDoNext:
      'If a previous dev server is still holding the port, stop that terminal (Ctrl+C) or start on another port. If no server is running, start it again and open the exact URL printed in the terminal.',
    howToVerify:
      'Open the `http://localhost:<port>` URL printed by your dev server and confirm the page loads with a 200 status and zero connection-refused errors.',
    buildDetails: (ctx) => {
      const isPortBusy = /EADDRINUSE|address already in use|port.*already in use/i.test(ctx.cleaned);
      if (isPortBusy) {
        return {
          plainMeaning: `Another running process is already listening on port \`${ctx.port}\`, so your new dev server could not bind to it.`,
          firstCheck: `Run the read-only port lookup below to see which process ID currently owns port \`${ctx.port}\` before stopping anything.`,
          whatToDoNext: `If the owner is an old dev server terminal you left open, switch to that terminal and press Ctrl+C (or start this server on a free port like \`${Number(ctx.port) + 1}\`).`,
          howToVerify: `Start your dev server again and confirm it prints \`http://localhost:${ctx.port}\` (or your chosen port) without \`EADDRINUSE\`.`,
        };
      }
      return {
        plainMeaning: `Nothing is listening on \`localhost:${ctx.port}\` right now (the dev server stopped, crashed, or started on a different port).`,
        firstCheck: `Look at the terminal where you ran your dev command: verify the server is still running and compare its printed port number with \`${ctx.port}\`.`,
      };
    },
    getCommand: (text, preferredShell) => {
      if (/EADDRINUSE|address already in use|port.*already in use/i.test(text)) {
        const port = extractPort(text);
        const { shell } = resolveShell(text, preferredShell);
        return shell === 'powershell'
          ? {
              label: `Windows PowerShell (read-only: inspect port ${port})`,
              command: `Get-NetTCPConnection -LocalPort ${port} -ErrorAction SilentlyContinue | Select-Object LocalAddress, LocalPort, State, OwningProcess`,
              readOnly: true,
            }
          : {
              label: `Bash / Zsh (read-only: inspect port ${port})`,
              command: `lsof -i :${port}`,
              readOnly: true,
            };
      }
      return null;
    },
    distinguishHint:
      'Pick this for local dev-server port conflicts (EADDRINUSE) or browser connection-refused errors on localhost (not PostgreSQL port 5432 or Docker port binds).',
    patterns: [
      {
        regex: /EADDRINUSE(?::\s*address already in use[^\n]{0,40})?/i,
        label: 'EADDRINUSE',
        weight: 100,
        distinctive: true,
        specificity: 'root-cause',
      },
      {
        regex: /address already in use/i,
        label: 'address already in use',
        weight: 94,
        distinctive: true,
        specificity: 'root-cause',
      },
      {
        regex: /ERR_CONNECTION_REFUSED/i,
        label: 'ERR_CONNECTION_REFUSED',
        weight: 98,
        distinctive: true,
        specificity: 'root-cause',
      },
      {
        regex: /This site can['’]t be reached/i,
        label: "This site can't be reached",
        weight: 92,
        distinctive: true,
        specificity: 'root-cause',
      },
      {
        regex: /localhost refused to connect/i,
        label: 'localhost refused to connect',
        weight: 96,
        distinctive: true,
        specificity: 'root-cause',
      },
      {
        regex: /port\s+\d{2,5}\s+is already in use/i,
        label: 'port is already in use',
        weight: 95,
        distinctive: true,
        specificity: 'root-cause',
      },
    ],
  },
  {
    id: 'page-is-blank',
    guideSlug: 'page-is-blank',
    guideTitle: '"the page is blank" (White Screen & JS TypeError)',
    guideUrl: '/stuck/page-is-blank#first-check',
    plainMeaning:
      'A JavaScript runtime error crashed your script because a variable or DOM element was undefined or null when your code tried to read a property or call a method on it.',
    firstCheck:
      'Open DevTools → Console, click the filename and line number shown in the error, and inspect what value the variable actually held on the line right above it.',
    whatToDoNext:
      'If the value comes from an API response, inspect the exact JSON shape in DevTools → Network (or log it) and guard against missing data before calling `.map()` or reading properties. If it comes from `querySelector`, verify the HTML id/class exists and the script runs after the DOM loads.',
    howToVerify:
      'Reload the page with DevTools → Console open and confirm the UI renders with zero uncaught `TypeError` entries.',
    buildDetails: (ctx) => {
      const loc = ctx.fileLocation;
      const prop = ctx.undefinedProp;
      if (!loc && !prop) return {};
      return {
        plainMeaning: `JavaScript threw a runtime TypeError because your code tried to access \`${prop ? `.${prop}` : 'a property'}\` on a value that was \`undefined\` or \`null\`${loc ? ` at \`${loc}\`` : ''}.`,
        firstCheck: `Open${loc ? ` \`${loc}\`` : ' the top file in your stack trace'} and inspect the variable right before \`${prop ? `.${prop}` : 'the dot access'}\` to see why it is \`undefined\` or \`null\` at that moment.`,
      };
    },
    getPracticeLab: () => ({
      label: 'Practice in the Blank Task List Lab →',
      url: '/stuck/debugging-lab',
    }),
    distinguishHint:
      'Pick this for runtime JavaScript crashes (Cannot read properties of undefined/null) or a blank screen in browser DevTools.',
    patterns: [
      {
        regex: /TypeError:\s*Cannot read properties of undefined(?:\s*\(reading ['"`][^'"`]+['"`]\))?/i,
        label: 'TypeError: Cannot read properties of undefined',
        weight: 102,
        distinctive: true,
        specificity: 'root-cause',
      },
      {
        regex: /Cannot read properties of undefined(?:\s*\(reading ['"`][^'"`]+['"`]\))?/i,
        label: 'Cannot read properties of undefined',
        weight: 98,
        distinctive: true,
        specificity: 'root-cause',
      },
      {
        regex: /Cannot read propert(?:y|ies) ['"`]?[^'"`\n]{1,30}['"`]? of undefined/i,
        label: 'Cannot read property of undefined',
        weight: 96,
        distinctive: true,
        specificity: 'root-cause',
      },
      {
        regex: /TypeError:\s*Cannot read properties of null(?:\s*\(reading ['"`][^'"`]+['"`]\))?/i,
        label: 'TypeError: Cannot read properties of null',
        weight: 96,
        distinctive: true,
        specificity: 'root-cause',
      },
      {
        regex: /undefined is not an object/i,
        label: 'undefined is not an object',
        weight: 95,
        distinctive: true,
        specificity: 'root-cause',
      },
    ],
  },
  {
    id: 'git-push-rejected',
    guideSlug: 'git-push-rejected',
    guideTitle: '"Git push rejected" (non-fast-forward / authentication)',
    guideUrl: '/stuck/git-push-rejected#first-check-read-the-reason-in-parentheses--do-not-force-push',
    plainMeaning:
      'GitHub rejected your push because the remote repository already has commits your local branch does not have, branch protection blocks direct pushes to main, or your Git login needs to be refreshed.',
    firstCheck:
      'Do NOT run `git push --force`. First inspect your branch state and ahead/behind count with the read-only check below.',
    whatToDoNext:
      'If your branch is behind `origin/main` (`non-fast-forward` / `fetch first`), run `git pull --rebase origin main` and resolve any conflict before pushing. If `GH006` blocks direct pushes to `main`, move your commits to a feature branch with `git switch -c feat/my-update` and open a pull request. If authentication failed, refresh login with `gh auth status` and `gh auth setup-git`.',
    howToVerify:
      'After pulling/pushing, run `git status -sb` and confirm your branch tracks `origin/<branch>` with no remaining `ahead` count, and verify the new commit appears on GitHub.',
    buildDetails: (ctx) => {
      const branch = ctx.gitBranch || 'main';
      if (/GH006|Protected branch/i.test(ctx.cleaned)) {
        return {
          plainMeaning: `GitHub blocked a direct push to the protected branch \`${branch}\` (rule GH006).`,
          firstCheck: `Run \`git status -sb\` first to confirm your current branch and commits before moving them to a feature branch.`,
          whatToDoNext: `Create a feature branch from your current commits with \`git switch -c feat/my-update\`, push it with \`git push -u origin feat/my-update\`, and open a pull request.`,
        };
      }
      if (/Permission denied|Authentication failed|could not read Username/i.test(ctx.cleaned)) {
        return {
          plainMeaning: 'GitHub rejected your credentials or you do not have push permission to this remote URL.',
          firstCheck: 'Run the read-only remote and auth check below to confirm the remote URL and signed-in GitHub account.',
          whatToDoNext: 'If the wrong account is signed in, run `gh auth login` and `gh auth setup-git`. If the remote points to someone else’s repository, fork it first and update `origin`.',
        };
      }
      return {
        plainMeaning: `GitHub rejected the push to \`${branch}\` because the remote branch already has commits your local branch does not have yet (\`non-fast-forward\`).`,
        firstCheck: `Do NOT run \`git push --force\`. Run \`git status -sb\` first to confirm your branch name and check for uncommitted edits before pulling.`,
        whatToDoNext: `Once your working tree is clean, integrate the remote commits with \`git pull --rebase origin ${branch}\`, then run \`git push origin ${branch}\`.`,
      };
    },
    getCommand: (text, preferredShell) => {
      const { shell } = resolveShell(text, preferredShell);
      if (/Permission denied|Authentication failed|could not read Username/i.test(text)) {
        return {
          label: `${shell === 'powershell' ? 'Windows PowerShell' : 'Bash / Zsh'} (read-only: inspect remote & auth)`,
          command: shell === 'powershell' ? 'git remote -v; gh auth status' : 'git remote -v && gh auth status',
          readOnly: true,
        };
      }
      return {
        label: 'Git (read-only: inspect branch & upstream status first)',
        command: 'git status -sb',
        readOnly: true,
      };
    },
    distinguishHint:
      'Pick this whenever git push prints ! [rejected], non-fast-forward, fetch first, or GH006.',
    patterns: [
      {
        regex: /\(non-fast-forward\)|non-fast-forward/i,
        label: 'non-fast-forward',
        weight: 100,
        distinctive: true,
        specificity: 'root-cause',
      },
      {
        regex: /GH006:\s*Protected branch update failed/i,
        label: 'GH006: Protected branch update failed',
        weight: 100,
        distinctive: true,
        specificity: 'root-cause',
      },
      {
        regex: /!\s*\[rejected\][^\n]{0,60}\(fetch first\)/i,
        label: '! [rejected] (fetch first)',
        weight: 99,
        distinctive: true,
        specificity: 'root-cause',
      },
      {
        regex: /Updates were rejected because (?:the remote contains work|the tip of your current branch is behind)/i,
        label: 'Updates were rejected because remote is ahead',
        weight: 98,
        distinctive: true,
        specificity: 'root-cause',
      },
      {
        regex: /failed to push some refs/i,
        label: 'failed to push some refs',
        weight: 94,
        distinctive: true,
        specificity: 'root-cause',
      },
    ],
  },
  {
    id: 'works-locally-fails-on-vercel',
    guideSlug: 'works-locally-fails-on-vercel',
    guideTitle: '"works locally but fails on Vercel"',
    guideUrl: '/stuck/works-locally-fails-on-vercel#first-check-run-the-production-build-locally',
    plainMeaning:
      'Your app runs locally, but the Vercel deployment or Linux build failed — most commonly because a required environment variable from .env.local was not added in Vercel Project Settings, or a filename capitalization mismatch broke on Linux.',
    firstCheck:
      'Run the production build locally (`npm run build`) to reproduce strict build checks, and check whether any `.env.local` keys are missing from Vercel Project Settings → Environment Variables.',
    whatToDoNext:
      'If the build fails locally with a compiler or import error, fix that error first and commit it. If it passes locally but fails on Vercel because of missing config, add the variable to the exact target environment (Preview and/or Production) in Vercel and trigger a fresh deployment.',
    howToVerify:
      'Confirm `npm run build` succeeds locally, open the new Vercel Preview deployment URL, and verify the page loads cleanly with zero build or console errors.',
    buildDetails: (ctx) => {
      const envName = ctx.envVarName;
      if (envName) {
        return {
          plainMeaning: `The build failed because the environment variable \`${envName}\` was missing in the target Vercel environment (remember \`.env.local\` is not pushed to GitHub).`,
          firstCheck: `Open Vercel Project Settings → Environment Variables and check whether \`${envName}\` exists and is enabled for the exact environment that failed (Production vs Preview).`,
          whatToDoNext: `Add \`${envName}\` to the missing environment scope (or verify its spelling matches your code), then trigger a new deployment — Vercel does not inject newly added env vars into older builds automatically.`,
          howToVerify: `Trigger a redeploy, confirm the build finishes cleanly without mentioning \`${envName}\`, and verify the live Preview/Production URL.`,
        };
      }
      if (ctx.moduleTarget && /^[./]/.test(ctx.moduleTarget)) {
        return {
          plainMeaning: `Vercel reported a failed build because Linux builds are case-sensitive and could not find \`${ctx.moduleTarget}\` (even if Windows/macOS accepted it locally).`,
          firstCheck: `Check the exact tracked filename casing in Git with \`git ls-files\` and compare it character-by-character against \`${ctx.moduleTarget}\`.`,
          whatToDoNext: `Fix the import casing or rename the file with \`git mv\`, commit the change, and push to trigger a new Vercel build.`,
        };
      }
      return {};
    },
    getCommand: (text) => {
      const target = extractModuleTarget(text);
      if (target && /^[./]/.test(target)) {
        return {
          label: 'Git (read-only: inspect exact tracked filename casing)',
          command: 'git ls-files',
          readOnly: true,
        };
      }
      return {
        label: 'Reproduce the production build locally',
        command: 'npm run build',
        readOnly: true,
      };
    },
    getPracticeLab: (text) =>
      /\b(?:environment variable|env var|\.env\.local|PUBLIC_|NEXT_PUBLIC_|is not defined|is not set|missing)\b/i.test(text)
        ? {
            label: 'Practice in the Vercel Preview vs Production Lab →',
            url: '/stuck/debugging-lab?lab=vercel-preview-vs-production',
          }
        : null,
    distinguishHint:
      'Pick this when a Vercel environment variable is missing or the build passes locally on Windows/macOS but fails on Vercel Linux.',
    patterns: [
      {
        regex: /Missing(?: required)? environment variable(?:\s+[A-Z0-9_]{2,60})?/i,
        label: 'Missing required environment variable',
        weight: 102,
        distinctive: true,
        specificity: 'root-cause',
      },
      {
        regex: /environment variable\s+['"`]?[A-Z0-9_]{2,60}['"`]?\s+(?:is not defined|is not set|is missing|must be set)/i,
        label: 'environment variable is not set',
        weight: 100,
        distinctive: true,
        specificity: 'root-cause',
      },
      {
        regex: /Vercel build failed/i,
        label: 'Vercel build failed',
        weight: 78,
        distinctive: true,
        specificity: 'wrapper',
      },
      {
        regex: /Command ["']npm run build["'] exited with 1/i,
        label: 'Command "npm run build" exited with 1',
        weight: 76,
        distinctive: true,
        specificity: 'wrapper',
      },
      {
        regex: /\bvercel\b/i,
        label: 'Vercel deployment context',
        weight: 6,
        distinctive: false,
        specificity: 'context',
      },
      {
        regex: /\b(?:environment variable|env var|\.env\.local)\b/i,
        label: 'environment variable context',
        weight: 10,
        distinctive: false,
        specificity: 'context',
      },
    ],
  },
  {
    id: 'cors-blocked',
    guideSlug: 'cors-blocked',
    guideTitle: '"blocked by CORS policy" (No Access-Control-Allow-Origin)',
    guideUrl: '/stuck/cors-blocked#first-thing-to-check',
    plainMeaning:
      'The browser blocked JavaScript from reading an API response because the target server did not send an Access-Control-Allow-Origin header allowing your page origin (or you opened index.html via file:///).',
    firstCheck:
      'Check whether your browser address bar starts with `file:///` (serve it over `http://localhost` instead) or whether you are calling a third-party API directly from browser JavaScript.',
    whatToDoNext:
      'If you control the backend API, add your exact frontend origin to its CORS allow-list. If you are calling an external API that does not allow browser origins (or needs a secret key), call it from a server-side route instead.',
    howToVerify:
      'Reload the page with DevTools → Network open, confirm the response includes `Access-Control-Allow-Origin` (or goes through your own same-origin `/api/...` route), and verify the red CORS error disappears.',
    getCommand: (text) =>
      /file:\/\//i.test(text)
        ? { label: 'Serve local folder over HTTP instead of file://', command: 'python -m http.server 8000', readOnly: true }
        : null,
    distinguishHint:
      'Pick this whenever the browser Console explicitly mentions CORS policy or Access-Control-Allow-Origin.',
    patterns: [
      {
        regex: /blocked by CORS policy/i,
        label: 'blocked by CORS policy',
        weight: 102,
        distinctive: true,
        specificity: 'root-cause',
      },
      {
        regex: /No ['"]?Access-Control-Allow-Origin['"]? header is present/i,
        label: "No 'Access-Control-Allow-Origin' header is present",
        weight: 100,
        distinctive: true,
        specificity: 'root-cause',
      },
      {
        regex: /preflight request doesn['’]t pass access control check/i,
        label: "preflight request doesn't pass access control check",
        weight: 99,
        distinctive: true,
        specificity: 'root-cause',
      },
    ],
  },
  {
    id: 'dependency-conflicts',
    guideSlug: 'dependency-conflicts',
    guideTitle: 'Dependency Conflicts (npm ERESOLVE / pip ResolutionImpossible)',
    guideUrl: '/stuck/dependency-conflicts#first-thing-to-check',
    plainMeaning:
      'Two packages in your project require incompatible versions of a shared library (such as React or Pydantic), or your lockfile is out of sync with package.json.',
    firstCheck:
      'Read the two conflicting package names and version ranges right under "Found:" and "Could not resolve dependency:" before trying `--force`.',
    whatToDoNext:
      'Upgrade the outdated plugin to a version compatible with your framework (or align the shared version range) instead of bypassing with `--force`. For Python `ResolutionImpossible`, isolate dependencies inside a clean `.venv` virtual environment.',
    howToVerify:
      'Run `npm ci && npm run build` (or `python -m pip check` for Python) and confirm zero peer or version conflicts remain.',
    buildDetails: (ctx) => {
      if (!ctx.conflictingPkg) return {};
      return {
        firstCheck: `Inspect why \`${ctx.conflictingPkg}\` is pinned to the version shown under \`Found:\` by running the read-only dependency tree check below before forcing any install.`,
      };
    },
    getCommand: (text) => {
      if (/ResolutionImpossible/i.test(text)) {
        return {
          label: 'Python (read-only: check broken dependency requirements)',
          command: 'python -m pip check',
          readOnly: true,
        };
      }
      const pkg = extractConflictingPkg(text);
      if (pkg) {
        return {
          label: `npm (read-only: inspect who requires ${pkg})`,
          command: `npm ls ${pkg}`,
          readOnly: true,
        };
      }
      return null;
    },
    distinguishHint:
      'Pick this when npm install / pnpm install / pip install fails with peer-dependency or version conflict errors.',
    patterns: [
      {
        regex: /ERESOLVE unable to resolve dependency tree/i,
        label: 'ERESOLVE unable to resolve dependency tree',
        weight: 102,
        distinctive: true,
        specificity: 'root-cause',
      },
      {
        regex: /npm (?:ERR!|error) code ERESOLVE/i,
        label: 'npm error code ERESOLVE',
        weight: 100,
        distinctive: true,
        specificity: 'root-cause',
      },
      {
        regex: /Could not resolve dependency:/i,
        label: 'Could not resolve dependency',
        weight: 96,
        distinctive: true,
        specificity: 'root-cause',
      },
      {
        regex: /ResolutionImpossible/i,
        label: 'pip ResolutionImpossible',
        weight: 100,
        distinctive: true,
        specificity: 'root-cause',
      },
      {
        regex: /ERR_PNPM_OUTDATED_LOCKFILE/i,
        label: 'ERR_PNPM_OUTDATED_LOCKFILE',
        weight: 99,
        distinctive: true,
        specificity: 'root-cause',
      },
    ],
  },
  {
    id: 'database-and-sql-errors',
    guideSlug: 'database-and-sql-errors',
    guideTitle: 'Database & SQL Errors (ECONNREFUSED, relation does not exist, SSL)',
    guideUrl: '/stuck/database-and-sql-errors#first-thing-to-check',
    plainMeaning:
      'Your app either cannot reach PostgreSQL/MySQL (database stopped, wrong DATABASE_URL, or missing SSL) or queried a table/column that has not been created by migrations yet.',
    firstCheck:
      'Verify DATABASE_URL is loaded (never print the password), confirm the database service is running, and check whether your migrations were applied.',
    whatToDoNext:
      'If the table is missing (`relation ... does not exist`), apply your pending migrations and check the schema name (`public`). If connection was refused on port 5432, start PostgreSQL or verify the host/port and SSL mode.',
    howToVerify:
      'Re-run your query or `psql "$DATABASE_URL" -c "SELECT 1;"` and confirm rows return cleanly with zero connection or relation errors.',
    getCommand: (text) =>
      /relation .* does not exist/i.test(text)
        ? { label: 'PostgreSQL (read-only: list existing tables)', command: 'psql "$DATABASE_URL" -c "\\dt"', readOnly: true }
        : null,
    distinguishHint:
      'Pick this for PostgreSQL/MySQL errors (port 5432, relation does not exist, SSL required, GROUP BY, or foreign key violations).',
    patterns: [
      {
        regex: /ECONNREFUSED\s+(?:127\.0\.0\.1|::1|localhost):5432/i,
        label: 'ECONNREFUSED on PostgreSQL port 5432',
        weight: 102,
        distinctive: true,
        specificity: 'root-cause',
      },
      {
        regex: /relation ["'`][^"'`\n]{1,60}["'`] does not exist/i,
        label: 'relation does not exist',
        weight: 100,
        distinctive: true,
        specificity: 'root-cause',
      },
      {
        regex: /password authentication failed for user/i,
        label: 'password authentication failed',
        weight: 98,
        distinctive: true,
        specificity: 'root-cause',
      },
      {
        regex: /no pg_hba\.conf entry|SSL connection is required/i,
        label: 'PostgreSQL SSL / pg_hba.conf error',
        weight: 99,
        distinctive: true,
        specificity: 'root-cause',
      },
      {
        regex: /must appear in the GROUP BY clause/i,
        label: 'must appear in the GROUP BY clause',
        weight: 99,
        distinctive: true,
        specificity: 'root-cause',
      },
      {
        regex: /violates foreign key constraint/i,
        label: 'violates foreign key constraint',
        weight: 98,
        distinctive: true,
        specificity: 'root-cause',
      },
    ],
  },
  {
    id: 'api-and-auth-errors',
    guideSlug: 'api-and-auth-errors',
    guideTitle: 'API & Authentication Errors (401, 403, 422, 500 & Expired JWT)',
    guideUrl: '/stuck/api-and-auth-errors#first-thing-to-check',
    plainMeaning:
      'The API rejected your request because credentials are missing/expired (401), permissions were denied (403), request data failed validation (422), or fetch() received an HTML page instead of JSON.',
    firstCheck:
      'Open DevTools → Network, click the failing request, and inspect Status, Request URL, Headers (Authorization/Cookie/Content-Type), and Response body.',
    whatToDoNext:
      'If Response starts with `<!DOCTYPE html>`, fix the API URL or server error that returned HTML instead of JSON. If 401/expired JWT, refresh the session or check the auth header. If 422, match the request payload field names and types to the API validation schema.',
    howToVerify:
      'Repeat the request in DevTools → Network and confirm it returns a 2xx status with the expected JSON response body.',
    distinguishHint:
      'Pick this for HTTP 401/403/422 API auth responses, expired JWTs, or Unexpected token "<" JSON parse errors.',
    patterns: [
      {
        regex: /Unexpected token ['"`]?<['"`]?.*(?:not valid JSON|in JSON)/i,
        label: 'Unexpected token "<" is not valid JSON',
        weight: 100,
        distinctive: true,
        specificity: 'root-cause',
      },
      {
        regex: /\b401 Unauthorized\b/i,
        label: '401 Unauthorized',
        weight: 94,
        distinctive: true,
        specificity: 'root-cause',
      },
      {
        regex: /\b403 Forbidden\b/i,
        label: '403 Forbidden',
        weight: 92,
        distinctive: true,
        specificity: 'root-cause',
      },
      {
        regex: /\b422 Unprocessable Entity\b/i,
        label: '422 Unprocessable Entity',
        weight: 96,
        distinctive: true,
        specificity: 'root-cause',
      },
      {
        regex: /\bjwt expired\b/i,
        label: 'jwt expired',
        weight: 98,
        distinctive: true,
        specificity: 'root-cause',
      },
    ],
  },
  {
    id: 'react-ts-nextjs-errors',
    guideSlug: 'react-ts-nextjs-errors',
    guideTitle: 'React, TypeScript & Next.js Errors (Hydration, Types & Client/Server)',
    guideUrl: '/stuck/react-ts-nextjs-errors#first-thing-to-check',
    plainMeaning:
      'React detected a server-vs-client HTML hydration mismatch, a hook was called inside a Server Component without "use client", or TypeScript flagged a possibly-undefined or missing property.',
    firstCheck:
      'Read the exact component name and file:line in the error overlay or terminal. For TypeScript errors, run `npx tsc --noEmit` to inspect every type mismatch cleanly.',
    whatToDoNext:
      'For hydration mismatches, move browser-only values (`window`, `localStorage`, `Date.now()`) into `useEffect`. For Client Component hook errors, add `"use client"` at the top of that interactive file. For `TS2532`, narrow or guard the value before accessing properties.',
    howToVerify:
      'Run `npx tsc --noEmit` (or reload the page in dev mode) and confirm zero React overlay or TypeScript compiler errors.',
    getCommand: (text) =>
      /\bTS\d{4}\b|Object is possibly ['"]undefined['"]|Property ['"][^'"]+['"] does not exist on type/i.test(text)
        ? { label: 'TypeScript (read-only type-check)', command: 'npx tsc --noEmit', readOnly: true }
        : null,
    distinguishHint:
      'Pick this when the error specifically mentions React hydration, Too many re-renders, Next.js Client Component, or TypeScript (TSxxxx) errors.',
    patterns: [
      {
        regex: /Hydration failed|Text content does not match server-rendered HTML/i,
        label: 'React hydration mismatch',
        weight: 102,
        distinctive: true,
        specificity: 'root-cause',
      },
      {
        regex: /Too many re-renders/i,
        label: 'Too many re-renders',
        weight: 100,
        distinctive: true,
        specificity: 'root-cause',
      },
      {
        regex: /only works in a Client Component/i,
        label: 'only works in a Client Component',
        weight: 100,
        distinctive: true,
        specificity: 'root-cause',
      },
      {
        regex: /TS2532|Object is possibly ['"]undefined['"]/i,
        label: "TypeScript: Object is possibly 'undefined'",
        weight: 98,
        distinctive: true,
        specificity: 'root-cause',
      },
      {
        regex: /Property ['"][^'"\n]{1,50}['"] does not exist on type/i,
        label: 'TypeScript: Property does not exist on type',
        weight: 98,
        distinctive: true,
        specificity: 'root-cause',
      },
    ],
  },
  {
    id: 'supabase-errors',
    guideSlug: 'supabase-errors',
    guideTitle: 'Supabase Errors (RLS Policy Violation, Empty Array [] & Paused DB)',
    guideUrl: '/stuck/supabase-errors#first-thing-to-check',
    plainMeaning:
      'Supabase blocked the query because Row Level Security (RLS) has no matching policy for the signed-in user, the publishable API key is wrong, or a free-tier project paused after inactivity.',
    firstCheck:
      'Check your Supabase Dashboard to confirm the project is active (not paused), and inspect whether `auth.getUser()` returns a signed-in user before running the query.',
    whatToDoNext:
      'For RLS violations, add or fix the `SELECT`/`INSERT`/`UPDATE` policy on that table so `auth.uid()` matches the row owner column (`user_id`), and make sure your insert payload sends `user_id: user.id`.',
    howToVerify:
      'Retry the signed-in action and confirm the row saves/loads cleanly while an unauthenticated or second user still cannot read or modify it.',
    distinguishHint:
      'Pick this for Supabase RLS policy violations, PostgrestError, Invalid API key, or paused Supabase projects.',
    patterns: [
      {
        regex: /new row violates row-level security policy/i,
        label: 'new row violates row-level security policy',
        weight: 102,
        distinctive: true,
        specificity: 'root-cause',
      },
      {
        regex: /violates row-level security policy/i,
        label: 'violates row-level security policy',
        weight: 100,
        distinctive: true,
        specificity: 'root-cause',
      },
      {
        regex: /permission denied for table\s+["'`]?[a-z0-9_]+["'`]?/i,
        label: 'permission denied for table',
        weight: 96,
        distinctive: true,
        specificity: 'root-cause',
      },
      {
        regex: /\bInvalid API key\b/i,
        label: 'Invalid API key',
        weight: 94,
        distinctive: true,
        specificity: 'root-cause',
      },
    ],
  },
  {
    id: 'docker-errors',
    guideSlug: 'docker-errors',
    guideTitle: 'Docker Errors (Daemon Not Running, Port Allocated & Container Localhost)',
    guideUrl: '/stuck/docker-errors#first-thing-to-check',
    plainMeaning:
      'Docker Desktop / the Docker daemon is not running yet, or another process/container already bound the host port you tried to publish.',
    firstCheck:
      'Confirm Docker Desktop or the Docker engine is running by running the read-only `docker ps` check below.',
    whatToDoNext:
      'If Docker Desktop is closed, start it and wait for the engine to report ready. If a port is already allocated, stop the conflicting container or remap the left-side host port (e.g. `-p 8081:8080`).',
    howToVerify:
      'Run `docker ps` and confirm your container appears with status `Up` and the expected port mapping.',
    getCommand: () => ({
      label: 'Docker (read-only: check running engine & containers)',
      command: 'docker ps',
      readOnly: true,
    }),
    distinguishHint:
      'Pick this when the error comes from Docker Desktop, docker compose, or Bind for 0.0.0.0 port allocation.',
    patterns: [
      {
        regex: /Cannot connect to the Docker daemon/i,
        label: 'Cannot connect to the Docker daemon',
        weight: 102,
        distinctive: true,
        specificity: 'root-cause',
      },
      {
        regex: /port is already allocated/i,
        label: 'port is already allocated',
        weight: 100,
        distinctive: true,
        specificity: 'root-cause',
      },
      {
        regex: /Bind for 0\.0\.0\.0:\d{2,5} failed/i,
        label: 'Bind for 0.0.0.0:<port> failed',
        weight: 99,
        distinctive: true,
        specificity: 'root-cause',
      },
    ],
  },
];

interface KnownErrorTerm {
  term: string;
  normalized: string;
  guideSlug: string;
  guideTitle: string;
  guideUrl: string;
  sampleQuery: string;
  clueRegex: RegExp;
  clueLabel: string;
}

const KNOWN_ERROR_TERMS: KnownErrorTerm[] = [
  {
    term: 'ModuleNotFoundError',
    normalized: 'modulenotfounderror',
    guideSlug: 'module-not-found',
    guideTitle: '"module not found" or "Cannot find module"',
    guideUrl: '/stuck/module-not-found#first-check-confirm-your-current-folder',
    sampleQuery: 'ModuleNotFoundError: No module named',
    clueRegex: /\b(python|pip|import|moduel|module|named|flask|django|requests|pandas|venv)\b/i,
    clueLabel: 'Python import / module context',
  },
  {
    term: 'ERR_MODULE_NOT_FOUND',
    normalized: 'err_module_not_found',
    guideSlug: 'module-not-found',
    guideTitle: '"module not found" or "Cannot find module"',
    guideUrl: '/stuck/module-not-found#first-check-confirm-your-current-folder',
    sampleQuery: 'Error [ERR_MODULE_NOT_FOUND]: Cannot find module',
    clueRegex: /\b(node|import|module|cannot|find|js|mjs|ts|package)\b/i,
    clueLabel: 'Node.js module import context',
  },
  {
    term: 'TypeError',
    normalized: 'typeerror',
    guideSlug: 'page-is-blank',
    guideTitle: '"the page is blank" (White Screen & JS TypeError)',
    guideUrl: '/stuck/page-is-blank#first-check',
    sampleQuery: "TypeError: Cannot read properties of undefined (reading 'map')",
    clueRegex: /\b(undefined|undefind|null|propert|proprties|reading|map|console|uncaught)\b/i,
    clueLabel: 'undefined/null property access clues',
  },
  {
    term: 'EADDRINUSE',
    normalized: 'eaddrinuse',
    guideSlug: 'localhost-wont-open',
    guideTitle: '"localhost won\'t open" or "This site can\'t be reached"',
    guideUrl: '/stuck/localhost-wont-open#first-check-verify-the-server-is-still-running-and-check-its-port',
    sampleQuery: 'Error: listen EADDRINUSE: address already in use :::3000',
    clueRegex: /\b(port|listen|localhost|address|already|in use|3000|5173|4321|8000)\b/i,
    clueLabel: 'local server port clues',
  },
  {
    term: 'ERR_CONNECTION_REFUSED',
    normalized: 'err_connection_refused',
    guideSlug: 'localhost-wont-open',
    guideTitle: '"localhost won\'t open" or "This site can\'t be reached"',
    guideUrl: '/stuck/localhost-wont-open#first-check-verify-the-server-is-still-running-and-check-its-port',
    sampleQuery: 'net::ERR_CONNECTION_REFUSED at http://localhost:3000',
    clueRegex: /\b(localhost|127\.0\.0\.1|net::|refused|connect|browser|http)\b/i,
    clueLabel: 'localhost connection clues',
  },
  {
    term: 'non-fast-forward',
    normalized: 'non-fast-forward',
    guideSlug: 'git-push-rejected',
    guideTitle: '"Git push rejected" (non-fast-forward / authentication)',
    guideUrl: '/stuck/git-push-rejected#first-check-read-the-reason-in-parentheses--do-not-force-push',
    sampleQuery: '! [rejected] main -> main (non-fast-forward)',
    clueRegex: /\b(git|push|rejected|remote|origin|main|branch|refs)\b/i,
    clueLabel: 'Git push / remote branch clues',
  },
  {
    term: 'ERESOLVE',
    normalized: 'eresolve',
    guideSlug: 'dependency-conflicts',
    guideTitle: 'Dependency Conflicts (npm ERESOLVE / pip ResolutionImpossible)',
    guideUrl: '/stuck/dependency-conflicts#first-thing-to-check',
    sampleQuery: 'npm error code ERESOLVE unable to resolve dependency tree',
    clueRegex: /\b(npm|peer|dependency|resolve|tree|install|react|package)\b/i,
    clueLabel: 'npm dependency resolution clues',
  },
  {
    term: 'ResolutionImpossible',
    normalized: 'resolutionimpossible',
    guideSlug: 'dependency-conflicts',
    guideTitle: 'Dependency Conflicts (npm ERESOLVE / pip ResolutionImpossible)',
    guideUrl: '/stuck/dependency-conflicts#first-thing-to-check',
    sampleQuery: 'ERROR: ResolutionImpossible',
    clueRegex: /\b(pip|python|requirements|install|conflict|version)\b/i,
    clueLabel: 'Python pip dependency clues',
  },
  {
    term: 'CommandNotFoundException',
    normalized: 'commandnotfoundexception',
    guideSlug: 'command-not-found',
    guideTitle: '"command not found" or "is not recognized"',
    guideUrl: '/stuck/command-not-found#first-check-15-seconds-reopen-your-terminal',
    sampleQuery: 'CommandNotFoundException',
    clueRegex: /\b(powershell|cmdlet|term|recognized|path|python|node|git)\b/i,
    clueLabel: 'PowerShell command lookup clues',
  },
  {
    term: 'Hydration failed',
    normalized: 'hydration',
    guideSlug: 'react-ts-nextjs-errors',
    guideTitle: 'React, TypeScript & Next.js Errors (Hydration, Types & Client/Server)',
    guideUrl: '/stuck/react-ts-nextjs-errors#first-thing-to-check',
    sampleQuery: 'Hydration failed because the initial UI does not match',
    clueRegex: /\b(react|next|html|server|client|failed|mismatch|render)\b/i,
    clueLabel: 'React / Next.js rendering clues',
  },
];

const COMMON_ENGLISH_NON_ERROR_TOKENS = new Set([
  'resolve',
  'resolved',
  'resolving',
  'command',
  'package',
  'module',
  'modules',
  'import',
  'imported',
  'connection',
  'refused',
  'forward',
  'invalid',
  'missing',
  'failed',
  'failure',
  'error',
  'errors',
  'denied',
  'already',
  'cannot',
  'address',
  'process',
  'warning',
  'building',
  'default',
]);

/**
 * Detects mistyped error names/codes separately from exact rule matching.
 * Uses edit distance plus nearby context clues so normal English words (like "resolve")
 * never trigger false positives.
 */
function detectDidYouMean(cleaned: string, matchedRuleIds: Set<string>): DidYouMeanSuggestion | null {
  const tokens = Array.from(cleaned.matchAll(/[A-Za-z][A-Za-z0-9_-]{5,36}/g)).map((m) => m[0]);
  if (tokens.length === 0) return null;

  let best: { candidate: KnownErrorTerm; rawToken: string; dist: number; hasClue: boolean } | null = null;

  for (const rawToken of tokens) {
    const low = rawToken.toLowerCase();
    if (COMMON_ENGLISH_NON_ERROR_TOKENS.has(low)) continue;

    for (const entry of KNOWN_ERROR_TERMS) {
      if (matchedRuleIds.has(entry.guideSlug)) continue;
      if (low === entry.normalized) continue;
      if (Math.abs(low.length - entry.normalized.length) > 2) continue;

      // For ALL-CAPS error codes (ERESOLVE, EADDRINUSE, ERR_*), require the token to look like an
      // error code (uppercase letters, underscore, or starts with 'e' like 'eresovle' / 'eaddrinues').
      const isUpperCode = entry.term === entry.term.toUpperCase() && !entry.term.includes(' ');
      if (isUpperCode && !/[A-Z_]/.test(rawToken) && !low.startsWith('e')) continue;

      const dist = damerauLevenshtein(low, entry.normalized);
      const maxAllowed = entry.normalized.length >= 10 ? 2 : 1;
      if (dist < 1 || dist > maxAllowed) continue;

      // Require either nearby domain clues OR a long unmistakable error identifier (>= 11 chars)
      const hasClue = entry.clueRegex.test(cleaned);
      if (!hasClue && entry.normalized.length < 11) continue;

      if (!best || dist < best.dist || (dist === best.dist && hasClue && !best.hasClue)) {
        best = { candidate: entry, rawToken, dist, hasClue };
      }
    }
  }

  if (!best) return null;

  // Build an editable/re-analyzable query that replaces only the mistyped token (and obvious "moduel" typo)
  let suggestedQuery = cleaned.replace(best.rawToken, best.candidate.term);
  if (best.candidate.term === 'ModuleNotFoundError') {
    suggestedQuery = suggestedQuery.replace(/\bmoduel\b/gi, 'module');
  }
  if (best.candidate.term === 'TypeError') {
    suggestedQuery = suggestedQuery
      .replace(/\bproprties\b/gi, 'properties')
      .replace(/\bundefind\b/gi, 'undefined');
  }
  // If replacing the token still wouldn't trigger an exact rule (e.g. user typed only "EADDRINUES"),
  // fall back to the clean canonical sample query for re-analysis.
  if (suggestedQuery.trim().length <= best.candidate.term.length + 2) {
    suggestedQuery = best.candidate.sampleQuery;
  }

  return {
    rawToken: best.rawToken,
    suggestedTerm: best.candidate.term,
    suggestedQuery,
    guideSlug: best.candidate.guideSlug,
    guideTitle: best.candidate.guideTitle,
    guideUrl: best.candidate.guideUrl,
    reason: best.hasClue
      ? `“${best.rawToken}” looks like a typo for ${best.candidate.term} (supported by ${best.candidate.clueLabel} in your message).`
      : `“${best.rawToken}” is one edit away from the error identifier ${best.candidate.term}.`,
  };
}

function scoreRule(
  rule: ErrorSignatureRule,
  cleaned: string,
  shellInfo: { shell: TerminalShell; source: 'log' | 'preference' }
): MatchedGuideResult | null {
  let hasDistinctive = false;
  let bestDistinctiveWeight = 0;
  let bestMatchedPhrase = '';
  let bestSpecificity: 'root-cause' | 'wrapper' = 'root-cause';
  let contextBonus = 0;

  for (const p of rule.patterns) {
    const match = cleaned.match(p.regex);
    if (!match) continue;
    const matchedText = match[0].trim();

    if (p.distinctive) {
      hasDistinctive = true;
      const spec: 'root-cause' | 'wrapper' = p.specificity === 'wrapper' ? 'wrapper' : 'root-cause';
      if (p.weight > bestDistinctiveWeight) {
        bestDistinctiveWeight = p.weight;
        bestMatchedPhrase = matchedText.length <= 96 ? matchedText : p.label;
        bestSpecificity = spec;
      } else {
        contextBonus += spec === 'wrapper' ? 2 : 5;
      }
    } else {
      contextBonus += p.weight;
    }
  }

  // Special case: explicit Vercel + missing environment variable wording spread across lines
  if (!hasDistinctive && rule.id === 'works-locally-fails-on-vercel') {
    const hasVercel = /\bvercel\b/i.test(cleaned);
    const hasEnv = /\b(?:environment variable|env var|\.env\.local)\b/i.test(cleaned);
    const hasMissing = /\b(?:missing|undefined|not set|not found|required)\b/i.test(cleaned);
    if (hasVercel && hasEnv && hasMissing) {
      hasDistinctive = true;
      bestDistinctiveWeight = 98;
      bestMatchedPhrase = 'Vercel missing environment variable';
      bestSpecificity = 'root-cause';
    }
  }

  if (!hasDistinctive) return null;

  // Keep wrapper-only matches strictly below concrete root-cause errors (max 84 vs 92+)
  const maxBonus = bestSpecificity === 'wrapper' ? 4 : 14;
  const totalScore =
    bestSpecificity === 'wrapper'
      ? Math.min(84, bestDistinctiveWeight + Math.min(contextBonus, maxBonus))
      : Math.min(115, bestDistinctiveWeight + Math.min(contextBonus, maxBonus));

  const evidenceLine = extractEvidenceLine(cleaned, bestMatchedPhrase);
  const ctx: EvidenceContext = {
    cleaned,
    shell: shellInfo.shell,
    shellSource: shellInfo.source,
    matchedPhrase: bestMatchedPhrase,
    evidenceLine,
    moduleTarget: extractModuleTarget(cleaned),
    importedFrom: extractImportedFrom(cleaned),
    commandName: extractCommandName(cleaned),
    envVarName: extractEnvVarName(cleaned),
    port: extractPort(cleaned),
    fileLocation: extractFileLocation(cleaned),
    undefinedProp: extractUndefinedProp(cleaned),
    gitBranch: extractGitBranch(cleaned),
    conflictingPkg: extractConflictingPkg(cleaned),
    isVercelLog: /\bvercel\b|\/vercel\/path\d+\//i.test(cleaned),
  };

  const custom = rule.buildDetails ? rule.buildDetails(ctx) : {};
  const plainMeaning = custom.plainMeaning || rule.plainMeaning;
  const firstCheck = custom.firstCheck || rule.firstCheck;
  const whatToDoNext = custom.whatToDoNext || rule.whatToDoNext;
  const howToVerify = custom.howToVerify || rule.howToVerify;
  const command = rule.getCommand ? rule.getCommand(cleaned, shellInfo.shell) : null;
  const practiceLab = rule.getPracticeLab ? rule.getPracticeLab(cleaned) : null;

  return {
    ruleId: rule.id,
    guideSlug: rule.guideSlug,
    guideTitle: rule.guideTitle,
    guideUrl: rule.guideUrl,
    matchedPhrase: bestMatchedPhrase,
    evidenceLine,
    specificity: bestSpecificity,
    firstCheck,
    whyThisMatches: {
      errorLine: evidenceLine,
      explanation: plainMeaning,
    },
    whatToDoNext,
    howToVerify,
    plainMeaning,
    command,
    practiceLab,
    distinguishHint: rule.distinguishHint,
    score: totalScore,
  };
}

/**
 * Analyzes pasted terminal or browser error text locally in memory.
 */
export function analyzePastedError(rawInput: string, options: AnalyzeErrorOptions = {}): ErrorAnalysisResult {
  const cleaned = normalizeErrorInput(rawInput);
  const shellInfo = resolveShell(cleaned, options.preferredShell);

  if (!cleaned) {
    return {
      kind: 'empty',
      matches: [],
      effectiveShell: shellInfo.shell,
      didYouMean: null,
      guidance: {
        title: 'Paste an error message first',
        message:
          'Copy the red error line from your terminal or browser Console and paste it above, or click "Try an example" to see how the matcher works.',
        missingDetailQuestion: 'What exact line printed right when the command or page failed?',
        nextLineTip: 'Tip: Remove any API keys, passwords, or private tokens before pasting.',
      },
    };
  }

  const scored: MatchedGuideResult[] = [];
  for (const rule of ERROR_SIGNATURE_RULES) {
    const res = scoreRule(rule, cleaned, shellInfo);
    if (res) scored.push(res);
  }

  // Sort concrete root causes before generic wrappers, then by descending score
  scored.sort((a, b) => {
    if (a.specificity !== b.specificity) {
      return a.specificity === 'root-cause' ? -1 : 1;
    }
    return b.score - a.score;
  });

  const matchedSlugs = new Set(scored.map((m) => m.guideSlug));
  const hasRootCauseMatch = scored.some((m) => m.specificity === 'root-cause');
  // Only show a separate "Did you mean...?" suggestion when no concrete root-cause rule matched
  const didYouMean = hasRootCauseMatch ? null : detectDidYouMean(cleaned, matchedSlugs);

  if (scored.length === 0) {
    const looksLikeBare404 = /\b404\b|not found/i.test(cleaned);
    const looksLikeStackOnly = /^\s*at\s+\S+/m.test(cleaned);

    let message =
      'That snippet is too short or does not contain a distinctive error phrase we can diagnose confidently yet.';
    let missingDetailQuestion =
      'What exact error type and message printed right above the stack trace or exit code (for example `TypeError: ...`, `ModuleNotFoundError: ...`, or the line after `Error:`)?';
    let nextLineTip =
      'Paste the single red error heading line (not just "error", "failed", or a generic exit code) so we can point to the exact first check.';

    if (looksLikeBare404) {
      message =
        'A bare "404" only means a resource was not found — it could be a broken `<script>` path, a wrong API route, a missing SPA rewrite, or a harmless favicon.';
      missingDetailQuestion =
        'What is the exact failing Request URL or request line (for example `GET /api/tasks 404` or `GET /assets/app.js 404`) from DevTools → Network?';
      nextLineTip =
        'Open DevTools → Network, click the red 404 row, and paste the Request URL plus any matching red line from the Console tab.';
    } else if (looksLikeStackOnly) {
      message =
        'You pasted stack-trace frames ("at ...") without the error title line above them.';
      missingDetailQuestion =
        'What is the single error heading line directly above the first `at ...` line (such as `TypeError: ...` or `ReferenceError: ...`)?';
      nextLineTip =
        'Scroll up 1–3 lines in your terminal or Console and include that heading line so we can match the exact cause.';
    }

    return {
      kind: 'vague',
      matches: [],
      effectiveShell: shellInfo.shell,
      didYouMean,
      guidance: {
        title: looksLikeBare404 ? 'Need one detail to diagnose this 404' : 'Need a more specific error line',
        message,
        missingDetailQuestion,
        nextLineTip,
      },
    };
  }

  const top = scored[0];
  const overlapping = scored
    .filter((item) => item.score >= 70 && top.score - item.score <= 26)
    .slice(0, 3);

  // When a stronger root-cause error outranks a generic wrapper (e.g. Cannot find module './Header'
  // above Vercel's `Command "npm run build" exited with 1`), annotate the wrapper clearly.
  if (overlapping.length > 1 && top.specificity === 'root-cause') {
    for (let i = 1; i < overlapping.length; i++) {
      if (overlapping[i].specificity === 'wrapper') {
        overlapping[i] = {
          ...overlapping[i],
          secondaryClueNote: `Secondary build wrapper: "${overlapping[i].matchedPhrase}" is the outer exit summary. Inspect #1 ("${top.matchedPhrase}") first.`,
        };
      }
    }
  }

  if (overlapping.length > 1) {
    return {
      kind: 'multiple',
      matches: overlapping,
      effectiveShell: shellInfo.shell,
      didYouMean,
    };
  }

  return {
    kind: 'match',
    matches: [top],
    effectiveShell: shellInfo.shell,
    didYouMean,
  };
}
