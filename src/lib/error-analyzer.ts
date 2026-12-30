/**
 * Pure client-side error analyzer for Dev Handbook's "Paste Your Error" panel.
 *
 * - Runs 100% locally in memory (never writes to storage, URLs, or network).
 * - Maps pasted terminal/browser errors to verified guides in `content/stuck/*.md`.
 * - Gives distinctive signatures high weight and refuses to guess on vague inputs
 *   such as bare "404", "error", "failed", or context-free stack traces.
 */

export interface ErrorPattern {
  /** Regex tested against ANSI-cleaned text */
  regex: RegExp;
  /** Short human-readable fallback label if needed */
  label: string;
  /** Weight (distinctive exact signatures: 80-100; secondary context clues: 20-45) */
  weight: number;
  /** Marks a distinctive error signature (required for a match; context-only clues cannot match alone) */
  distinctive: boolean;
}

export interface CopyableCommand {
  label: string;
  command: string;
}

export interface PracticeLabLink {
  label: string;
  url: string;
}

export interface ErrorSignatureRule {
  id: string;
  guideSlug: string;
  guideTitle: string;
  guideUrl: string;
  plainMeaning: string;
  firstCheck: string;
  /** Optional command builder — returns a command ONLY when backed by the guide */
  getCommand?: (cleanedText: string) => CopyableCommand | null;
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
  plainMeaning: string;
  firstCheck: string;
  command: CopyableCommand | null;
  practiceLab: PracticeLabLink | null;
  distinguishHint: string;
  score: number;
}

export interface ErrorAnalysisResult {
  kind: 'empty' | 'match' | 'multiple' | 'vague';
  matches: MatchedGuideResult[];
  guidance?: {
    title: string;
    message: string;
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
    id: 'js-typeerror-undefined',
    label: 'Browser JS: TypeError undefined',
    sample: `Uncaught (in promise) TypeError: Cannot read properties of undefined (reading 'map')
    at renderTasks (demo-app.js:18:27)
    at async loadTasks (demo-app.js:11:3)`,
  },
  {
    id: 'node-module-not-found',
    label: 'Node.js: ERR_MODULE_NOT_FOUND',
    sample: `Error [ERR_MODULE_NOT_FOUND]: Cannot find module '/workspace/sample-app/helpers.js' imported from /workspace/sample-app/index.js
    at finalizeResolution (node:internal/modules/esm/resolve:265:11)`,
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
 * Strips ANSI color codes, PowerShell underlines, and extra whitespace while
 * keeping multiline structure readable for regex matching.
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
  return /\b(is not recognized as the name of a cmdlet|operable program|PS [A-Z]:\\|PowerShell|CommandNotFoundException)\b/i.test(
    text
  );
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
    getCommand: (text) =>
      looksLikePowerShell(text)
        ? {
            label: 'Windows PowerShell',
            command: 'Get-Command python, py, node, git -ErrorAction SilentlyContinue',
          }
        : {
            label: 'Bash / Zsh',
            command: 'which python3 node git',
          },
    distinguishHint:
      'Pick this when the terminal itself says the command/cmdlet does not exist (before your script even starts running).',
    patterns: [
      {
        regex: /is not recognized as the name of a cmdlet/i,
        label: 'is not recognized as the name of a cmdlet',
        weight: 95,
        distinctive: true,
      },
      {
        regex: /not recognized as an internal or external command/i,
        label: 'not recognized as an internal or external command',
        weight: 95,
        distinctive: true,
      },
      {
        regex: /the term ['"`]?[^'"`\n]{1,40}['"`]? is not recognized/i,
        label: 'term is not recognized',
        weight: 90,
        distinctive: true,
      },
      {
        regex: /command not found/i,
        label: 'command not found',
        weight: 95,
        distinctive: true,
      },
      {
        regex: /CommandNotFoundException/i,
        label: 'CommandNotFoundException',
        weight: 85,
        distinctive: true,
      },
    ],
  },
  {
    id: 'module-not-found',
    guideSlug: 'module-not-found',
    guideTitle: '"module not found" or "Cannot find module"',
    guideUrl: '/stuck/module-not-found#first-check-confirm-your-current-folder',
    plainMeaning:
      'Node.js or Python cannot locate a package or local file you imported. Common causes are running from the wrong folder, missing npm/pip install, a mismatched Python virtual environment, or a typo/casing error in a relative path.',
    firstCheck:
      'Confirm your terminal is inside the project root (where package.json or your .py files live), then verify the package is installed or check the exact relative filename.',
    getCommand: (text) => {
      if (/ModuleNotFoundError|No module named/i.test(text)) {
        return { label: 'Check installed Python packages', command: 'python -m pip list' };
      }
      return { label: 'Verify your current project folder', command: 'pwd && ls' };
    },
    distinguishHint:
      'Pick this when Node.js or Python fails on an import locally; if it works locally and only breaks on Vercel, also check the Vercel guide.',
    patterns: [
      {
        regex: /ERR_MODULE_NOT_FOUND/i,
        label: 'ERR_MODULE_NOT_FOUND',
        weight: 95,
        distinctive: true,
      },
      {
        regex: /ModuleNotFoundError:\s*No module named\s+['"`]?[^\n'"`]{1,60}['"`]?/i,
        label: 'ModuleNotFoundError: No module named',
        weight: 95,
        distinctive: true,
      },
      {
        regex: /No module named\s+['"`]?[^\n'"`]{1,60}['"`]?/i,
        label: 'No module named',
        weight: 88,
        distinctive: true,
      },
      {
        regex: /Cannot find module\s+['"`]?[^\n'"`]{1,80}['"`]?/i,
        label: 'Cannot find module',
        weight: 90,
        distinctive: true,
      },
      {
        regex: /Cannot find package\s+['"`]?[^\n'"`]{1,80}['"`]?/i,
        label: 'Cannot find package',
        weight: 88,
        distinctive: true,
      },
      {
        regex: /Failed to resolve import\s+['"`]?[^\n'"`]{1,80}['"`]?/i,
        label: 'Failed to resolve import',
        weight: 84,
        distinctive: true,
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
    getCommand: (text) => {
      if (/EADDRINUSE|address already in use|port.*already in use/i.test(text)) {
        const port = extractPort(text);
        return looksLikePowerShell(text)
          ? {
              label: `Windows PowerShell (inspect port ${port})`,
              command: `Get-NetTCPConnection -LocalPort ${port} -ErrorAction SilentlyContinue | Select-Object LocalAddress, LocalPort, State, OwningProcess`,
            }
          : {
              label: `macOS / Linux Bash (inspect port ${port})`,
              command: `lsof -i :${port}`,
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
        weight: 95,
        distinctive: true,
      },
      {
        regex: /address already in use/i,
        label: 'address already in use',
        weight: 88,
        distinctive: true,
      },
      {
        regex: /ERR_CONNECTION_REFUSED/i,
        label: 'ERR_CONNECTION_REFUSED',
        weight: 92,
        distinctive: true,
      },
      {
        regex: /This site can['’]t be reached/i,
        label: "This site can't be reached",
        weight: 85,
        distinctive: true,
      },
      {
        regex: /localhost refused to connect/i,
        label: 'localhost refused to connect',
        weight: 90,
        distinctive: true,
      },
      {
        regex: /port\s+\d{2,5}\s+is already in use/i,
        label: 'port is already in use',
        weight: 88,
        distinctive: true,
      },
    ],
  },
  {
    id: 'page-is-blank',
    guideSlug: 'page-is-blank',
    guideTitle: '"the page is blank" (White Screen & JS TypeError)',
    guideUrl: '/stuck/page-is-blank#first-check',
    plainMeaning:
      'A JavaScript runtime error crashed your script because a variable or DOM element was undefined or null when your code tried to read a property or call a method (such as .map()) on it.',
    firstCheck:
      'Open DevTools → Console, click the filename and line number shown in the error (for example app.js:18), and check what value the variable actually held on the line right above it.',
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
        weight: 96,
        distinctive: true,
      },
      {
        regex: /Cannot read properties of undefined(?:\s*\(reading ['"`][^'"`]+['"`]\))?/i,
        label: 'Cannot read properties of undefined',
        weight: 92,
        distinctive: true,
      },
      {
        regex: /Cannot read propert(?:y|ies) ['"`]?[^'"`\n]{1,30}['"`]? of undefined/i,
        label: 'Cannot read property of undefined',
        weight: 90,
        distinctive: true,
      },
      {
        regex: /TypeError:\s*Cannot read properties of null(?:\s*\(reading ['"`][^'"`]+['"`]\))?/i,
        label: 'TypeError: Cannot read properties of null',
        weight: 88,
        distinctive: true,
      },
      {
        regex: /undefined is not an object/i,
        label: 'undefined is not an object',
        weight: 88,
        distinctive: true,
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
      'Read the reason in parentheses (such as non-fast-forward, fetch first, or GH006) — do NOT run git push --force. Pull remote commits safely first.',
    getCommand: (text) => {
      if (/GH006|Protected branch/i.test(text)) {
        return { label: 'Move changes to a feature branch', command: 'git switch -c feat/my-update' };
      }
      if (/Permission denied|Authentication failed|could not read Username/i.test(text)) {
        return { label: 'Check remote & GitHub CLI auth', command: 'git remote -v && gh auth status' };
      }
      return { label: 'Pull remote commits safely before pushing', command: 'git pull --rebase origin main' };
    },
    distinguishHint:
      'Pick this whenever git push prints ! [rejected], non-fast-forward, fetch first, or GH006.',
    patterns: [
      {
        regex: /\(non-fast-forward\)|non-fast-forward/i,
        label: 'non-fast-forward',
        weight: 96,
        distinctive: true,
      },
      {
        regex: /failed to push some refs/i,
        label: 'failed to push some refs',
        weight: 92,
        distinctive: true,
      },
      {
        regex: /Updates were rejected because (?:the remote contains work|the tip of your current branch is behind)/i,
        label: 'Updates were rejected because remote is ahead',
        weight: 94,
        distinctive: true,
      },
      {
        regex: /GH006:\s*Protected branch update failed/i,
        label: 'GH006: Protected branch update failed',
        weight: 95,
        distinctive: true,
      },
      {
        regex: /!\s*\[rejected\][^\n]{0,60}\(fetch first\)/i,
        label: '! [rejected] (fetch first)',
        weight: 94,
        distinctive: true,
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
      'Run the production build locally (npm run build) to reproduce strict build checks, and add every required key in Vercel Project Settings → Environment Variables before redeploying.',
    getCommand: () => ({
      label: 'Reproduce the production build locally',
      command: 'npm run build',
    }),
    getPracticeLab: (text) =>
      /\b(?:environment variable|env var|\.env\.local|PUBLIC_|NEXT_PUBLIC_|is not defined|is not set|missing)\b/i.test(text)
        ? {
            label: 'Practice in the Vercel Preview vs Production Lab →',
            url: '/stuck/debugging-lab?lab=vercel-preview-vs-production',
          }
        : null,
    distinguishHint:
      'Pick this when the failure happens during a Vercel build/deploy or mentions a missing Vercel environment variable or Linux-only case mismatch.',
    patterns: [
      {
        regex: /Missing(?: required)? environment variable(?:\s+[A-Z0-9_]{2,60})?/i,
        label: 'Missing required environment variable',
        weight: 96,
        distinctive: true,
      },
      {
        regex: /environment variable\s+['"`]?[A-Z0-9_]{2,60}['"`]?\s+(?:is not defined|is not set|is missing|must be set)/i,
        label: 'environment variable is not set',
        weight: 95,
        distinctive: true,
      },
      {
        regex: /Vercel build failed/i,
        label: 'Vercel build failed',
        weight: 90,
        distinctive: true,
      },
      {
        regex: /Command ["']npm run build["'] exited with 1/i,
        label: 'Command "npm run build" exited with 1',
        weight: 86,
        distinctive: true,
      },
      {
        regex: /\bvercel\b/i,
        label: 'Vercel deployment context',
        weight: 10,
        distinctive: false,
      },
      {
        regex: /\b(?:environment variable|env var|\.env\.local)\b/i,
        label: 'environment variable context',
        weight: 12,
        distinctive: false,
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
      'Check if your address bar starts with file:/// (serve over HTTP instead), or if you are calling a third-party secret-key API from the browser (move that request to a backend route).',
    getCommand: (text) =>
      /file:\/\//i.test(text)
        ? { label: 'Serve local folder over HTTP instead of file://', command: 'python -m http.server 8000' }
        : null,
    distinguishHint:
      'Pick this whenever the browser Console explicitly mentions CORS policy or Access-Control-Allow-Origin.',
    patterns: [
      {
        regex: /blocked by CORS policy/i,
        label: 'blocked by CORS policy',
        weight: 98,
        distinctive: true,
      },
      {
        regex: /No ['"]?Access-Control-Allow-Origin['"]? header is present/i,
        label: "No 'Access-Control-Allow-Origin' header is present",
        weight: 96,
        distinctive: true,
      },
      {
        regex: /preflight request doesn['’]t pass access control check/i,
        label: "preflight request doesn't pass access control check",
        weight: 95,
        distinctive: true,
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
      'Read the two conflicting package names and version ranges right under "Found:" and "Could not resolve dependency:" before trying --force.',
    getCommand: (text) =>
      /ResolutionImpossible/i.test(text)
        ? { label: 'Create a clean Python virtual environment', command: 'python -m venv .venv' }
        : null,
    distinguishHint:
      'Pick this when npm install / pnpm install / pip install fails with peer-dependency or version conflict errors.',
    patterns: [
      {
        regex: /ERESOLVE unable to resolve dependency tree/i,
        label: 'ERESOLVE unable to resolve dependency tree',
        weight: 98,
        distinctive: true,
      },
      {
        regex: /npm (?:ERR!|error) code ERESOLVE/i,
        label: 'npm error code ERESOLVE',
        weight: 95,
        distinctive: true,
      },
      {
        regex: /Could not resolve dependency:/i,
        label: 'Could not resolve dependency',
        weight: 90,
        distinctive: true,
      },
      {
        regex: /ResolutionImpossible/i,
        label: 'pip ResolutionImpossible',
        weight: 95,
        distinctive: true,
      },
      {
        regex: /ERR_PNPM_OUTDATED_LOCKFILE/i,
        label: 'ERR_PNPM_OUTDATED_LOCKFILE',
        weight: 94,
        distinctive: true,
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
    getCommand: (text) =>
      /relation .* does not exist/i.test(text)
        ? { label: 'List existing PostgreSQL tables', command: 'psql "$DATABASE_URL" -c "\\dt"' }
        : null,
    distinguishHint:
      'Pick this for PostgreSQL/MySQL errors (port 5432, relation does not exist, SSL required, GROUP BY, or foreign key violations).',
    patterns: [
      {
        regex: /ECONNREFUSED\s+(?:127\.0\.0\.1|::1|localhost):5432/i,
        label: 'ECONNREFUSED on PostgreSQL port 5432',
        weight: 98,
        distinctive: true,
      },
      {
        regex: /relation ["'`][^"'`\n]{1,60}["'`] does not exist/i,
        label: 'relation does not exist',
        weight: 96,
        distinctive: true,
      },
      {
        regex: /password authentication failed for user/i,
        label: 'password authentication failed',
        weight: 94,
        distinctive: true,
      },
      {
        regex: /no pg_hba\.conf entry|SSL connection is required/i,
        label: 'PostgreSQL SSL / pg_hba.conf error',
        weight: 95,
        distinctive: true,
      },
      {
        regex: /must appear in the GROUP BY clause/i,
        label: 'must appear in the GROUP BY clause',
        weight: 95,
        distinctive: true,
      },
      {
        regex: /violates foreign key constraint/i,
        label: 'violates foreign key constraint',
        weight: 94,
        distinctive: true,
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
      'Open DevTools → Network, click the failing request, and inspect Headers (Authorization/Cookie/Content-Type), Payload, and Response.',
    distinguishHint:
      'Pick this for HTTP 401/403/422 API auth responses, expired JWTs, or Unexpected token "<" JSON parse errors.',
    patterns: [
      {
        regex: /Unexpected token ['"`]?<['"`]?.*(?:not valid JSON|in JSON)/i,
        label: 'Unexpected token "<" is not valid JSON',
        weight: 96,
        distinctive: true,
      },
      {
        regex: /\b401 Unauthorized\b/i,
        label: '401 Unauthorized',
        weight: 88,
        distinctive: true,
      },
      {
        regex: /\b403 Forbidden\b/i,
        label: '403 Forbidden',
        weight: 86,
        distinctive: true,
      },
      {
        regex: /\b422 Unprocessable Entity\b/i,
        label: '422 Unprocessable Entity',
        weight: 90,
        distinctive: true,
      },
      {
        regex: /\bjwt expired\b/i,
        label: 'jwt expired',
        weight: 92,
        distinctive: true,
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
      'Read the exact component name and line number in the error overlay or terminal. For TypeScript errors, run the compiler check to inspect all type issues together.',
    getCommand: (text) =>
      /\bTS\d{4}\b|Object is possibly ['"]undefined['"]|Property ['"][^'"]+['"] does not exist on type/i.test(text)
        ? { label: 'Run TypeScript type-checker', command: 'npx tsc --noEmit' }
        : null,
    distinguishHint:
      'Pick this when the error specifically mentions React hydration, Too many re-renders, Next.js Client Component, or TypeScript (TSxxxx) errors.',
    patterns: [
      {
        regex: /Hydration failed|Text content does not match server-rendered HTML/i,
        label: 'React hydration mismatch',
        weight: 98,
        distinctive: true,
      },
      {
        regex: /Too many re-renders/i,
        label: 'Too many re-renders',
        weight: 96,
        distinctive: true,
      },
      {
        regex: /only works in a Client Component/i,
        label: 'only works in a Client Component',
        weight: 96,
        distinctive: true,
      },
      {
        regex: /TS2532|Object is possibly ['"]undefined['"]/i,
        label: "TypeScript: Object is possibly 'undefined'",
        weight: 92,
        distinctive: true,
      },
      {
        regex: /Property ['"][^'"\n]{1,50}['"] does not exist on type/i,
        label: 'TypeScript: Property does not exist on type',
        weight: 92,
        distinctive: true,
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
      'Check your Supabase Dashboard to confirm the project is active (not paused), and verify auth.getUser() returns a signed-in user before running the query.',
    distinguishHint:
      'Pick this for Supabase RLS policy violations, PostgrestError, Invalid API key, or paused Supabase projects.',
    patterns: [
      {
        regex: /new row violates row-level security policy/i,
        label: 'new row violates row-level security policy',
        weight: 98,
        distinctive: true,
      },
      {
        regex: /violates row-level security policy/i,
        label: 'violates row-level security policy',
        weight: 95,
        distinctive: true,
      },
      {
        regex: /permission denied for table\s+["'`]?[a-z0-9_]+["'`]?/i,
        label: 'permission denied for table',
        weight: 90,
        distinctive: true,
      },
      {
        regex: /\bInvalid API key\b/i,
        label: 'Invalid API key',
        weight: 86,
        distinctive: true,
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
      'Confirm Docker Desktop or the Docker engine is running by checking docker info or docker ps.',
    getCommand: () => ({
      label: 'Check running Docker engine & containers',
      command: 'docker ps',
    }),
    distinguishHint:
      'Pick this when the error comes from Docker Desktop, docker compose, or Bind for 0.0.0.0 port allocation.',
    patterns: [
      {
        regex: /Cannot connect to the Docker daemon/i,
        label: 'Cannot connect to the Docker daemon',
        weight: 98,
        distinctive: true,
      },
      {
        regex: /port is already allocated/i,
        label: 'port is already allocated',
        weight: 96,
        distinctive: true,
      },
      {
        regex: /Bind for 0\.0\.0\.0:\d{2,5} failed/i,
        label: 'Bind for 0.0.0.0:<port> failed',
        weight: 95,
        distinctive: true,
      },
    ],
  },
];

function scoreRule(rule: ErrorSignatureRule, cleaned: string): MatchedGuideResult | null {
  let hasDistinctive = false;
  let bestDistinctiveWeight = 0;
  let bestMatchedPhrase = '';
  let contextBonus = 0;

  for (const p of rule.patterns) {
    const match = cleaned.match(p.regex);
    if (!match) continue;
    const matchedText = match[0].trim();

    if (p.distinctive) {
      hasDistinctive = true;
      if (p.weight > bestDistinctiveWeight) {
        bestDistinctiveWeight = p.weight;
        bestMatchedPhrase = matchedText.length <= 96 ? matchedText : p.label;
      } else {
        // Small bonus for additional distinct signals in the same guide
        contextBonus += 6;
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
      bestDistinctiveWeight = 90;
      bestMatchedPhrase = 'Vercel missing environment variable';
    }
  }

  if (!hasDistinctive) return null;

  const totalScore = Math.min(115, bestDistinctiveWeight + Math.min(contextBonus, 18));
  const command = rule.getCommand ? rule.getCommand(cleaned) : null;
  const practiceLab = rule.getPracticeLab ? rule.getPracticeLab(cleaned) : null;

  return {
    ruleId: rule.id,
    guideSlug: rule.guideSlug,
    guideTitle: rule.guideTitle,
    guideUrl: rule.guideUrl,
    matchedPhrase: bestMatchedPhrase,
    plainMeaning: rule.plainMeaning,
    firstCheck: rule.firstCheck,
    command,
    practiceLab,
    distinguishHint: rule.distinguishHint,
    score: totalScore,
  };
}

/**
 * Analyzes pasted terminal or browser error text locally in memory.
 */
export function analyzePastedError(rawInput: string): ErrorAnalysisResult {
  const cleaned = normalizeErrorInput(rawInput);

  if (!cleaned) {
    return {
      kind: 'empty',
      matches: [],
      guidance: {
        title: 'Paste an error message first',
        message:
          'Copy the red error line from your terminal or browser Console and paste it above, or click "Try an example" to see how the matcher works.',
        nextLineTip: 'Tip: Remove any API keys, passwords, or private tokens before pasting.',
      },
    };
  }

  const scored: MatchedGuideResult[] = [];
  for (const rule of ERROR_SIGNATURE_RULES) {
    const res = scoreRule(rule, cleaned);
    if (res) scored.push(res);
  }

  // Sort highest score first; deterministic tie-breaker by guide order in ERROR_SIGNATURE_RULES
  scored.sort((a, b) => b.score - a.score);

  if (scored.length === 0) {
    const looksLikeBare404 = /\b404\b|not found/i.test(cleaned);
    const looksLikeStackOnly = /^\s*at\s+\S+/m.test(cleaned);

    let message =
      'That snippet is too short or does not contain a distinctive error phrase we can diagnose confidently yet.';
    let nextLineTip =
      'Copy the exact error type and message line (for example: TypeError: ..., ModuleNotFoundError: ..., or the line right after "error:") rather than just "error" or "failed".';

    if (looksLikeBare404) {
      message =
        'A generic "404" by itself can come from a missing script file, a wrong API URL, a missing route on refresh, or a harmless favicon/CSS warning.';
      nextLineTip =
        'Open DevTools → Network, click the red 404 row, and copy the exact Request URL and any red Console error line alongside it.';
    } else if (looksLikeStackOnly) {
      message =
        'You pasted stack-trace frames ("at ...") without the actual error heading above them.';
      nextLineTip =
        'Scroll up 1–3 lines in your terminal or Console and copy the error title line right above the first "at ..." line (such as TypeError: ... or Error: ...).';
    }

    return {
      kind: 'vague',
      matches: [],
      guidance: {
        title: 'Need a more specific error line',
        message,
        nextLineTip,
      },
    };
  }

  const top = scored[0];
  const overlapping = scored.filter((item) => item.score >= 70 && top.score - item.score <= 24).slice(0, 3);

  if (overlapping.length > 1) {
    return {
      kind: 'multiple',
      matches: overlapping,
    };
  }

  return {
    kind: 'match',
    matches: [top],
  };
}
