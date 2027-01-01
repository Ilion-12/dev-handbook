/**
 * Local browser + Node text normalizer for Prompt Coach.
 *
 * Responsibilities:
 * - Protects code blocks, inline code, URLs, file paths, CLI commands/flags,
 *   package names, env vars, technical identifiers, and quoted error messages.
 * - Preserves valid compounds ("website", "checkout", "navbar", etc.),
 *   proper names, developer terminology, and Taglish words untouched.
 * - Uses Intl.Segmenter for Unicode word boundaries and nspell (when loaded)
 *   for English spelling suggestions.
 * - Separates high-confidence auto-applied corrections (exact before -> after)
 *   from uncertain corrections offered as opt-in suggestions.
 */

export interface SpellChecker {
  correct(word: string): boolean;
  suggest(word: string): string[];
}

export type CorrectionCategory = 'typo' | 'spacing' | 'duplicate' | 'context';

export interface TextCorrection {
  id: string;
  from: string;
  to: string;
  category: CorrectionCategory;
  reason: string;
  confidence: 'applied' | 'suggestion';
}

export interface NormalizedPromptResult {
  originalText: string;
  correctedText: string;
  appliedCorrections: TextCorrection[];
  suggestedCorrections: TextCorrection[];
}

export interface NormalizeOptions {
  spellChecker?: SpellChecker | null;
  /** Optional map of suggestion IDs (or lowercase `from` words) the user explicitly accepted */
  acceptedSuggestions?: Iterable<string>;
}

/** Valid English compounds, developer terms, and UI terms that must NEVER be split or altered. */
export const PRESERVED_TECH_AND_COMPOUND_WORDS = new Set([
  // Valid compounds explicitly required to stay intact
  'website', 'websites', 'webpage', 'webpages', 'webapp', 'webapps',
  'checkout', 'checkouts', 'homepage', 'homepages', 'navbar', 'navbars',
  'sidebar', 'sidebars', 'dropdown', 'dropdowns', 'toolbar', 'toolbars',
  'topbar', 'footer', 'header', 'headers', 'login', 'logins', 'logout',
  'signup', 'signups', 'signin', 'signout', 'username', 'usernames',
  'password', 'passwords', 'passcode', 'dashboard', 'dashboards',
  'codebase', 'database', 'databases', 'dataset', 'datasets', 'datatype',
  'frontend', 'backend', 'fullstack', 'workflow', 'workflows', 'workspace',
  'stylesheet', 'stylesheets', 'spreadsheet', 'spreadsheets', 'keystore',
  'endpoint', 'endpoints', 'webhook', 'webhooks', 'middleware', 'localhost',
  'autofill', 'autocomplete', 'autosave', 'darkmode', 'lightmode', 'offline',
  'online', 'storefront', 'storefronts', 'marketplace', 'ecommerce',
  'backtick', 'backticks', 'checkbox', 'checkboxes', 'scrollbar', 'scrollbars',
  'tooltip', 'tooltips', 'popout', 'popover', 'breakpoint', 'breakpoints',
  'wireframe', 'roadmap', 'roadmaps', 'cheatsheet', 'cheatsheets',
  'readme', 'changelog', 'lockfile', 'monorepo', 'subagent', 'subagents',
  'bootcamp', 'sandbox', 'sandboxes', 'microvm', 'serverless', 'edge',
  'handbook', 'textbook', 'notebook', 'notebooks', 'bookmark', 'bookmarks',
  'timestamp', 'timestamps', 'filename', 'filenames', 'filepath', 'filepaths',
  'pathname', 'hostname', 'username', 'keyframe', 'keyframes', 'flexbox',
  'gridbox', 'viewbox', 'viewport', 'viewports', 'touchscreen', 'smartphone',
  'desktop', 'desktops', 'laptop', 'laptops', 'tablet', 'tablets',
  // Developer tools, stacks, acronyms, and common shorthand
  'js', 'ts', 'tsx', 'jsx', 'py', 'sql', 'nosql', 'html', 'css', 'scss',
  'sass', 'less', 'svg', 'png', 'jpg', 'jpeg', 'webp', 'pdf', 'csv', 'tsv',
  'json', 'yaml', 'yml', 'toml', 'xml', 'md', 'mdx', 'env', 'cli', 'gui',
  'api', 'apis', 'rest', 'restful', 'graphql', 'grpc', 'rpc', 'http', 'https',
  'url', 'urls', 'uri', 'dns', 'tls', 'ssl', 'ssh', 'tcp', 'udp', 'ip', 'cors',
  'csrf', 'xss', 'csp', 'jwt', 'jwts', 'oauth', 'oidc', 'sso', 'rbac', 'rls',
  'crud', 'mvp', 'v1', 'v2', 'ui', 'ux', 'a11y', 'seo', 'ssr', 'ssg', 'isr',
  'csr', 'pwa', 'spa', 'dom', 'bom', 'sdk', 'ide', 'orm', 'ci', 'cd', 'cicd',
  'pr', 'prs', 'repo', 'repos', 'dev', 'devs', 'prod', 'env', 'envs', 'vars',
  'config', 'configs', 'init', 'auth', 'unauth', 'admin', 'admins', 'app', 'apps',
  'btn', 'btns', 'nav', 'img', 'imgs', 'src', 'dist', 'dir', 'dirs', 'pkg',
  'deps', 'devdeps', 'npm', 'npx', 'pnpm', 'yarn', 'bun', 'nvm', 'pip', 'venv',
  'uv', 'poetry', 'pytest', 'unittest', 'vitest', 'jest', 'playwright', 'cypress',
  'node', 'nodejs', 'deno', 'python', 'javascript', 'typescript', 'golang',
  'rust', 'php', 'java', 'kotlin', 'swift', 'dart', 'ruby', 'rails', 'laravel',
  'react', 'reactjs', 'nextjs', 'nuxt', 'astro', 'svelte', 'sveltekit', 'vue',
  'vuejs', 'angular', 'solidjs', 'remix', 'vite', 'webpack', 'esbuild', 'rollup',
  'tailwind', 'tailwindcss', 'bootstrap', 'shadcn', 'radix', 'mui', 'chakra',
  'express', 'fastify', 'nestjs', 'hono', 'flask', 'django', 'fastapi',
  'postgres', 'postgresql', 'mysql', 'mariadb', 'sqlite', 'mongodb', 'redis',
  'supabase', 'firebase', 'firestore', 'prisma', 'drizzle', 'sequelize', 'typeorm',
  'vercel', 'netlify', 'cloudflare', 'render', 'railway', 'flyio', 'heroku', 'aws',
  'gcp', 'azure', 'docker', 'dockerfile', 'kubernetes', 'k8s', 'nginx', 'linux',
  'ubuntu', 'macos', 'powershell', 'pwsh', 'bash', 'zsh', 'git', 'github', 'gitlab',
  'stripe', 'paypal', 'paymongo', 'gcash', 'maya', 'shopify', 'woocommerce',
  'openai', 'anthropic', 'claude', 'gemini', 'chatgpt', 'copilot', 'cursor',
  'codex', 'groq', 'groqcloud', 'ollama', 'mcp', 'llm', 'llms', 'rag', 'nspell',
  'localstorage', 'sessionstorage', 'indexeddb', 'fetch', 'async', 'await',
  'regex', 'regexp', 'uuid', 'nanoid', 'cron', 'utf', 'utf8', 'ascii', 'base64',
  'px', 'rem', 'em', 'vh', 'vw', 'dvh', 'svh', 'ch', 'fr', 'ok', 'todo', 'todos',
  'fixme', 'refactor', 'refactored', 'refactoring', 'linter', 'linting', 'typecheck',
  'build', 'redeploy', 'redeploying', 'hotfix', 'rollback', 'unstage', 'unstaged',
  'rebase', 'rebasing', 'cherrypick', 'stash', 'stashing', 'merge', 'merged',
  'stdout', 'stderr', 'stdin', 'traceback', 'stacktrace', 'localhost', 'port',
  'enum', 'enums', 'tuple', 'tuples', 'dict', 'dicts', 'bool', 'int', 'float',
  'str', 'null', 'nil', 'nan', 'undefined', 'boolean', 'bigint', 'typeof',
  'instanceof', 'const', 'let', 'var', 'def', 'fn', 'func', 'args', 'kwargs',
  'params', 'param', 'props', 'prop', 'req', 'res', 'ctx', 'err', 'errs', 'msg',
  'calc', 'avg', 'min', 'max', 'sum', 'idx', 'len', 'num', 'nums', 'val', 'vals',
  'obj', 'arr', 'elem', 'el', 'els', 'cb', 'ref', 'refs', 'doc', 'docs', 'spec',
  'specs', 'demo', 'demos', 'mock', 'mocks', 'stub', 'stubs', 'fixture', 'fixtures',
]);

/** Common Tagalog / Taglish words that must be preserved untouched in mixed English/Tagalog prompts. */
export const PRESERVED_TAGLISH_WORDS = new Set([
  'po', 'opo', 'pa', 'sa', 'ko', 'mo', 'niya', 'nya', 'namin', 'natin', 'nila',
  'ako', 'ikaw', 'ka', 'siya', 'sya', 'kami', 'tayo', 'kayo', 'sila',
  'ang', 'ng', 'mga', 'na', 'ba', 'lang', 'lng', 'din', 'rin', 'naman', 'nmn',
  'kasi', 'kc', 'pero', 'pro', 'para', 'pra', 'kung', 'kng', 'kapag', 'pag',
  'hindi', 'hnd', 'di', 'wala', 'wla', 'meron', 'may', 'mayroon',
  'yung', 'ung', 'yong', 'ito', 'eto', 'yan', 'iyan', 'yun', 'iyon',
  'dito', 'dto', 'doon', 'dun', 'dyan', 'diyan', 'at', 'o', 'tapos', 'tas',
  'nag', 'mag', 'naka', 'maka', 'paki', 'pahelp', 'pafix', 'pacheck', 'patulong',
  'tulong', 'salamat', 'ty', 'pls', 'plz', 'bakit', 'bkt', 'paano', 'pano',
  'ano', 'anu', 'saan', 'san', 'kailan', 'kelan', 'sino', 'alin',
  'gumawa', 'gagawa', 'gawa', 'ayusin', 'ayos', 'maayos', 'palitan', 'dagdag',
  'dagdagan', 'magdagdag', 'tanggalin', 'alisin', 'lagyan', 'maglagay',
  'gumagana', 'gumana', 'ayaw', 'lumabas', 'lumalabas', 'nawawala', 'mali',
  'tama', 'kulang', 'sobra', 'bago', 'luma', 'dapat', 'dpat', 'gusto', 'gsto',
  'pwede', 'puwede', 'pde', 'wag', 'huwag', 'kahit', 'kht', 'talaga', 'tlga',
  'sobrang', 'medyo', 'konti', 'onti', 'lahat', 'isa', 'dalawa', 'tatlo',
  'guro', 'estudyante', 'estudante', 'klase', 'eskwela', 'paaralan', 'tindahan',
  'benta', 'presyo', 'bayad', 'listahan', 'talaan', 'pagsusuri', 'halimbawa',
  // Common Taglish prefix-attached verbs/adjectives
  'ooverlap', 'nagoverlap', 'nagooverlap', 'nagcracrash', 'nagcrash', 'nagerror',
  'nagloload', 'nagload', 'nagfail', 'nagfefail', 'nagbug', 'naglag', 'naglalag',
  'nakalogin', 'makalogin', 'maglogin', 'magregister', 'magsignup', 'nagsubmit',
  'magsubmit', 'nagfetch', 'magfetch', 'nagdeploy', 'magdeploy', 'nagpush',
  'magpush', 'nagpull', 'magpull', 'nagrun', 'magrun', 'magbuild', 'nagbuild',
  'magadd', 'nagadd', 'magfix', 'nagfix', 'magupdate', 'nagupdate', 'magdelete',
  'nagdelete', 'magsave', 'nagsave', 'nakasave', 'nakadisplay', 'magdisplay',
]);

/** High-confidence joined-word splits (explicitly excluding valid compounds like website, checkout, navbar). */
const CLEAR_JOINED_WORDS: Record<string, string> = {
  loginpage: 'login page',
  loginform: 'login form',
  loginbutton: 'login button',
  signuppage: 'signup page',
  signupform: 'signup form',
  registerpage: 'register page',
  registerform: 'register form',
  contactpage: 'contact page',
  contactform: 'contact form',
  aboutpage: 'about page',
  landingpage: 'landing page',
  productpage: 'product page',
  detailpage: 'detail page',
  cartpage: 'cart page',
  checkoutpage: 'checkout page',
  errorpage: 'error page',
  profilepage: 'profile page',
  settingspage: 'settings page',
  adminpage: 'admin page',
  admindashboard: 'admin dashboard',
  userprofile: 'user profile',
  userdashboard: 'user dashboard',
  studentdashboard: 'student dashboard',
  teacherdashboard: 'teacher dashboard',
  schoolapp: 'school app',
  attendanceapp: 'attendance app',
  attendancelist: 'attendance list',
  studentlist: 'student list',
  tasklist: 'task list',
  todolist: 'todo list',
  shoppingcart: 'shopping cart',
  searchbar: 'search bar',
  menubutton: 'menu button',
  mobilemenu: 'mobile menu',
  mobileview: 'mobile view',
  mobilelayout: 'mobile layout',
  navmenu: 'nav menu',
  exportcsv: 'export csv',
  importcsv: 'import csv',
  errormessage: 'error message',
  consoleerror: 'console error',
  builderror: 'build error',
  apirequest: 'API request',
  apiroute: 'API route',
  apikey: 'API key',
  envvar: 'env var',
  unittest: 'unit test',
  unittests: 'unit tests',
  darktheme: 'dark theme',
  lighttheme: 'light theme',
  studyplanner: 'study planner',
  expensetracker: 'expense tracker',
};

/** High-confidence developer and prompt typos (applied cleanly even before/without nspell). */
const HIGH_CONFIDENCE_TYPOS: Record<string, string> = {
  pyhton: 'python',
  pyton: 'python',
  pthyon: 'python',
  javscript: 'javascript',
  javasript: 'javascript',
  javascrpt: 'javascript',
  typscript: 'typescript',
  typesript: 'typescript',
  typescrpt: 'typescript',
  schol: 'school',
  shcool: 'school',
  schoool: 'school',
  atendance: 'attendance',
  attendence: 'attendance',
  attandance: 'attendance',
  attnedance: 'attendance',
  ecomerce: 'ecommerce',
  ecommerse: 'ecommerce',
  ecommerece: 'ecommerce',
  websit: 'website',
  webiste: 'website',
  wbesite: 'website',
  webstie: 'website',
  databse: 'database',
  datbase: 'database',
  databae: 'database',
  responisve: 'responsive',
  resposive: 'responsive',
  responsve: 'responsive',
  componet: 'component',
  compnent: 'component',
  componets: 'components',
  funtion: 'function',
  functon: 'function',
  fucntion: 'function',
  funciton: 'function',
  passowrd: 'password',
  pasword: 'password',
  passwrod: 'password',
  checout: 'checkout',
  checkot: 'checkout',
  chekcout: 'checkout',
  moblie: 'mobile',
  moble: 'mobile',
  mboile: 'mobile',
  navabr: 'navbar',
  nvbar: 'navbar',
  nabvar: 'navbar',
  buton: 'button',
  buttn: 'button',
  butons: 'buttons',
  overalp: 'overlap',
  overlaping: 'overlapping',
  overlappping: 'overlapping',
  overlaps: 'overlaps',
  authetication: 'authentication',
  authentcation: 'authentication',
  deploment: 'deployment',
  deployement: 'deployment',
  enviroment: 'environment',
  enviornment: 'environment',
  varible: 'variable',
  varibles: 'variables',
  undfined: 'undefined',
  undefiend: 'undefined',
  seach: 'search',
  serach: 'search',
  fliter: 'filter',
  fliters: 'filters',
  exprot: 'export',
  exprt: 'export',
  improt: 'import',
  teahcer: 'teacher',
  teahcers: 'teachers',
  teachrs: 'teachers',
  studnt: 'student',
  studnts: 'students',
  studnets: 'students',
  recieve: 'receive',
  seperate: 'separate',
  occured: 'occurred',
  refernce: 'reference',
  errror: 'error',
  erorr: 'error',
  eror: 'error',
  fialed: 'failed',
  faild: 'failed',
  wroking: 'working',
  workng: 'working',
  layuot: 'layout',
  layot: 'layout',
  cretae: 'create',
  craete: 'create',
  bulid: 'build',
  biuld: 'build',
  updtae: 'update',
  udate: 'update',
  reivew: 'review',
  reveiw: 'review',
  exaplin: 'explain',
  explian: 'explain',
  debuging: 'debugging',
  debbuging: 'debugging',
  proejct: 'project',
  porject: 'project',
  projcet: 'project',
  scirpt: 'script',
  scrpit: 'script',
  srcipt: 'script',
  logn: 'login',
  lgoin: 'login',
  singup: 'signup',
  dashbaord: 'dashboard',
  dashbord: 'dashboard',
  pagintion: 'pagination',
  validtion: 'validation',
  submision: 'submission',
  contianer: 'container',
  alignemnt: 'alignment',
  stlye: 'style',
  stlyes: 'styles',
  widht: 'width',
  heigth: 'height',
  teh: 'the',
  adn: 'and',
  wiht: 'with',
  wth: 'with',
  taht: 'that',
  thsi: 'this',
  waht: 'what',
  jsut: 'just',
  dont: "don't",
  doesnt: "doesn't",
  cant: "can't",
  wont: "won't",
  isnt: "isn't",
  arent: "aren't",
};

/** Protected span pattern: masks code, URLs, file paths, env vars, package names, and quoted errors before tokenization. */
const PROTECTED_SPAN_REGEX = new RegExp(
  [
    // Fenced code blocks
    '```[\\s\\S]*?```',
    // Inline code spans
    '`[^`\\n]+`',
    // URLs
    'https?:\\/\\/[^\\s)\'"`<>]+',
    'file:\\/\\/[^\\s)\'"`<>]+',
    // Scoped npm package names (@scope/pkg)
    '@[a-z0-9-]+\\/[a-z0-9._-]+',
    // Windows paths (C:\Users\...)
    '[A-Za-z]:\\\\[^\\s\'"`<>]+',
    // Unix/relative file paths or filenames with extensions (./Header, src/pages/Header.astro, grades.py, .env.local)
    '(?:\\.{1,2}\\/|\\/)?[\\w@.-]+\\/[\\w@.\\/-]+',
    '\\.env(?:\\.[a-z0-9_-]+)?',
    '\\b[\\w-]+\\.(?:js|mjs|cjs|ts|tsx|jsx|py|sql|astro|html|css|scss|json|md|yml|yaml|toml|sh|ps1|csv|env|txt|lock)\\b',
    // CLI flags (--no-emit, -m, --category)
    '(?:^|\\s)--?[a-zA-Z][a-zA-Z0-9-]*',
    // Function call expressions with parens (calc_avg([80, 91]), renderTasks())
    '\\b[a-zA-Z_$][\\w$]*\\([^\\n)]{0,60}\\)',
    // ALL_CAPS env vars & error codes (PUBLIC_DEMO_API_URL, ERR_MODULE_NOT_FOUND, EADDRINUSE)
    '\\b[A-Z][A-Z0-9_]{2,}\\b',
    // Quoted error/code strings containing colons, slashes, or error keywords
    '"[^"\\n]{3,120}(?:Error|Exception|not found|not recognized|undefined|null|::|\\/|\\\\)[^"\\n]*"',
    "'[^'\\n]{3,120}(?:Error|Exception|not found|not recognized|undefined|null|::|\\/|\\\\)[^'\\n]*'",
  ].join('|'),
  'g'
);

/** Match capitalization shape of original token when replacing a word. */
function preserveCase(source: string, target: string): string {
  if (!source) return target;
  if (source === source.toUpperCase() && /[A-Z]/.test(source) && source.length > 1) {
    return target.toUpperCase();
  }
  if (source[0] === source[0].toUpperCase() && source[0] !== source[0].toLowerCase()) {
    return target[0].toUpperCase() + target.slice(1);
  }
  return target;
}

/** Damerau-Levenshtein distance (treats adjacent letter swap as edit distance 1). */
export function damerauLevenshtein(a: string, b: string): number {
  const m = a.length;
  const n = b.length;
  if (m === 0) return n;
  if (n === 0) return m;
  const dp: number[][] = Array.from({ length: m + 1 }, () => new Array<number>(n + 1).fill(0));
  for (let i = 0; i <= m; i++) dp[i][0] = i;
  for (let j = 0; j <= n; j++) dp[0][j] = j;

  for (let i = 1; i <= m; i++) {
    for (let j = 1; j <= n; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      dp[i][j] = Math.min(dp[i - 1][j] + 1, dp[i][j - 1] + 1, dp[i - 1][j - 1] + cost);
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) {
        dp[i][j] = Math.min(dp[i][j], dp[i - 2][j - 2] + 1);
      }
    }
  }
  return dp[m][n];
}

function isProtectedIdentifier(token: string, indexInChunk: number, chunk: string): boolean {
  // Digits/units like 390px, 404, v1, 2026
  if (/\d/.test(token)) return true;
  // Underscores or dots or slashes inside token (snake_case, file.ext)
  if (/[_./\\:-]/.test(token)) return true;
  // camelCase or PascalCase identifier (e.g. Header, studyHours, TypeError, useEffect)
  if (/[a-z][A-Z]/.test(token)) return true;
  // Capitalized mid-sentence word -> likely a proper noun, brand, or component name
  if (/^[A-Z][a-z]+$/.test(token)) {
    const before = chunk.slice(0, indexInChunk).trimEnd();
    const atSentenceStart = before.length === 0 || /[.!?\n:]$/.test(before);
    if (!atSentenceStart) return true;
  }
  return false;
}

interface WordToken {
  text: string;
  start: number;
  end: number;
}

/** Word tokenizer powered by native Intl.Segmenter with safe regex fallback. */
export function tokenizeWords(text: string): WordToken[] {
  const tokens: WordToken[] = [];
  if (typeof Intl !== 'undefined' && typeof Intl.Segmenter === 'function') {
    const segmenter = new Intl.Segmenter('en', { granularity: 'word' });
    for (const seg of segmenter.segment(text)) {
      if (seg.isWordLike) {
        tokens.push({
          text: seg.segment,
          start: seg.index,
          end: seg.index + seg.segment.length,
        });
      }
    }
    return tokens;
  }

  for (const match of text.matchAll(/[A-Za-z0-9_'-]+/g)) {
    if (match.index === undefined) continue;
    tokens.push({
      text: match[0],
      start: match.index,
      end: match.index + match[0].length,
    });
  }
  return tokens;
}

/**
 * Checks whether an unknown lowercase word is a clean two-word concatenation
 * (e.g. `schoolapp` -> `school app`) when nspell knows both halves.
 */
function trySafeCompoundSplit(lower: string, spell?: SpellChecker | null): { split: string; highConfidence: boolean } | null {
  if (CLEAR_JOINED_WORDS[lower]) {
    return { split: CLEAR_JOINED_WORDS[lower], highConfidence: true };
  }
  if (!spell || lower.length < 7 || lower.length > 22) return null;
  if (spell.correct(lower)) return null;

  // Try splitting into two well-formed words (each >= 3 chars) where both are valid English/dev words
  const commonSecondHalves = new Set([
    'page', 'form', 'list', 'menu', 'card', 'view', 'app', 'site', 'bar', 'btn',
    'button', 'modal', 'table', 'chart', 'error', 'issue', 'script', 'file',
    'route', 'query', 'state', 'store', 'panel', 'input', 'field', 'check',
    'test', 'tests', 'layout', 'design', 'style', 'theme', 'filter', 'search',
    'export', 'import', 'login', 'signup', 'tracker', 'planner', 'manager',
  ]);

  for (let cut = 3; cut <= lower.length - 3; cut++) {
    const left = lower.slice(0, cut);
    const right = lower.slice(cut);
    if (!commonSecondHalves.has(right)) continue;
    const leftValid = PRESERVED_TECH_AND_COMPOUND_WORDS.has(left) || spell.correct(left);
    if (leftValid) {
      return { split: `${left} ${right}`, highConfidence: left.length >= 4 && right.length >= 4 };
    }
  }
  return null;
}

/**
 * Normalizes a prompt while preserving protected technical spans, valid compounds,
 * Taglish, names, and user constraints.
 */
export function normalizePromptText(rawInput: string, options: NormalizeOptions = {}): NormalizedPromptResult {
  const originalText = rawInput.trim();
  if (!originalText) {
    return {
      originalText: '',
      correctedText: '',
      appliedCorrections: [],
      suggestedCorrections: [],
    };
  }

  const spell = options.spellChecker ?? null;
  const acceptedSet = new Set(Array.from(options.acceptedSuggestions ?? [], (s) => s.toLowerCase()));

  // 1. Mask protected technical spans so code, paths, URLs, env vars, commands, and errors stay 100% untouched
  const protectedSpans: string[] = [];
  const masked = originalText.replace(PROTECTED_SPAN_REGEX, (match) => {
    const idx = protectedSpans.length;
    protectedSpans.push(match);
    return `\uE000SPAN${idx}\uE001`;
  });

  const appliedCorrections: TextCorrection[] = [];
  const suggestedCorrections: TextCorrection[] = [];
  const seenApplied = new Set<string>();
  const seenSuggested = new Set<string>();

  const pushCorrection = (c: TextCorrection) => {
    const key = `${c.from.toLowerCase()}->${c.to.toLowerCase()}`;
    if (c.confidence === 'applied') {
      if (!seenApplied.has(key)) {
        seenApplied.add(key);
        appliedCorrections.push(c);
      }
    } else if (!seenSuggested.has(key) && !seenApplied.has(key)) {
      seenSuggested.add(key);
      suggestedCorrections.push(c);
    }
  };

  // Split around masked tokens so we only inspect plain prose chunks
  const parts = masked.split(/(\uE000SPAN\d+\uE001)/g);
  const rewrittenParts = parts.map((part) => {
    if (part.startsWith('\uE000SPAN')) return part;

    // 2. Duplicate adjacent words (e.g. "the the", "to to", "a a")
    let prose = part.replace(/\b([A-Za-z]{1,20})\s+\1\b/gi, (full, word) => {
      const lower = word.toLowerCase();
      // Allow intentional Tagalog reduplication like "isa isa" or "tama tama"
      if (PRESERVED_TAGLISH_WORDS.has(lower)) return full;
      pushCorrection({
        id: `dup:${lower}`,
        from: full,
        to: word,
        category: 'duplicate',
        reason: 'Removed accidental duplicate word',
        confidence: 'applied',
      });
      return word;
    });

    // 3. Context-sensitive real-word typos ("crate a <app/site/website>" -> "create a ...")
    prose = prose.replace(
      /\b(crate)\b(?=\s+(?:a|an|me|my|the|new)\b)/gi,
      (match) => {
        const replacement = preserveCase(match, 'create');
        pushCorrection({
          id: 'ctx:crate->create',
          from: match,
          to: replacement,
          category: 'context',
          reason: 'Fixed common typo in context ("crate" -> "create")',
          confidence: 'applied',
        });
        return replacement;
      }
    );

    prose = prose.replace(
      /\b(login|signup|contact|register|search)\s+(from)\b/gi,
      (full, prefix, word) => {
        const fixed = preserveCase(word, 'form');
        pushCorrection({
          id: `ctx:${full.toLowerCase()}`,
          from: full,
          to: `${prefix} ${fixed}`,
          category: 'context',
          reason: 'Fixed swapped-letter UI term ("from" -> "form")',
          confidence: 'applied',
        });
        return `${prefix} ${fixed}`;
      }
    );

    // 4. Token-level spacing & spelling checks using Intl.Segmenter + nspell
    const tokens = tokenizeWords(prose);
    let out = '';
    let cursor = 0;

    for (const tok of tokens) {
      out += prose.slice(cursor, tok.start);
      cursor = tok.end;

      const word = tok.text;
      const lower = word.toLowerCase();

      // Skip short 1-2 letter words, preserved compounds/dev terms, Taglish, and protected identifiers
      if (
        word.length <= 2 ||
        PRESERVED_TECH_AND_COMPOUND_WORDS.has(lower) ||
        PRESERVED_TAGLISH_WORDS.has(lower) ||
        isProtectedIdentifier(word, tok.start, prose)
      ) {
        out += word;
        continue;
      }

      // 4a. High-confidence known typo table
      if (HIGH_CONFIDENCE_TYPOS[lower]) {
        const target = preserveCase(word, HIGH_CONFIDENCE_TYPOS[lower]);
        if (target !== word) {
          pushCorrection({
            id: `typo:${lower}->${HIGH_CONFIDENCE_TYPOS[lower]}`,
            from: word,
            to: target,
            category: 'typo',
            reason: 'Fixed common spelling or swapped-letter typo',
            confidence: 'applied',
          });
          out += target;
          continue;
        }
      }

      // 4b. Clearly joined words (separate missing-space pass; valid compounds already skipped above)
      const splitRes = trySafeCompoundSplit(lower, spell);
      if (splitRes) {
        const target = preserveCase(word, splitRes.split);
        const sugId = `spacing:${lower}->${splitRes.split}`;
        if (splitRes.highConfidence || acceptedSet.has(sugId) || acceptedSet.has(lower)) {
          pushCorrection({
            id: sugId,
            from: word,
            to: target,
            category: 'spacing',
            reason: 'Split joined words with a missing space',
            confidence: 'applied',
          });
          out += target;
        } else {
          pushCorrection({
            id: sugId,
            from: word,
            to: target,
            category: 'spacing',
            reason: 'Possible missing space between words',
            confidence: 'suggestion',
          });
          out += word;
        }
        continue;
      }

      // 4c. Dictionary-backed spelling check via nspell (when loaded)
      if (spell && /^[a-z]+$/i.test(word) && !spell.correct(word) && !spell.correct(lower)) {
        const candidates = spell.suggest(lower).filter((c) => !c.includes('-') && c.toLowerCase() !== lower);
        if (candidates.length > 0) {
          const top = candidates[0];
          const dist = damerauLevenshtein(lower, top.toLowerCase());
          const secondDist = candidates.length > 1 ? damerauLevenshtein(lower, candidates[1].toLowerCase()) : 99;
          const sugId = `spell:${lower}->${top.toLowerCase()}`;

          // Auto-apply ONLY when unambiguous (distance 1 & strictly closer than runner-up, or single candidate of dist 1 on >= 5-letter word)
          const isUnambiguous =
            word.length >= 5 && dist === 1 && (candidates.length === 1 || secondDist > 1);

          if (isUnambiguous || acceptedSet.has(sugId) || acceptedSet.has(lower)) {
            const target = preserveCase(word, top);
            pushCorrection({
              id: sugId,
              from: word,
              to: target,
              category: 'typo',
              reason: acceptedSet.has(sugId) || acceptedSet.has(lower)
                ? 'Applied accepted spelling suggestion'
                : 'Fixed spelling typo via local English dictionary',
              confidence: 'applied',
            });
            out += target;
          } else if (dist <= 2 && word.length >= 4) {
            const target = preserveCase(word, top);
            pushCorrection({
              id: sugId,
              from: word,
              to: target,
              category: 'typo',
              reason: `Possible typo — did you mean "${target}"?`,
              confidence: 'suggestion',
            });
            out += word;
          } else {
            out += word;
          }
          continue;
        }
      }

      out += word;
    }

    out += prose.slice(cursor);
    return out;
  });

  // 5. Restore protected spans verbatim
  const correctedText = rewrittenParts
    .join('')
    .replace(/\uE000SPAN(\d+)\uE001/g, (_, idxStr) => protectedSpans[Number(idxStr)] ?? '');

  return {
    originalText,
    correctedText,
    appliedCorrections,
    suggestedCorrections,
  };
}
