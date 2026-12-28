export interface CurriculumTopic {
  title: string;
  summary: string;
  href: string;
  stage: 'Learn Now' | 'Learn Next' | 'Explore Later';
  level: 'Beginner' | 'Intermediate' | 'Advanced';
  alternativeGroup?: string;
}

export interface CurriculumTrack {
  id: string;
  title: string;
  subtitle: string;
  prerequisites: string;
  choiceGuidance: string;
  topics: CurriculumTopic[];
}

export interface GoalPath {
  id: string;
  goal: string;
  summary: string;
  steps: Array<{ label: string; href: string }>;
}

export const GOAL_PATHS: GoalPath[] = [
  {
    id: 'web-fullstack',
    goal: 'Build & Ship Modern Web Apps',
    summary: 'Focus on JavaScript, HTML/CSS, React or Next.js, REST APIs, PostgreSQL, and Vercel deployment.',
    steps: [
      { label: 'Setup & Terminal', href: '/start-here/setup-and-terminal' },
      { label: 'JavaScript Basics', href: '/start-here/programming-basics-javascript' },
      { label: 'Web Fundamentals', href: '/start-here/web-fundamentals' },
      { label: 'Frontend & React', href: '/learn/frontend-frameworks-and-react' },
      { label: 'Backend APIs & Auth', href: '/learn/backend-apis-and-auth' },
      { label: 'Databases & SQL', href: '/learn/databases-sql-and-rls' },
    ],
  },
  {
    id: 'python-backend-ai',
    goal: 'Python, Automation, APIs & AI',
    summary: 'Skip frontend frameworks at first — master Python, algorithms, FastAPI/REST APIs, SQL, Docker, and AI workflows.',
    steps: [
      { label: 'Setup & Terminal', href: '/start-here/setup-and-terminal' },
      { label: 'Python Basics', href: '/start-here/programming-basics-python' },
      { label: 'Algorithms & Problem-Solving', href: '/learn/algorithms-and-problem-solving' },
      { label: 'Backend APIs & Auth', href: '/learn/backend-apis-and-auth' },
      { label: 'Databases & SQL', href: '/learn/databases-sql-and-rls' },
      { label: 'AI for Developers', href: '/ai' },
    ],
  },
  {
    id: 'cs-student',
    goal: 'CS Student & Internship Readiness',
    summary: 'Combine Git PR workflows, debugging/testing, algorithms, SQL databases, Docker, and portfolio projects.',
    steps: [
      { label: 'Git & GitHub PRs', href: '/start-here/git-and-github' },
      { label: 'Debugging & Testing', href: '/start-here/debugging-and-testing' },
      { label: 'Algorithms & Problem-Solving', href: '/learn/algorithms-and-problem-solving' },
      { label: 'Languages Comparison', href: '/learn/programming-languages-guide' },
      { label: 'DevOps, Docker & CI/CD', href: '/learn/devops-docker-and-cicd' },
      { label: 'Projects Library', href: '/projects' },
    ],
  },
];

export const CURRICULUM_TRACKS: CurriculumTrack[] = [
  {
    id: 'foundations',
    title: '1. Foundations',
    subtitle: 'Computer fundamentals, files & folders, VS Code, terminal, Git/GitHub, programming logic, algorithms, and debugging.',
    prerequisites: 'None — start here regardless of your long-term goal.',
    choiceGuidance: 'Complete all core foundation skills before specializing in frameworks or cloud infrastructure.',
    topics: [
      {
        title: 'Computer Fundamentals, Files, VS Code & Terminal',
        summary: 'Working directories, PowerShell vs Bash, editor Auto Save, and running your first script.',
        href: '/start-here/setup-and-terminal',
        stage: 'Learn Now',
        level: 'Beginner',
      },
      {
        title: 'Git & GitHub Workflows',
        summary: 'Local commits, branches, pull requests, and syncing remote changes safely.',
        href: '/start-here/git-and-github',
        stage: 'Learn Now',
        level: 'Beginner',
      },
      {
        title: 'Debugging Fundamentals & First Tests',
        summary: 'Reading tracebacks, isolating causes, unit tests, and the interactive Debugging Lab.',
        href: '/start-here/debugging-and-testing',
        stage: 'Learn Now',
        level: 'Beginner',
      },
      {
        title: 'Algorithms & Problem-Solving Patterns',
        summary: 'Big-O intuition, hash maps, two pointers, recursion vs loops, and structured decomposition.',
        href: '/learn/algorithms-and-problem-solving',
        stage: 'Learn Next',
        level: 'Intermediate',
      },
    ],
  },
  {
    id: 'languages',
    title: '2. Programming Languages',
    subtitle: 'Python, JavaScript, TypeScript, Java, C/C++, SQL, PHP, and Go — pick ONE primary language first.',
    prerequisites: 'Setup & Terminal.',
    choiceGuidance: 'These are alternatives, NOT a checklist. Learn Python or JavaScript deeply first; add SQL + TypeScript next; explore Java, C/C++, PHP, or Go when a class or job requires them.',
    topics: [
      {
        title: 'Python 3 (Scripting, Backend, Data & AI)',
        summary: 'Variables, loops, trace tables, functions, and clean standard-library scripts.',
        href: '/start-here/programming-basics-python',
        stage: 'Learn Now',
        level: 'Beginner',
        alternativeGroup: 'Primary Language A',
      },
      {
        title: 'JavaScript (Web, Node.js & Full-Stack)',
        summary: 'Modern ES2023 const/let, strict equality, arrays, functions, and async code.',
        href: '/start-here/programming-basics-javascript',
        stage: 'Learn Now',
        level: 'Beginner',
        alternativeGroup: 'Primary Language B',
      },
      {
        title: 'TypeScript (Typed JavaScript)',
        summary: 'Catch undefined/shape bugs before runtime with interfaces, unions, and narrowing.',
        href: '/reference/typescript-patterns',
        stage: 'Learn Next',
        level: 'Intermediate',
      },
      {
        title: 'Language Comparison: Java, C/C++, SQL, PHP & Go',
        summary: 'When to choose Java, C/C++, SQL, PHP, or Go — syntax comparisons, strengths, and career fit.',
        href: '/learn/programming-languages-guide',
        stage: 'Explore Later',
        level: 'Intermediate',
        alternativeGroup: 'Goal-Specific Alternatives',
      },
    ],
  },
  {
    id: 'frontend',
    title: '3. Frontend Development',
    subtitle: 'HTML5, CSS, Responsive Flexbox & Grid, DOM, Fetch/HTTP, React, Next.js, Vue, Angular, Accessibility & Frontend Testing.',
    prerequisites: 'JavaScript basics and Debugging fundamentals.',
    choiceGuidance: 'Master semantic HTML, CSS Grid/Flexbox, DOM, and Fetch first. Then pick ONE framework (React/Next.js is the broadest ecosystem; Vue and Angular are strong alternatives).',
    topics: [
      {
        title: 'HTML5, Responsive CSS, Flexbox/Grid, DOM & Fetch API',
        summary: 'Semantic landmarks, responsive CSS Grid, DevTools inspection, and safe HTTP JSON fetching.',
        href: '/start-here/web-fundamentals',
        stage: 'Learn Now',
        level: 'Beginner',
      },
      {
        title: 'React, Next.js, Vue & Angular + Accessibility & Testing',
        summary: 'Component state, choosing a framework (React vs Vue vs Angular), ARIA/keyboard checks, and UI tests.',
        href: '/learn/frontend-frameworks-and-react',
        stage: 'Learn Next',
        level: 'Intermediate',
        alternativeGroup: 'Pick 1 Framework',
      },
      {
        title: 'React & Next.js Engineering Checklist',
        summary: 'Server vs Client Components, caching, forms, and production hygiene.',
        href: '/reference/nextjs-checklist',
        stage: 'Explore Later',
        level: 'Intermediate',
      },
    ],
  },
  {
    id: 'backend',
    title: '4. Backend Development',
    subtitle: 'Node.js, Express, Python backends (FastAPI), REST APIs, Auth & Authorization, Sessions vs JWT, Validation, Error Handling & API Security.',
    prerequisites: 'Either JavaScript or Python basics + basic HTTP/JSON.',
    choiceGuidance: 'Pick Node.js/Express if you already know JavaScript, or Python/FastAPI if you are on the Python track. Both teach identical HTTP, validation, and auth fundamentals.',
    topics: [
      {
        title: 'Node.js/Express & Python Backends, REST APIs, Auth & Security',
        summary: 'Client-server architecture, route design, Sessions vs JWT lifecycle, input validation, and API security.',
        href: '/learn/backend-apis-and-auth',
        stage: 'Learn Next',
        level: 'Intermediate',
      },
      {
        title: 'REST API Design Reference',
        summary: 'Resource naming, HTTP status codes, idempotency, and cursor pagination.',
        href: '/reference/rest-api-design',
        stage: 'Learn Next',
        level: 'Intermediate',
      },
      {
        title: 'Web Security & HTTP Headers Checklist',
        summary: 'HSTS, CSP, secure cookies, CORS hygiene, and secret handling.',
        href: '/reference/web-security-headers',
        stage: 'Explore Later',
        level: 'Intermediate',
      },
    ],
  },
  {
    id: 'databases',
    title: '5. Databases',
    subtitle: 'SQL fundamentals, PostgreSQL, MySQL, MongoDB, Supabase, Relationships, Indexing, Transactions, Row Level Security & Migrations.',
    prerequisites: 'Basic data structures (lists/objects) and backend basics.',
    choiceGuidance: 'Start with relational SQL (PostgreSQL) — its concepts transfer directly to MySQL and Supabase. Learn MongoDB (document DB) as an alternative once you understand relational trade-offs.',
    topics: [
      {
        title: 'SQL Fundamentals, Joins, Indexing, Transactions, RLS & Migrations',
        summary: 'PostgreSQL vs MySQL vs MongoDB, primary/foreign keys, visual SQL joins, ACID transactions, and Supabase RLS.',
        href: '/learn/databases-sql-and-rls',
        stage: 'Learn Next',
        level: 'Intermediate',
      },
      {
        title: 'PostgreSQL & Supabase Quick Reference',
        summary: 'Everyday SELECT queries, B-tree indexes, EXPLAIN ANALYZE safety, and RLS policies.',
        href: '/reference/postgres-cheatsheet',
        stage: 'Explore Later',
        level: 'Intermediate',
      },
    ],
  },
  {
    id: 'devops',
    title: '6. Development Operations (DevOps)',
    subtitle: 'Git workflows, GitHub Actions, Docker, CI/CD, Vercel, Cloudflare, Linux, Environment Variables, Logging, Monitoring & Production Deployments.',
    prerequisites: 'Terminal basics, Git/GitHub, and at least one small working app.',
    choiceGuidance: 'Learn environment variables, preview deploys (Vercel/Cloudflare), and CI checks first; add Docker and Linux administration when deploying multi-service backends.',
    topics: [
      {
        title: 'Ship a Project: README, Env Vars & Preview Deploys',
        summary: 'Local production builds, .env.example safety, Vercel previews, and launch checklists.',
        href: '/start-here/ship-a-project',
        stage: 'Learn Next',
        level: 'Beginner',
      },
      {
        title: 'Docker, Linux, CI/CD, Vercel/Cloudflare & Monitoring',
        summary: 'Containers vs images, GitHub Actions pipelines, Linux permissions, structured logging, and rollbacks.',
        href: '/learn/devops-docker-and-cicd',
        stage: 'Explore Later',
        level: 'Intermediate',
      },
      {
        title: 'Docker & GitHub Actions Cheatsheets',
        summary: 'Copyable Docker Compose commands and least-privilege CI workflow YAML.',
        href: '/reference/docker-cheatsheet',
        stage: 'Explore Later',
        level: 'Intermediate',
      },
    ],
  },
  {
    id: 'additional-roadmaps',
    title: '7. Additional Roadmaps',
    subtitle: 'Mobile Development, Game Development, Cybersecurity, AI Engineering, Cloud Engineering, and Software Architecture.',
    prerequisites: 'Solid Foundations + comfort building at least 2 end-to-end projects.',
    choiceGuidance: 'Explore one specialization aligned with your career interest rather than trying to chase all six at once.',
    topics: [
      {
        title: 'Specialized Roadmaps: Mobile, Game Dev, Security, AI, Cloud & Architecture',
        summary: 'Concrete prerequisites, realistic starter stacks, first project ideas, and official docs for each specialty.',
        href: '/learn/specialized-roadmaps',
        stage: 'Explore Later',
        level: 'Advanced',
      },
      {
        title: 'Visual Architecture Diagrams Explorer (12 Diagrams)',
        summary: 'Interactive visual guide to Client-Server, HTTP, REST, Auth, JWT, SQL Joins, Git, CI/CD, Docker, and Supabase.',
        href: '/learn/visual-guides',
        stage: 'Learn Now',
        level: 'Beginner',
      },
    ],
  },
];
