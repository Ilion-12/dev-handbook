/**
 * Deterministic Personalized Learning Path & Recommendation Engine.
 * No external AI API required — computes ordered roadmaps and next lessons
 * directly from Dev Handbook's real curriculum, prerequisites, skill level,
 * chosen technologies, and completed lesson IDs.
 */

import { normalizeItemId } from './learning-store';
import type { SkillLevel } from './database.types';

export interface CatalogLesson {
  id: string;
  title: string;
  href: string;
  track: string;
  level: SkillLevel;
  prerequisites: string[];
  tags: string[];
  duration: string;
}

export interface GoalDefinition {
  id: string;
  title: string;
  summary: string;
  defaultTechnologies: string[];
  coreStepIds: string[];
}

export const CATALOG_LESSONS: CatalogLesson[] = [
  {
    id: 'start-here/setup-and-terminal',
    title: 'Setup, Files, VS Code & Terminal',
    href: '/start-here/setup-and-terminal',
    track: 'Foundations',
    level: 'beginner',
    prerequisites: [],
    tags: ['terminal', 'git', 'python', 'javascript', 'web', 'backend'],
    duration: '20 min',
  },
  {
    id: 'start-here/programming-basics-python',
    title: 'Programming Basics (Python)',
    href: '/start-here/programming-basics-python',
    track: 'Languages',
    level: 'beginner',
    prerequisites: ['start-here/setup-and-terminal'],
    tags: ['python', 'backend', 'ai'],
    duration: '35 min',
  },
  {
    id: 'start-here/programming-basics-javascript',
    title: 'Programming Basics (JavaScript)',
    href: '/start-here/programming-basics-javascript',
    track: 'Languages',
    level: 'beginner',
    prerequisites: ['start-here/setup-and-terminal'],
    tags: ['javascript', 'typescript', 'react', 'web', 'node'],
    duration: '35 min',
  },
  {
    id: 'start-here/git-and-github',
    title: 'Git & GitHub: Commits, Branches & PRs',
    href: '/start-here/git-and-github',
    track: 'Foundations',
    level: 'beginner',
    prerequisites: ['start-here/setup-and-terminal'],
    tags: ['git', 'devops', 'web', 'backend', 'python', 'javascript'],
    duration: '25 min',
  },
  {
    id: 'start-here/debugging-and-testing',
    title: 'Reading Errors, Debugging & Your First Test',
    href: '/start-here/debugging-and-testing',
    track: 'Foundations',
    level: 'beginner',
    prerequisites: ['start-here/setup-and-terminal'],
    tags: ['testing', 'javascript', 'python', 'web', 'backend'],
    duration: '30 min',
  },
  {
    id: 'stuck/debugging-lab',
    title: 'Interactive Debugging Lab (Simulated DevTools)',
    href: '/stuck/debugging-lab',
    track: 'Practice Lab',
    level: 'beginner',
    prerequisites: ['start-here/debugging-and-testing'],
    tags: ['javascript', 'web', 'testing'],
    duration: '10 min',
  },
  {
    id: 'start-here/web-fundamentals',
    title: 'Web Fundamentals: HTML5, CSS, DOM & Fetch API',
    href: '/start-here/web-fundamentals',
    track: 'Frontend',
    level: 'beginner',
    prerequisites: ['start-here/programming-basics-javascript'],
    tags: ['web', 'javascript', 'react', 'typescript'],
    duration: '45 min',
  },
  {
    id: 'start-here/ship-a-project',
    title: 'Ship a Project: README, Env Vars & Preview Deploys',
    href: '/start-here/ship-a-project',
    track: 'DevOps',
    level: 'beginner',
    prerequisites: ['start-here/git-and-github'],
    tags: ['devops', 'vercel', 'web', 'backend'],
    duration: '25 min',
  },
  {
    id: 'learn/algorithms-and-problem-solving',
    title: 'Algorithms & Problem-Solving Patterns',
    href: '/learn/algorithms-and-problem-solving',
    track: 'Foundations',
    level: 'intermediate',
    prerequisites: ['start-here/debugging-and-testing'],
    tags: ['python', 'javascript', 'algorithms', 'backend'],
    duration: '40 min',
  },
  {
    id: 'learn/frontend-frameworks-and-react',
    title: 'React, Next.js, Vue, Accessibility & Frontend Testing',
    href: '/learn/frontend-frameworks-and-react',
    track: 'Frontend',
    level: 'intermediate',
    prerequisites: ['start-here/web-fundamentals'],
    tags: ['react', 'typescript', 'web', 'javascript'],
    duration: '45 min',
  },
  {
    id: 'learn/backend-apis-and-auth',
    title: 'Backend APIs, Sessions, JWT & API Security',
    href: '/learn/backend-apis-and-auth',
    track: 'Backend',
    level: 'intermediate',
    prerequisites: ['start-here/debugging-and-testing'],
    tags: ['backend', 'node', 'python', 'typescript', 'sql', 'supabase'],
    duration: '50 min',
  },
  {
    id: 'learn/databases-sql-and-rls',
    title: 'Databases, SQL Joins, Indexing, Transactions & RLS',
    href: '/learn/databases-sql-and-rls',
    track: 'Databases',
    level: 'intermediate',
    prerequisites: ['learn/backend-apis-and-auth'],
    tags: ['sql', 'supabase', 'backend', 'postgres'],
    duration: '45 min',
  },
  {
    id: 'learn/devops-docker-and-cicd',
    title: 'Docker, Linux, GitHub Actions CI/CD & Monitoring',
    href: '/learn/devops-docker-and-cicd',
    track: 'DevOps',
    level: 'intermediate',
    prerequisites: ['start-here/ship-a-project'],
    tags: ['devops', 'docker', 'vercel', 'backend'],
    duration: '40 min',
  },
  {
    id: 'learn/programming-languages-guide',
    title: 'Language Comparison: Java, C/C++, SQL, PHP & Go',
    href: '/learn/programming-languages-guide',
    track: 'Languages',
    level: 'intermediate',
    prerequisites: ['start-here/debugging-and-testing'],
    tags: ['algorithms', 'backend', 'sql'],
    duration: '30 min',
  },
  {
    id: 'learn/specialized-roadmaps',
    title: 'Specialized Roadmaps: Mobile, Security, AI, Cloud & Architecture',
    href: '/learn/specialized-roadmaps',
    track: 'Specializations',
    level: 'advanced',
    prerequisites: ['learn/backend-apis-and-auth', 'learn/databases-sql-and-rls'],
    tags: ['ai', 'devops', 'backend', 'web'],
    duration: '35 min',
  },
  {
    id: 'projects/expense-summary',
    title: 'Project: Python Expense Summary CLI',
    href: '/projects/expense-summary',
    track: 'Projects',
    level: 'beginner',
    prerequisites: ['start-here/programming-basics-python'],
    tags: ['python'],
    duration: '60 min',
  },
  {
    id: 'projects/student-portfolio',
    title: 'Project: Responsive Student Portfolio',
    href: '/projects/student-portfolio',
    track: 'Projects',
    level: 'beginner',
    prerequisites: ['start-here/web-fundamentals'],
    tags: ['web', 'vercel'],
    duration: '90 min',
  },
  {
    id: 'projects/study-planner',
    title: 'Project: Browser Study Planner App',
    href: '/projects/study-planner',
    track: 'Projects',
    level: 'beginner',
    prerequisites: ['start-here/web-fundamentals', 'start-here/debugging-and-testing'],
    tags: ['javascript', 'web'],
    duration: '120 min',
  },
];

export const AVAILABLE_GOALS: GoalDefinition[] = [
  {
    id: 'web-fullstack',
    title: 'Build & Ship Modern Full-Stack Web Apps',
    summary: 'JavaScript/TypeScript, HTML/CSS, React, REST APIs, PostgreSQL/Supabase, and Vercel deployment.',
    defaultTechnologies: ['javascript', 'web', 'react', 'typescript', 'sql', 'supabase'],
    coreStepIds: [
      'start-here/setup-and-terminal',
      'start-here/programming-basics-javascript',
      'start-here/git-and-github',
      'start-here/debugging-and-testing',
      'start-here/web-fundamentals',
      'projects/student-portfolio',
      'learn/frontend-frameworks-and-react',
      'learn/backend-apis-and-auth',
      'learn/databases-sql-and-rls',
      'start-here/ship-a-project',
    ],
  },
  {
    id: 'python-backend-ai',
    title: 'Python, Backend APIs, Databases & AI',
    summary: 'Python fundamentals, CLI automation, algorithms, REST APIs, PostgreSQL, Docker, and AI workflows.',
    defaultTechnologies: ['python', 'backend', 'sql', 'docker', 'ai'],
    coreStepIds: [
      'start-here/setup-and-terminal',
      'start-here/programming-basics-python',
      'projects/expense-summary',
      'start-here/git-and-github',
      'start-here/debugging-and-testing',
      'learn/algorithms-and-problem-solving',
      'learn/backend-apis-and-auth',
      'learn/databases-sql-and-rls',
      'learn/devops-docker-and-cicd',
      'learn/specialized-roadmaps',
    ],
  },
  {
    id: 'cs-internship',
    title: 'CS Student & Internship Readiness',
    summary: 'Git PR workflows, debugging, algorithms, language comparisons, SQL, Docker, and deployable projects.',
    defaultTechnologies: ['git', 'python', 'javascript', 'algorithms', 'sql', 'docker'],
    coreStepIds: [
      'start-here/setup-and-terminal',
      'start-here/git-and-github',
      'start-here/debugging-and-testing',
      'stuck/debugging-lab',
      'learn/algorithms-and-problem-solving',
      'learn/programming-languages-guide',
      'learn/backend-apis-and-auth',
      'learn/databases-sql-and-rls',
      'learn/devops-docker-and-cicd',
      'start-here/ship-a-project',
    ],
  },
];

export const AVAILABLE_TECHNOLOGIES = [
  { id: 'javascript', label: 'JavaScript' },
  { id: 'python', label: 'Python' },
  { id: 'typescript', label: 'TypeScript' },
  { id: 'web', label: 'HTML & CSS' },
  { id: 'react', label: 'React / Next.js' },
  { id: 'node', label: 'Node.js / Express' },
  { id: 'sql', label: 'SQL & PostgreSQL' },
  { id: 'supabase', label: 'Supabase & RLS' },
  { id: 'docker', label: 'Docker & CI/CD' },
  { id: 'vercel', label: 'Vercel Deployment' },
  { id: 'ai', label: 'AI Engineering' },
] as const;

export interface RoadmapStepRecommendation {
  lesson: CatalogLesson;
  completed: boolean;
  missingPrerequisites: CatalogLesson[];
  ready: boolean;
}

export interface PersonalizedRoadmapResult {
  goal: GoalDefinition;
  steps: RoadmapStepRecommendation[];
  completedCount: number;
  totalCount: number;
  percent: number;
  nextLessons: RoadmapStepRecommendation[];
}

export function buildRecommendedRoadmap(params: {
  goalId: string;
  skillLevel: SkillLevel;
  technologies: string[];
  completedIds: Iterable<string>;
}): PersonalizedRoadmapResult {
  const goal = AVAILABLE_GOALS.find((g) => g.id === params.goalId) || AVAILABLE_GOALS[0];
  const completedSet = new Set(Array.from(params.completedIds, normalizeItemId));
  const lessonMap = new Map(CATALOG_LESSONS.map((l) => [l.id, l]));
  const techSet = new Set(
    (params.technologies.length > 0 ? params.technologies : goal.defaultTechnologies).map((t) =>
      t.toLowerCase()
    )
  );

  // Start with the goal's ordered core steps
  const orderedIds: string[] = [...goal.coreStepIds];

  // Add technology-matched lessons not yet in the goal list
  for (const lesson of CATALOG_LESSONS) {
    if (orderedIds.includes(lesson.id)) continue;
    const matchesTech = lesson.tags.some((t) => techSet.has(t));
    if (matchesTech) {
      orderedIds.push(lesson.id);
    }
  }

  // Filter out pure setup/basics ONLY if user is 'advanced' AND already completed basics or wants intermediate+
  const filteredIds = orderedIds.filter((id) => {
    const lesson = lessonMap.get(id);
    if (!lesson) return false;
    if (params.skillLevel === 'advanced' && lesson.id === 'start-here/setup-and-terminal') {
      return completedSet.has(lesson.id);
    }
    return true;
  });

  const steps: RoadmapStepRecommendation[] = filteredIds
    .map((id) => lessonMap.get(id))
    .filter((l): l is CatalogLesson => Boolean(l))
    .map((lesson) => {
      const completed = completedSet.has(lesson.id);
      const missingPrerequisites = lesson.prerequisites
        .filter((preId) => !completedSet.has(preId))
        .map((preId) => lessonMap.get(preId))
        .filter((l): l is CatalogLesson => Boolean(l));

      return {
        lesson,
        completed,
        missingPrerequisites,
        ready: !completed && missingPrerequisites.length === 0,
      };
    });

  const completedCount = steps.filter((s) => s.completed).length;
  const totalCount = steps.length;
  const percent = totalCount > 0 ? Math.round((completedCount / totalCount) * 100) : 0;

  // Pick next lessons: prioritize ready incomplete steps; if none are strictly ready (e.g. advanced skipped), pick first incomplete
  const readyNext = steps.filter((s) => s.ready);
  const fallbackNext = steps.filter((s) => !s.completed);
  const nextLessons = (readyNext.length > 0 ? readyNext : fallbackNext).slice(0, 3);

  return {
    goal,
    steps,
    completedCount,
    totalCount,
    percent,
    nextLessons,
  };
}
