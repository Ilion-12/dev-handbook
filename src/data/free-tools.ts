export type ToolCategory =
  | 'Hosting'
  | 'Databases & Storage'
  | 'AI APIs'
  | 'Public APIs & Datasets'
  | 'Student Benefits'
  | 'Local Testing'
  | 'Developer Utilities'
  | 'Learning';

export type AccessLabel =
  | 'Free tier'
  | 'Open source'
  | 'Public API'
  | 'Student offer'
  | 'Trial or credit';

export type TriState = boolean | 'unknown';

export interface ToolFlag {
  label:
    | 'Usage limits'
    | 'Commercial use'
    | 'Expiration'
    | 'Regional'
    | 'Data handling'
    | 'Auto-renewal';
  detail: string;
}

export interface StudentClaimGuide {
  eligibility: string;
  verification: string;
  separateActivations: string;
  whenOfferEnds: string;
  philippineAvailability: string;
}

export interface FreeToolEntry {
  id: string;
  name: string;
  category: ToolCategory;
  accessLabel: AccessLabel;
  whatItDoes: string;
  smallBuild: string;
  whatsFree: string;
  mainLimitation: string;
  whoQualifies: string;
  requiresAccount: TriState;
  requiresApiKey: TriState;
  requiresPaymentMethod: TriState;
  isStudentOffer: boolean;
  flags: ToolFlag[];
  officialUrl: string;
  officialLinkLabel: string;
  checkedDate: string;
  knownExpiry?: string;
  claimGuide?: StudentClaimGuide;
  keywords: string[];
}

export const TOOL_CATEGORIES: ToolCategory[] = [
  'Hosting',
  'Databases & Storage',
  'AI APIs',
  'Public APIs & Datasets',
  'Student Benefits',
  'Local Testing',
  'Developer Utilities',
  'Learning',
];

export const FREE_TOOLS: FreeToolEntry[] = [
  // ── Hosting ─────────────────────────────────────────────────────────────
  {
    id: 'vercel-hobby',
    name: 'Vercel Hobby',
    category: 'Hosting',
    accessLabel: 'Free tier',
    whatItDoes: 'Git-connected static and full-stack web hosting with automatic preview URLs on pull requests.',
    smallBuild: 'Deploy a student portfolio or Astro/Next.js handbook site with automatic HTTPS.',
    whatsFree: '100 GB bandwidth/mo, 1M edge requests/mo, 4 hrs active function CPU, up to 200 personal projects.',
    mainLimitation: 'Personal, non-commercial projects only; exceeding monthly caps pauses the project instead of billing.',
    whoQualifies: 'Individual developers building personal, learning, or non-commercial projects.',
    requiresAccount: true,
    requiresApiKey: false,
    requiresPaymentMethod: false,
    isStudentOffer: false,
    flags: [
      { label: 'Commercial use', detail: 'Strictly non-commercial; revenue or business sites require Pro.' },
      { label: 'Usage limits', detail: 'Hard monthly caps (100 GB bandwidth, 100 deploys/day); no surprise overage bills.' },
    ],
    officialUrl: 'https://vercel.com/docs/plans/hobby',
    officialLinkLabel: 'Vercel Hobby docs',
    checkedDate: '2026-12-26',
    keywords: ['hosting', 'deploy', 'static', 'preview', 'nextjs', 'astro', 'portfolio'],
  },
  {
    id: 'cloudflare-pages',
    name: 'Cloudflare Pages',
    category: 'Hosting',
    accessLabel: 'Free tier',
    whatItDoes: 'Global static site hosting with Git previews and optional serverless Pages Functions.',
    smallBuild: 'Host a fast static portfolio, class project, or small business landing page with unlimited static traffic.',
    whatsFree: 'Unlimited static requests and bandwidth, unlimited sites, 500 builds/month, and 100k Function requests/day.',
    mainLimitation: '1 concurrent build at a time, 20,000 files per site, and 25 MiB max single asset size.',
    whoQualifies: 'Anyone, including commercial and personal projects.',
    requiresAccount: true,
    requiresApiKey: false,
    requiresPaymentMethod: false,
    isStudentOffer: false,
    flags: [
      { label: 'Commercial use', detail: 'Permitted on the Free plan.' },
      { label: 'Usage limits', detail: '500 builds/mo; Pages Functions share Workers Free quota (100k req/day, 10 ms CPU).' },
    ],
    officialUrl: 'https://developers.cloudflare.com/pages/platform/limits/',
    officialLinkLabel: 'Cloudflare Pages limits',
    checkedDate: '2026-12-26',
    keywords: ['hosting', 'static', 'cdn', 'bandwidth', 'commercial', 'deploy'],
  },
  {
    id: 'github-pages',
    name: 'GitHub Pages',
    category: 'Hosting',
    accessLabel: 'Free tier',
    whatItDoes: 'Static website hosting served directly from a GitHub repository branch or GitHub Actions workflow.',
    smallBuild: 'Publish a plain HTML/CSS student portfolio or project documentation site at username.github.io.',
    whatsFree: 'Free static hosting for public repositories (private repos supported with GitHub Pro or Student Pack).',
    mainLimitation: 'Static files only (no backend server); 1 GB published size limit and 100 GB/month soft bandwidth cap.',
    whoQualifies: 'Any GitHub user for personal, open-source, or educational sites.',
    requiresAccount: true,
    requiresApiKey: false,
    requiresPaymentMethod: false,
    isStudentOffer: false,
    flags: [
      { label: 'Commercial use', detail: 'Not permitted for online businesses, e-commerce, or commercial SaaS.' },
      { label: 'Usage limits', detail: '1 GB site size, 100 GB/mo soft bandwidth, 10 builds/hr (unless using custom Actions).' },
    ],
    officialUrl: 'https://docs.github.com/en/pages/getting-started-with-github-pages/github-pages-limits',
    officialLinkLabel: 'GitHub Pages limits',
    checkedDate: '2026-12-26',
    keywords: ['hosting', 'github', 'static', 'html', 'portfolio', 'docs'],
  },

  // ── Databases & Storage ─────────────────────────────────────────────────
  {
    id: 'supabase-free',
    name: 'Supabase Free',
    category: 'Databases & Storage',
    accessLabel: 'Free tier',
    whatItDoes: 'Hosted PostgreSQL database with built-in Auth, instant REST APIs, Row-Level Security, and file storage.',
    smallBuild: 'Build a multi-user study tracker or club directory with login and a real Postgres database.',
    whatsFree: '2 active projects, 500 MB Postgres storage, 50,000 monthly active auth users, 1 GB file storage, 5 GB egress.',
    mainLimitation: 'Free projects automatically pause after 7 days of inactivity and include no automated daily backups.',
    whoQualifies: 'Anyone prototyping, learning, or running small apps within free quotas.',
    requiresAccount: true,
    requiresApiKey: true,
    requiresPaymentMethod: false,
    isStudentOffer: false,
    flags: [
      { label: 'Usage limits', detail: 'Projects pause after 7 days without activity (manual resume in dashboard); max 2 active projects.' },
      { label: 'Data handling', detail: 'No automated backups on Free tier — export important schemas and data with pg_dump.' },
    ],
    officialUrl: 'https://supabase.com/pricing',
    officialLinkLabel: 'Supabase pricing & limits',
    checkedDate: '2026-12-26',
    keywords: ['database', 'postgres', 'postgresql', 'auth', 'storage', 'backend', 'sql'],
  },
  {
    id: 'neon-free',
    name: 'Neon Free',
    category: 'Databases & Storage',
    accessLabel: 'Free tier',
    whatItDoes: 'Serverless PostgreSQL with instant database branches (copy-on-write) for testing schema changes safely.',
    smallBuild: 'Connect a Next.js or Python backend to a real Postgres database with separate preview branches.',
    whatsFree: '100 CU-hours compute/project/mo, 1 GB storage/project, 5 GB egress/mo, up to 10 branches per project.',
    mainLimitation: 'Compute scales to zero after 5 minutes of inactivity (causing a brief cold start on the next query).',
    whoQualifies: 'Anyone; no credit card required on the Free plan.',
    requiresAccount: true,
    requiresApiKey: false,
    requiresPaymentMethod: false,
    isStudentOffer: false,
    flags: [
      { label: 'Usage limits', detail: '100 CU-hrs/mo and 1 GB storage per project; writes pause if storage cap is reached.' },
    ],
    officialUrl: 'https://neon.com/docs/introduction/plans',
    officialLinkLabel: 'Neon plans docs',
    checkedDate: '2026-12-26',
    keywords: ['database', 'postgres', 'serverless', 'branching', 'sql'],
  },
  {
    id: 'pglite',
    name: 'PGlite (ElectricSQL)',
    category: 'Databases & Storage',
    accessLabel: 'Open source',
    whatItDoes: 'A full PostgreSQL engine compiled to WebAssembly that runs directly inside the browser or Node.js.',
    smallBuild: 'Practice real SQL queries, migrations, and Postgres unit tests with zero Docker or cloud setup.',
    whatsFree: '100% open source (Apache 2.0) — run in-memory or persisted to IndexedDB / local filesystem.',
    mainLimitation: 'Single-client embedded database; cannot serve shared multi-user production traffic across devices.',
    whoQualifies: 'Everyone (personal, educational, and commercial use under Apache 2.0).',
    requiresAccount: false,
    requiresApiKey: false,
    requiresPaymentMethod: false,
    isStudentOffer: false,
    flags: [
      { label: 'Commercial use', detail: 'Permitted under Apache 2.0 license.' },
      { label: 'Data handling', detail: 'Runs entirely locally in your browser or Node process; no data leaves your machine.' },
    ],
    officialUrl: 'https://pglite.dev/',
    officialLinkLabel: 'PGlite docs',
    checkedDate: '2026-12-26',
    keywords: ['postgres', 'wasm', 'local', 'sql', 'offline', 'indexeddb', 'testing'],
  },
  {
    id: 'cloudflare-r2',
    name: 'Cloudflare R2 Storage',
    category: 'Databases & Storage',
    accessLabel: 'Free tier',
    whatItDoes: 'S3-compatible object storage for images, PDFs, and user uploads with zero egress bandwidth fees.',
    smallBuild: 'Store portfolio screenshots or student project file uploads without paying per-GB download fees.',
    whatsFree: '10 GB storage/month, 1M Class A writes/month, and 10M Class B reads/month every month.',
    mainLimitation: 'Requires a valid payment method on file to activate; usage above free limits is billed automatically.',
    whoQualifies: 'Developers with a Cloudflare account and a valid payment method.',
    requiresAccount: true,
    requiresApiKey: true,
    requiresPaymentMethod: true,
    isStudentOffer: false,
    flags: [
      { label: 'Usage limits', detail: 'No hard cutoff at 10 GB — overages are billed usage-based once enabled.' },
      { label: 'Commercial use', detail: 'Permitted.' },
    ],
    officialUrl: 'https://developers.cloudflare.com/r2/pricing/',
    officialLinkLabel: 'Cloudflare R2 pricing',
    checkedDate: '2026-12-26',
    keywords: ['storage', 's3', 'uploads', 'images', 'files', 'object storage'],
  },

  // ── AI APIs ─────────────────────────────────────────────────────────────
  {
    id: 'gemini-api',
    name: 'Gemini API (Google AI Studio)',
    category: 'AI APIs',
    accessLabel: 'Free tier',
    whatItDoes: 'Developer REST and SDK API for text, structured JSON, vision, and multimodal models from Google.',
    smallBuild: 'Build a server-side flashcard generator or text summarizer using sample study notes.',
    whatsFree: 'Free prototyping tier on select Flash models with per-project RPM, TPM, and daily RPD quotas (no card required).',
    mainLimitation: 'Strict free rate limits and free-tier inputs/outputs may be used by Google to improve models.',
    whoQualifies: 'Developers in supported regions via Google AI Studio (separate from Gemini consumer/student subscriptions).',
    requiresAccount: true,
    requiresApiKey: true,
    requiresPaymentMethod: false,
    isStudentOffer: false,
    flags: [
      { label: 'Data handling', detail: 'Free Tier prompts may be reviewed by humans and used to train models — use sample data only, never secrets or private user data.' },
      { label: 'Usage limits', detail: 'Per-project RPM/TPM/RPD quotas vary by model and reset daily (Pacific Time). Billing is separate from Gemini consumer plans.' },
      { label: 'Regional', detail: 'Free tier availability and data-use rules vary by region (e.g., EEA/UK restrictions).' },
    ],
    officialUrl: 'https://ai.google.dev/gemini-api/docs/pricing',
    officialLinkLabel: 'Gemini API pricing & terms',
    checkedDate: '2026-12-26',
    keywords: ['ai', 'llm', 'gemini', 'google ai studio', 'api', 'multimodal', 'json'],
  },
  {
    id: 'groqcloud',
    name: 'GroqCloud',
    category: 'AI APIs',
    accessLabel: 'Free tier',
    whatItDoes: 'Low-latency OpenAI-compatible inference API hosting open-weight models for fast prototyping.',
    smallBuild: 'Create a fast server-side CLI helper that classifies CSV expense descriptions into categories.',
    whatsFree: 'Free tier with no credit card required; per-organization RPM, RPD, and daily token quotas.',
    mainLimitation: 'Rate limits apply per organization (not per key) and vary by model; production volume needs pay-as-you-go.',
    whoQualifies: 'Anyone with a GroqCloud account.',
    requiresAccount: true,
    requiresApiKey: true,
    requiresPaymentMethod: false,
    isStudentOffer: false,
    flags: [
      { label: 'Usage limits', detail: 'Model-dependent RPM/RPD/TPD caps shared across all keys in your org; check live limits in Console.' },
      { label: 'Data handling', detail: 'Check official privacy/data retention settings before sending sensitive data; use sample data when learning.' },
    ],
    officialUrl: 'https://console.groq.com/docs/rate-limits',
    officialLinkLabel: 'GroqCloud rate limits',
    checkedDate: '2026-12-26',
    keywords: ['ai', 'llm', 'groq', 'inference', 'openai compatible', 'api'],
  },

  // ── Public APIs & Datasets ──────────────────────────────────────────────
  {
    id: 'psgc-api',
    name: 'PSA Philippine Standard Geographic Code (PSGC) API',
    category: 'Public APIs & Datasets',
    accessLabel: 'Public API',
    whatItDoes: 'Clean public JSON REST API serving official PSA Philippine regions, provinces, cities, municipalities, and barangays.',
    smallBuild: 'Build a Philippine address picker (Region → Province → City/Municipality) with zero API keys.',
    whatsFree: 'Public REST v2 endpoints at https://psgc.cloud/api/v2/ with no signup, API key, or billing.',
    mainLimitation: 'Community-hosted public API (not an official PSA SLA server) — cache static geographic lists for production apps.',
    whoQualifies: 'Everyone, especially Philippine students and developers building local apps.',
    requiresAccount: false,
    requiresApiKey: false,
    requiresPaymentMethod: false,
    isStudentOffer: false,
    flags: [
      { label: 'Regional', detail: 'Covers official Philippine administrative divisions (PSGC codes).' },
      { label: 'Usage limits', detail: 'Be polite with request volume; avoid hammering endpoints on every keystroke.' },
    ],
    officialUrl: 'https://psgc.cloud/',
    officialLinkLabel: 'PSGC Cloud API docs',
    checkedDate: '2026-12-26',
    keywords: ['philippines', 'psgc', 'psa', 'barangay', 'province', 'region', 'public api', 'json'],
  },
  {
    id: 'open-meteo',
    name: 'Open-Meteo Weather API',
    category: 'Public APIs & Datasets',
    accessLabel: 'Public API',
    whatItDoes: 'Open-source weather forecast, historical weather, and air-quality JSON API using latitude/longitude.',
    smallBuild: 'Build a campus weather dashboard for Manila, Cebu, or Davao showing hourly rain probability.',
    whatsFree: 'Up to 10,000 API calls/day, 5,000/hour, and 600/minute with zero API key or registration.',
    mainLimitation: 'Strictly non-commercial on the free tier; CC BY 4.0 attribution required.',
    whoQualifies: 'Personal projects, students, educators, and non-commercial research.',
    requiresAccount: false,
    requiresApiKey: false,
    requiresPaymentMethod: false,
    isStudentOffer: false,
    flags: [
      { label: 'Commercial use', detail: 'Non-commercial only on the free endpoint; paid subscription required for commercial/ad-supported apps.' },
      { label: 'Usage limits', detail: '10,000 calls/day; requests with many variables or long date ranges count as fractional multiple calls.' },
    ],
    officialUrl: 'https://open-meteo.com/en/terms',
    officialLinkLabel: 'Open-Meteo terms & docs',
    checkedDate: '2026-12-26',
    keywords: ['weather', 'forecast', 'public api', 'json', 'fetch', 'no api key'],
  },
  {
    id: 'jsonplaceholder',
    name: 'JSONPlaceholder',
    category: 'Public APIs & Datasets',
    accessLabel: 'Public API',
    whatItDoes: 'Reliable fake REST API (/posts, /users, /todos, /comments) for practicing HTTP methods and UI states.',
    smallBuild: 'Practice fetch(), loading spinners, error handling, and pagination without building a backend.',
    whatsFree: 'Unlimited educational prototyping with GET, POST, PUT, PATCH, and DELETE endpoints.',
    mainLimitation: 'Write requests (POST, PATCH, DELETE) return realistic JSON responses but never actually persist changes.',
    whoQualifies: 'Everyone.',
    requiresAccount: false,
    requiresApiKey: false,
    requiresPaymentMethod: false,
    isStudentOffer: false,
    flags: [
      { label: 'Data handling', detail: 'Public dummy dataset only — never send real user credentials or personal data.' },
    ],
    officialUrl: 'https://jsonplaceholder.typicode.com/',
    officialLinkLabel: 'JSONPlaceholder guide',
    checkedDate: '2026-12-26',
    keywords: ['mock', 'fake api', 'rest', 'json', 'fetch', 'jsonplaceholder', 'practice'],
  },
  {
    id: 'open-library-api',
    name: 'Open Library API',
    category: 'Public APIs & Datasets',
    accessLabel: 'Public API',
    whatItDoes: 'Public book catalog, author metadata, ISBN lookup, and book cover API run by the Internet Archive.',
    smallBuild: 'Build a student reading-list tracker that auto-fills book titles, authors, and covers from a search query.',
    whatsFree: 'Free JSON search and cover endpoints with no registration or API key.',
    mainLimitation: 'Community-funded nonprofit service — include a descriptive User-Agent header and throttle bulk scripts.',
    whoQualifies: 'Everyone.',
    requiresAccount: false,
    requiresApiKey: false,
    requiresPaymentMethod: false,
    isStudentOffer: false,
    flags: [
      { label: 'Usage limits', detail: 'Respect rate limits and cache lookups instead of querying on every render.' },
    ],
    officialUrl: 'https://openlibrary.org/developers/api',
    officialLinkLabel: 'Open Library API docs',
    checkedDate: '2026-12-26',
    keywords: ['books', 'isbn', 'library', 'public api', 'json', 'fetch'],
  },
  {
    id: 'our-world-in-data',
    name: 'Our World in Data (CSV & JSON Datasets)',
    category: 'Public APIs & Datasets',
    accessLabel: 'Public API',
    whatItDoes: 'Clean, well-documented global and country-level datasets (energy, health, demographics, Philippines data) as CSV/JSON.',
    smallBuild: 'Feed a real CSV dataset into a Python analysis script or build an interactive chart portfolio project.',
    whatsFree: 'Direct CSV/JSON downloads and GitHub data repositories with zero account or API key.',
    mainLimitation: 'Must preserve CC BY attribution (and check any cited third-party source notices on specific charts).',
    whoQualifies: 'Everyone (including commercial reuse with attribution under CC BY).',
    requiresAccount: false,
    requiresApiKey: false,
    requiresPaymentMethod: false,
    isStudentOffer: false,
    flags: [
      { label: 'Commercial use', detail: 'Permitted under CC BY 4.0 with attribution (verify any third-party source exceptions).' },
    ],
    officialUrl: 'https://ourworldindata.org/faqs',
    officialLinkLabel: 'OWID data & license FAQ',
    checkedDate: '2026-12-26',
    keywords: ['dataset', 'csv', 'json', 'python', 'data analysis', 'charts', 'open data'],
  },

  // ── Student Benefits ────────────────────────────────────────────────────
  {
    id: 'github-student-pack',
    name: 'GitHub Student Developer Pack',
    category: 'Student Benefits',
    accessLabel: 'Student offer',
    whatItDoes: 'Verified student bundle unlocking GitHub Pro, GitHub Copilot student benefits, domains, cloud credits, and partner tools.',
    smallBuild: 'Host private GitHub Pages sites, claim a student domain, and unlock JetBrains or cloud starter perks.',
    whatsFree: 'GitHub Pro features plus dozens of partner developer offers for verified students.',
    mainLimitation: 'Expires after 2 years (requires re-verification), and each third-party partner must be activated separately.',
    whoQualifies: 'Verified students aged 13+ enrolled in a degree- or diploma-granting school (available in the Philippines).',
    requiresAccount: true,
    requiresApiKey: false,
    requiresPaymentMethod: false,
    isStudentOffer: true,
    flags: [
      { label: 'Expiration', detail: 'GitHub student status lasts 2 years before revalidation; partner offers have independent expiry timelines.' },
      { label: 'Regional', detail: 'Available in the Philippines with valid school email or dated proof of enrollment (ID/schedule/transcript).' },
      { label: 'Commercial use', detail: 'Partner licenses (such as JetBrains) are typically non-commercial/educational only.' },
    ],
    officialUrl: 'https://education.github.com/pack',
    officialLinkLabel: 'GitHub Education Pack',
    checkedDate: '2026-12-26',
    claimGuide: {
      eligibility: 'Enrolled student (high school, college, university, or diploma program) aged 13+ with a personal GitHub account.',
      verification: 'Add your school email to GitHub and upload clear, dated proof of current enrollment (school ID, registration form, or transcript) via GitHub Education.',
      separateActivations: 'Approval only unlocks the Pack dashboard — you must claim each partner tool (domains, cloud credits, IDEs) individually under that partner’s terms.',
      whenOfferEnds: 'GitHub Pro reverts to GitHub Free after 2 years unless you revalidate while still enrolled; check partner billing settings before any 1-year free domain or cloud trial renews.',
      philippineAvailability: 'Confirmed available for Philippine universities and schools (.edu.ph emails or dated school enrollment documents accepted).',
    },
    keywords: ['student', 'github', 'pack', 'copilot', 'domains', 'philippines', 'education'],
  },
  {
    id: 'jetbrains-student-pack',
    name: 'JetBrains Student Pack',
    category: 'Student Benefits',
    accessLabel: 'Student offer',
    whatItDoes: 'Full professional desktop IDEs including WebStorm, PyCharm Professional, IntelliJ IDEA Ultimate, and DataGrip.',
    smallBuild: 'Use built-in visual debugging, refactoring, and SQL tools while building Python, Java, or TypeScript projects.',
    whatsFree: 'All JetBrains All Products Pack IDEs free for 1 year at a time while enrolled.',
    mainLimitation: 'Strictly non-commercial educational use; must be manually renewed every 12 months.',
    whoQualifies: 'Accredited degree/diploma students (verifiable via school email, ISIC, official document, or GitHub Student Pack).',
    requiresAccount: true,
    requiresApiKey: false,
    requiresPaymentMethod: false,
    isStudentOffer: true,
    flags: [
      { label: 'Expiration', detail: 'Expires every 12 months; JetBrains emails a renewal link ~2 weeks prior.' },
      { label: 'Commercial use', detail: 'Strictly educational and non-commercial use only.' },
    ],
    officialUrl: 'https://www.jetbrains.com/community/education/#students',
    officialLinkLabel: 'JetBrains Student Pack',
    checkedDate: '2026-12-26',
    claimGuide: {
      eligibility: 'Students in accredited degree or diploma programs lasting 1 year or longer.',
      verification: 'Verify with your official school email, ISIC card, enrollment document, or by linking an active GitHub Student Developer Pack account.',
      separateActivations: 'Even if verified through GitHub Education, you must create/sign in to a JetBrains Account and activate your license inside JetBrains Toolbox or the IDE.',
      whenOfferEnds: 'License stops activating commercial-tier features after 12 months with zero automatic charge; graduates can receive a graduation discount if they choose to buy later.',
      philippineAvailability: 'Available in the Philippines via .edu.ph verification, official enrollment proof, or GitHub Student Pack.',
    },
    keywords: ['student', 'jetbrains', 'ide', 'pycharm', 'webstorm', 'intellij', 'datagrip'],
  },
  {
    id: 'google-ai-student-offer',
    name: 'Google AI / Gemini Student Offer (Consumer Subscription)',
    category: 'Student Benefits',
    accessLabel: 'Student offer',
    whatItDoes: 'Regional student subscription promotions for the Gemini consumer app and Google One storage (separate from Gemini API billing).',
    smallBuild: 'Use Gemini study guides and NotebookLM for coursework — while keeping API coding on Gemini API Free Tier.',
    whatsFree: 'Standard Gemini at gemini.google.com is free for everyone; promotional student plans vary by country and window.',
    mainLimitation: 'Official gemini.google/ph/students/ states the previous PH student offer ended December 9, 2025; active regional promos require a payment method and auto-renew.',
    whoQualifies: 'Check official terms — regional availability and active redemption windows change.',
    requiresAccount: true,
    requiresApiKey: false,
    requiresPaymentMethod: 'unknown',
    isStudentOffer: true,
    knownExpiry: '2025-12-09 (previous PH promo ended; check official page for current regional offers)',
    flags: [
      { label: 'Regional', detail: 'Official gemini.google/ph/students/ states the previous student offer ended Dec 9, 2025 and is no longer available in the Philippines. Check official terms.' },
      { label: 'Auto-renewal', detail: 'Where regional student trials are active, Google typically requires a payment method and auto-renews unless cancelled before trial end.' },
      { label: 'Usage limits', detail: 'Consumer Gemini subscription is completely separate from Gemini API developer billing in Google AI Studio.' },
    ],
    officialUrl: 'https://gemini.google/ph/students/',
    officialLinkLabel: 'Official Gemini PH Students page',
    checkedDate: '2026-12-26',
    claimGuide: {
      eligibility: 'Check official terms at gemini.google/students/ for your country; typically 18+ enrolled higher-education students when a regional promo is active.',
      verification: 'When a student promotion is open in your region, verification is handled via SheerID with your personal Google Account.',
      separateActivations: 'A Gemini consumer/student subscription does NOT grant paid Gemini API credits — developer API keys are managed separately at ai.google.dev.',
      whenOfferEnds: 'Check official terms: promotional trials auto-renew at standard monthly pricing unless cancelled in Google Play / Google One Subscriptions beforehand.',
      philippineAvailability: 'Checked 2026-12-26 on gemini.google/ph/students/: previous PH student offer ended December 9, 2025 ("no longer available in your region"). Standard free Gemini at gemini.google.com remains available.',
    },
    keywords: ['student', 'google ai', 'gemini', 'philippines', 'sheerid', 'subscription', 'auto-renew'],
  },

  // ── Local Testing ───────────────────────────────────────────────────────
  {
    id: 'mailpit',
    name: 'Mailpit',
    category: 'Local Testing',
    accessLabel: 'Open source',
    whatItDoes: 'Single-binary local SMTP email server and web inbox UI for testing transactional emails safely on localhost.',
    smallBuild: 'Test signup verification emails and password resets locally without paying for an email API or spamming real inboxes.',
    whatsFree: '100% open source (MIT); runs locally via binary, Homebrew, or Docker (SMTP :1025, Web UI :8025).',
    mainLimitation: 'Local testing only — intentionally captures emails rather than delivering them to real addresses.',
    whoQualifies: 'Everyone (MIT license).',
    requiresAccount: false,
    requiresApiKey: false,
    requiresPaymentMethod: false,
    isStudentOffer: false,
    flags: [
      { label: 'Data handling', detail: 'Captures all test emails locally on your machine; nothing is sent externally.' },
    ],
    officialUrl: 'https://mailpit.axllent.org/',
    officialLinkLabel: 'Mailpit docs',
    checkedDate: '2026-12-26',
    keywords: ['email', 'smtp', 'local', 'testing', 'mail', 'auth', 'inbox'],
  },
  {
    id: 'msw',
    name: 'Mock Service Worker (MSW)',
    category: 'Local Testing',
    accessLabel: 'Open source',
    whatItDoes: 'Network-level API mocking library for both browsers (Service Worker) and Node.js tests.',
    smallBuild: 'Mock slow responses, 500 server failures, and sample JSON payloads while developing a frontend offline.',
    whatsFree: '100% open source (MIT license) with zero account or cloud dependency.',
    mainLimitation: 'Requires setting up mock request handlers in code; browser mode needs localhost or HTTPS for Service Workers.',
    whoQualifies: 'Everyone (MIT license).',
    requiresAccount: false,
    requiresApiKey: false,
    requiresPaymentMethod: false,
    isStudentOffer: false,
    flags: [
      { label: 'Commercial use', detail: 'Permitted under MIT license.' },
    ],
    officialUrl: 'https://mswjs.io/docs/',
    officialLinkLabel: 'MSW docs',
    checkedDate: '2026-12-26',
    keywords: ['mock', 'api', 'testing', 'offline', 'fetch', 'service worker', 'msw'],
  },
  {
    id: 'playwright',
    name: 'Playwright',
    category: 'Local Testing',
    accessLabel: 'Open source',
    whatItDoes: 'Automated end-to-end testing for Chromium, Firefox, and WebKit including mobile viewports and keyboard flows.',
    smallBuild: 'Write a 20-line test that checks your portfolio at 390px mobile width and verifies forms work before deploying.',
    whatsFree: '100% open source (Apache 2.0), runs locally or in free GitHub Actions minutes.',
    mainLimitation: 'Downloads headless browser binaries (~300 MB disk space) on first setup.',
    whoQualifies: 'Everyone (Apache 2.0 license).',
    requiresAccount: false,
    requiresApiKey: false,
    requiresPaymentMethod: false,
    isStudentOffer: false,
    flags: [
      { label: 'Commercial use', detail: 'Permitted under Apache 2.0 license.' },
    ],
    officialUrl: 'https://playwright.dev/docs/intro',
    officialLinkLabel: 'Playwright docs',
    checkedDate: '2026-12-26',
    keywords: ['e2e', 'testing', 'browser', 'mobile', 'accessibility', 'automation'],
  },

  // ── Developer Utilities ─────────────────────────────────────────────────
  {
    id: 'bruno',
    name: 'Bruno API Client',
    category: 'Developer Utilities',
    accessLabel: 'Open source',
    whatItDoes: 'Fast, offline-first API client that stores request collections as plain-text .bru files directly in your Git repo.',
    smallBuild: 'Inspect live JSON responses from PSGC API or your own local REST server without creating a cloud account.',
    whatsFree: 'Open-source core client (MIT) works completely offline with unlimited local collections.',
    mainLimitation: 'Team sync and select enterprise GUI extras are paid add-ons (not needed for solo or Git-based workflows).',
    whoQualifies: 'Everyone.',
    requiresAccount: false,
    requiresApiKey: false,
    requiresPaymentMethod: false,
    isStudentOffer: false,
    flags: [
      { label: 'Data handling', detail: 'Offline-first: collections stay on your disk; do not commit real API secrets inside .bru files.' },
    ],
    officialUrl: 'https://docs.usebruno.com/',
    officialLinkLabel: 'Bruno docs',
    checkedDate: '2026-12-26',
    keywords: ['api client', 'rest', 'postman alternative', 'offline', 'http', 'testing'],
  },
  {
    id: 'excalidraw',
    name: 'Excalidraw',
    category: 'Developer Utilities',
    accessLabel: 'Open source',
    whatItDoes: 'Instant browser whiteboard for hand-drawn architecture diagrams, wireframes, and database sketches.',
    smallBuild: 'Sketch your portfolio layout or database tables and export clean SVG/PNG diagrams for your README.',
    whatsFree: 'Free web app (excalidraw.com) and MIT open-source self-hostable editor with no account required.',
    mainLimitation: 'Cloud library sync and team workspaces require paid Excalidraw+; free sessions save locally to browser/file.',
    whoQualifies: 'Everyone.',
    requiresAccount: false,
    requiresApiKey: false,
    requiresPaymentMethod: false,
    isStudentOffer: false,
    flags: [
      { label: 'Data handling', detail: 'Local browser storage by default; export .excalidraw files to back up diagrams in Git.' },
    ],
    officialUrl: 'https://excalidraw.com/',
    officialLinkLabel: 'Excalidraw web app',
    checkedDate: '2026-12-26',
    keywords: ['diagram', 'wireframe', 'architecture', 'whiteboard', 'readme', 'svg'],
  },
  {
    id: 'sqlite',
    name: 'SQLite',
    category: 'Developer Utilities',
    accessLabel: 'Open source',
    whatItDoes: 'Zero-configuration, file-based relational SQL database built directly into Python (sqlite3) and most OSes.',
    smallBuild: 'Upgrade a CSV expense script into a single-file .db SQL database with GROUP BY queries and zero server setup.',
    whatsFree: 'Public domain — free forever for every purpose with zero licensing restrictions.',
    mainLimitation: 'File-based single-writer architecture; not suited for high-concurrency multi-server cloud backends without replication.',
    whoQualifies: 'Everyone (Public Domain).',
    requiresAccount: false,
    requiresApiKey: false,
    requiresPaymentMethod: false,
    isStudentOffer: false,
    flags: [
      { label: 'Commercial use', detail: 'Unrestricted public domain.' },
    ],
    officialUrl: 'https://www.sqlite.org/docs.html',
    officialLinkLabel: 'SQLite official docs',
    checkedDate: '2026-12-26',
    keywords: ['sql', 'database', 'python', 'local', 'embedded', 'sqlite'],
  },

  // ── Learning ────────────────────────────────────────────────────────────
  {
    id: 'mdn-web-docs',
    name: 'MDN Web Docs & Curriculum',
    category: 'Learning',
    accessLabel: 'Open source',
    whatItDoes: 'Authoritative reference documentation and structured front-end curriculum for HTML, CSS, JavaScript, and Web APIs.',
    smallBuild: 'Verify exact fetch(), CSS Grid, and semantic accessibility attributes while building web projects.',
    whatsFree: 'All core documentation, interactive examples, and the full MDN Curriculum with zero login required.',
    mainLimitation: 'Optional MDN Plus bookmarks/offline features are paid, though core docs and curriculum stay completely free.',
    whoQualifies: 'Everyone.',
    requiresAccount: false,
    requiresApiKey: false,
    requiresPaymentMethod: false,
    isStudentOffer: false,
    flags: [],
    officialUrl: 'https://developer.mozilla.org/en-US/curriculum/',
    officialLinkLabel: 'MDN Curriculum',
    checkedDate: '2026-12-26',
    keywords: ['learning', 'html', 'css', 'javascript', 'docs', 'curriculum', 'mdn'],
  },
  {
    id: 'exercism',
    name: 'Exercism',
    category: 'Learning',
    accessLabel: 'Open source',
    whatItDoes: 'Free coding practice tracks with automated test suites and optional human volunteer code mentoring in 70+ languages.',
    smallBuild: 'Complete 10 small Python or JavaScript test-driven exercises to strengthen problem decomposition.',
    whatsFree: '100% free forever for all tracks, CLI downloads, and community mentoring.',
    mainLimitation: 'Requires a free account to submit solutions and request mentor feedback.',
    whoQualifies: 'Everyone.',
    requiresAccount: true,
    requiresApiKey: false,
    requiresPaymentMethod: false,
    isStudentOffer: false,
    flags: [],
    officialUrl: 'https://exercism.org/',
    officialLinkLabel: 'Exercism platform',
    checkedDate: '2026-12-26',
    keywords: ['learning', 'practice', 'python', 'javascript', 'mentoring', 'exercises'],
  },
  {
    id: 'vs-code',
    name: 'Visual Studio Code (IDE)',
    category: 'Developer Utilities',
    accessLabel: 'Open source',
    whatItDoes: 'Lightweight, cross-platform code editor with built-in terminal, Git diff UI, debugger, and rich extension ecosystem.',
    smallBuild: 'Write, debug, and run Python, JavaScript, TypeScript, HTML/CSS, and SQL files in one editor.',
    whatsFree: 'Completely free for personal, student, and commercial development on Windows, macOS, and Linux.',
    mainLimitation: 'Microsoft binary builds include telemetry by default (disable in Settings) and optional AI extensions require separate accounts.',
    whoQualifies: 'Everyone (personal, academic, and commercial).',
    requiresAccount: false,
    requiresApiKey: false,
    requiresPaymentMethod: false,
    isStudentOffer: false,
    flags: [
      { label: 'Commercial use', detail: 'Allowed for both personal and commercial projects.' },
      { label: 'Data handling', detail: 'Runs locally on your disk; disable telemetry in Settings if desired.' },
    ],
    officialUrl: 'https://code.visualstudio.com/docs',
    officialLinkLabel: 'VS Code docs',
    checkedDate: '2026-12-28',
    keywords: ['ide', 'editor', 'vs code', 'vscode', 'debugger', 'terminal', 'free'],
  },
];

export function formatRequirement(value: TriState): string {
  if (value === true) return 'Required';
  if (value === false) return 'No';
  return 'Check official terms';
}

export function getPricingLabel(label: AccessLabel): 'Free' | 'Freemium' {
  if (label === 'Open source' || label === 'Public API') return 'Free';
  return 'Freemium';
}

const TOOL_ALTERNATIVES: Record<string, string[]> = {
  'vercel-hobby': ['Cloudflare Pages', 'GitHub Pages', 'Netlify'],
  'cloudflare-pages': ['Vercel Hobby', 'GitHub Pages'],
  'github-pages': ['Cloudflare Pages', 'Vercel Hobby'],
  'supabase-free': ['Neon Free', 'PGlite (local)', 'SQLite'],
  'neon-free': ['Supabase Free', 'PGlite (local)'],
  'groqcloud-free': ['Google Gemini API', 'Local Ollama'],
  'gemini-api': ['GroqCloud', 'Local Ollama'],
  'vs-code': ['JetBrains Student Pack', 'VSCodium'],
  'jetbrains-student-pack': ['Visual Studio Code'],
  'bruno': ['Hoppscotch', 'curl / Invoke-RestMethod'],
  'mailpit': ['MailHog', 'Resend dev sandbox'],
};

export function getToolAlternatives(id: string): string[] {
  return TOOL_ALTERNATIVES[id] ?? [];
}
