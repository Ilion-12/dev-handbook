/**
 * Project Builder Companion — pure data, local milestone checklist state,
 * and local README.md generator for guided Dev Handbook projects.
 *
 * Pilot project: `expense-summary` (Python Expense-Summary Script).
 * Uses its own versioned localStorage key (`dev-handbook:project-companion:v1`)
 * so per-milestone progress stays strictly distinct from the whole-project
 * completion toggle stored in `dev-handbook:learning:v2`.
 */

export const PROJECT_COMPANION_STORAGE_KEY = 'dev-handbook:project-companion:v1';

export interface ProjectMilestoneStep {
  id: string;
  stepNumber: number;
  group: string;
  title: string;
  action: string;
  verify: string;
  command?: string;
}

export interface ReadmeStarterDefaults {
  projectName: string;
  description: string;
  includeCategoryFilter: boolean;
  includeUnitTests: boolean;
}

export interface ProjectCompanionConfig {
  projectId: string;
  projectTitle: string;
  projectUrl: string;
  examplePath: string;
  prerequisites: string;
  sampleCsv: string;
  runCommand: string;
  categoryFilterCommand: string;
  testCommand: string;
  sampleOutput: string;
  categoryFilterOutput: string;
  milestones: ProjectMilestoneStep[];
  readmeDefaults: ReadmeStarterDefaults;
}

export interface ProjectCompanionProjectRecord {
  completedSteps: string[];
  updatedAt: string;
}

export interface ProjectCompanionState {
  version: 1;
  projects: Record<string, ProjectCompanionProjectRecord>;
}

export interface ReadmeGeneratorInput {
  projectName: string;
  description: string;
  includeCategoryFilter: boolean;
  includeUnitTests: boolean;
  whatChanged?: string;
  whatLearned?: string;
  nextImprovements?: string;
}

export interface CompanionProgressSummary {
  completedCount: number;
  totalCount: number;
  percent: number;
  label: string;
  nextStep: ProjectMilestoneStep | null;
  isAllDone: boolean;
}

export const EXPENSE_SUMMARY_SAMPLE_CSV = `date,category,description,amount
2026-10-01,Food,Campus lunch,6.50
2026-10-02,Transit,Bus pass refill,15.00
2026-10-03,food ,Groceries,24.75
2026-10-04,Books,Algorithms textbook,32.00
2026-10-05,Food,Coffee and pastry,4.25
2026-10-06,Transit,Train ticket,8.50`;

export const EXPENSE_SUMMARY_SAMPLE_OUTPUT = `Expense Summary
==============================================
Category         Items       Total     Share
----------------------------------------------
Food                 3      $35.50     39.0%
Books                1      $32.00     35.2%
Transit              2      $23.50     25.8%
----------------------------------------------
Grand Total:  $91.00
Top Category: Food`;

export const EXPENSE_SUMMARY_CATEGORY_OUTPUT = `Expense Summary
==============================================
Category         Items       Total     Share
----------------------------------------------
Food                 3      $35.50    100.0%
----------------------------------------------
Grand Total:  $35.50
Top Category: Food`;

export const EXPENSE_SUMMARY_COMPANION: ProjectCompanionConfig = {
  projectId: 'expense-summary',
  projectTitle: 'Project 1: Python Expense-Summary Script',
  projectUrl: '/projects/expense-summary',
  examplePath: 'examples/expense-summary',
  prerequisites: 'Python 3.10+ (standard library only — no third-party packages required)',
  sampleCsv: EXPENSE_SUMMARY_SAMPLE_CSV,
  runCommand: 'python expense_summary.py expenses.csv',
  categoryFilterCommand: 'python expense_summary.py expenses.csv --category Food',
  testCommand: 'python -m unittest -v',
  sampleOutput: EXPENSE_SUMMARY_SAMPLE_OUTPUT,
  categoryFilterOutput: EXPENSE_SUMMARY_CATEGORY_OUTPUT,
  milestones: [
    {
      id: 'setup-starter-files',
      stepNumber: 1,
      group: 'Starter Setup',
      title: 'Create the project folder and sample CSV',
      action:
        'Create an expense-summary folder, run git init -b main, add expenses.csv with date,category,description,amount columns, and create empty expense_summary.py and test_expense_summary.py files.',
      verify:
        'Running python --version shows Python 3.10+ and expenses.csv has the header row plus your sample expense rows.',
      command: 'python --version',
    },
    {
      id: 'parse-and-validate-rows',
      stepNumber: 2,
      group: 'Milestone 1',
      title: 'Parse CSV rows with DictReader and Decimal',
      action:
        'Read rows using csv.DictReader with UTF-8 encoding, normalize category names with .strip().title(), parse amount with Decimal, and collect blank, non-numeric, or negative rows in a warnings list.',
      verify:
        '"Food" and " food " combine into one Food category, and a bad or negative amount adds a row-numbered warning instead of crashing.',
    },
    {
      id: 'aggregate-and-print-report',
      stepNumber: 3,
      group: 'Milestone 2',
      title: 'Total by category and run with the sample CSV',
      action:
        'Compute grand total, item counts, category subtotals, and share percentages sorted highest-to-lowest, then print the aligned summary table.',
      verify:
        'Running the script with the sample CSV prints Grand Total: $91.00 and ranks Food ($35.50, 39.0%), Books ($32.00, 35.2%), and Transit ($23.50, 25.8%).',
      command: 'python expense_summary.py expenses.csv',
    },
    {
      id: 'cli-arguments-and-errors',
      stepNumber: 4,
      group: 'Milestone 3',
      title: 'Add CLI arguments, category filter, and missing-file handling',
      action:
        'Parse csv_file and an optional --category flag with argparse, and print a clear error to stderr with exit code 1 when the CSV file does not exist.',
      verify:
        'Filtering with --category Food prints Grand Total: $35.50 (100.0%), and passing a missing path prints an error message and exits with status 1.',
      command: 'python expense_summary.py expenses.csv --category Food',
    },
    {
      id: 'automated-unit-tests',
      stepNumber: 5,
      group: 'Milestone 3',
      title: 'Write and pass automated unittest checks',
      action:
        'Add unit tests in test_expense_summary.py covering Decimal totaling with category normalization, skipping invalid/negative rows with warnings, and category filtering + report formatting.',
      verify:
        'Running python -m unittest -v finishes with Ran 3 tests and OK (zero failures).',
      command: 'python -m unittest -v',
    },
    {
      id: 'readme-and-portfolio-polish',
      stepNumber: 6,
      group: 'Definition of Done',
      title: 'Generate your README.md and verify a clean run',
      action:
        'Use the README generator below to document your setup commands, CSV format, sample output, and any stretch feature or design decision you made.',
      verify:
        'A reviewer can follow your README from top to bottom to run the script and tests without guessing commands or missing files.',
    },
  ],
  readmeDefaults: {
    projectName: 'Python Expense Summary CLI',
    description:
      'A zero-dependency Python command-line tool that reads a CSV of daily expenses, skips malformed or negative rows with clear warnings, totals spending by category using Decimal, and prints a ranked report.',
    includeCategoryFilter: true,
    includeUnitTests: true,
  },
};

export const PROJECT_COMPANIONS: Record<string, ProjectCompanionConfig> = {
  'expense-summary': EXPENSE_SUMMARY_COMPANION,
};

export function getProjectCompanion(projectId: string): ProjectCompanionConfig | null {
  return PROJECT_COMPANIONS[projectId.trim().toLowerCase()] ?? null;
}

export function createEmptyCompanionState(): ProjectCompanionState {
  return {
    version: 1,
    projects: {},
  };
}

function normalizeStepIds(raw: unknown, allowedIds?: Set<string>): string[] {
  if (!Array.isArray(raw)) return [];
  const unique = new Set<string>();
  for (const item of raw) {
    if (typeof item !== 'string') continue;
    const cleaned = item.trim();
    if (!cleaned) continue;
    if (allowedIds && !allowedIds.has(cleaned)) continue;
    unique.add(cleaned);
  }
  return Array.from(unique);
}

export function parseCompanionState(raw: string | null): ProjectCompanionState {
  if (!raw) return createEmptyCompanionState();
  try {
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object' || !parsed.projects || typeof parsed.projects !== 'object') {
      return createEmptyCompanionState();
    }
    const projects: Record<string, ProjectCompanionProjectRecord> = {};
    for (const [projectId, record] of Object.entries(parsed.projects as Record<string, unknown>)) {
      if (!record || typeof record !== 'object') continue;
      const rec = record as { completedSteps?: unknown; updatedAt?: unknown };
      projects[projectId] = {
        completedSteps: normalizeStepIds(rec.completedSteps),
        updatedAt: typeof rec.updatedAt === 'string' ? rec.updatedAt : new Date().toISOString(),
      };
    }
    return { version: 1, projects };
  } catch {
    return createEmptyCompanionState();
  }
}

export function loadCompanionState(storage?: Pick<Storage, 'getItem'> | null): ProjectCompanionState {
  try {
    const target = storage ?? (typeof window !== 'undefined' ? window.localStorage : null);
    if (!target) return createEmptyCompanionState();
    return parseCompanionState(target.getItem(PROJECT_COMPANION_STORAGE_KEY));
  } catch {
    return createEmptyCompanionState();
  }
}

export function saveCompanionState(
  state: ProjectCompanionState,
  storage?: Pick<Storage, 'setItem'> | null
): void {
  try {
    const target = storage ?? (typeof window !== 'undefined' ? window.localStorage : null);
    if (!target) return;
    target.setItem(PROJECT_COMPANION_STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore storage errors in private browsing or restricted contexts
  }
}

export function getCompletedStepsForProject(
  state: ProjectCompanionState,
  config: ProjectCompanionConfig
): string[] {
  const allowed = new Set(config.milestones.map((m) => m.id));
  const record = state.projects[config.projectId];
  return normalizeStepIds(record?.completedSteps ?? [], allowed);
}

export function setProjectStepCompleted(
  state: ProjectCompanionState,
  config: ProjectCompanionConfig,
  stepId: string,
  completed: boolean
): ProjectCompanionState {
  const allowed = new Set(config.milestones.map((m) => m.id));
  if (!allowed.has(stepId)) return state;

  const current = new Set(getCompletedStepsForProject(state, config));
  if (completed) {
    current.add(stepId);
  } else {
    current.delete(stepId);
  }

  return {
    version: 1,
    projects: {
      ...state.projects,
      [config.projectId]: {
        completedSteps: config.milestones.map((m) => m.id).filter((id) => current.has(id)),
        updatedAt: new Date().toISOString(),
      },
    },
  };
}

export function toggleProjectStep(
  state: ProjectCompanionState,
  config: ProjectCompanionConfig,
  stepId: string
): ProjectCompanionState {
  const current = new Set(getCompletedStepsForProject(state, config));
  return setProjectStepCompleted(state, config, stepId, !current.has(stepId));
}

export function resetProjectSteps(
  state: ProjectCompanionState,
  projectId: string
): ProjectCompanionState {
  const nextProjects = { ...state.projects };
  delete nextProjects[projectId];
  return {
    version: 1,
    projects: nextProjects,
  };
}

export function computeCompanionProgress(
  state: ProjectCompanionState,
  config: ProjectCompanionConfig
): CompanionProgressSummary {
  const completedSet = new Set(getCompletedStepsForProject(state, config));
  const totalCount = config.milestones.length;
  const completedCount = config.milestones.filter((m) => completedSet.has(m.id)).length;
  const percent = totalCount > 0 ? Math.round((completedCount / totalCount) * 100) : 0;
  const nextStep = config.milestones.find((m) => !completedSet.has(m.id)) ?? null;
  const stepWord = totalCount === 1 ? 'step' : 'steps';

  return {
    completedCount,
    totalCount,
    percent,
    label: `${completedCount} of ${totalCount} ${stepWord} complete`,
    nextStep,
    isAllDone: totalCount > 0 && completedCount === totalCount,
  };
}

function cleanText(raw: string | undefined): string {
  return (raw ?? '').replace(/\r\n/g, '\n').trim();
}

function formatOptionalBlock(raw: string): string {
  const lines = raw
    .split('\n')
    .map((line) => line.trim())
    .filter(Boolean);

  if (lines.length === 0) return '';
  if (lines.length === 1) return lines[0];

  // If the learner already formatted bullets or numbered items, keep them as-is.
  const alreadyList = lines.every((line) => /^([-*+]|\d+\.)\s+/.test(line));
  if (alreadyList) return lines.join('\n');

  return lines.map((line) => `- ${line}`).join('\n');
}

/**
 * Generates a complete, ready-to-use README.md without bracketed placeholders.
 * Optional sections are included only when the learner enters content for them,
 * and feature/test sections accurately reflect the learner's selections.
 */
export function generateProjectReadme(
  config: ProjectCompanionConfig,
  input: ReadmeGeneratorInput
): string {
  const projectName = cleanText(input.projectName) || config.readmeDefaults.projectName;
  const description = cleanText(input.description) || config.readmeDefaults.description;
  const whatChanged = cleanText(input.whatChanged);
  const whatLearned = cleanText(input.whatLearned);
  const nextImprovements = cleanText(input.nextImprovements);

  const features: string[] = [
    'Reads expense rows from a UTF-8 CSV file using Python\'s built-in `csv.DictReader`.',
    'Normalizes category names (trims extra spaces and standardizes casing) so `"Food"` and `" food "` combine cleanly.',
    'Calculates totals with `decimal.Decimal` instead of floating-point arithmetic to avoid rounding drift.',
    'Skips rows with blank categories, invalid numbers, or negative amounts and reports row-numbered warnings instead of crashing.',
    'Sorts categories from highest spend to lowest spend and prints grand total, item count, percentage share, and top category.',
    'Prints a clear error message to `stderr` and exits with status `1` when the input file does not exist.',
  ];

  if (input.includeCategoryFilter) {
    features.push('Supports filtering the report to a single category with `--category <name>`.');
  }

  const sections: string[] = [];

  sections.push(`# ${projectName}\n\n${description}`);

  sections.push(`## Features\n\n${features.map((f) => `- ${f}`).join('\n')}`);

  sections.push(
    `## Setup\n\n` +
      `- **Prerequisites:** ${config.prerequisites}.\n` +
      `- **Files needed:** \`expense_summary.py\`, \`expenses.csv\`${input.includeUnitTests ? ', and `test_expense_summary.py`' : ''}.\n\n` +
      `Verify Python is available, then move into your project folder:\n\n` +
      `\`\`\`bash\npython --version\ncd expense-summary\n\`\`\``
  );

  sections.push(
    `## Input CSV Format\n\n` +
      `Create an \`expenses.csv\` file with \`date,category,description,amount\` columns:\n\n` +
      `\`\`\`csv\n${config.sampleCsv}\n\`\`\`\n\n` +
      `Rows with a blank category, a non-numeric amount, or a negative amount are skipped and listed under a \`Warnings:\` section in the output.`
  );

  const usageBlocks: string[] = [
    `Run the script on the sample CSV:\n\n\`\`\`bash\n${config.runCommand}\n\`\`\``,
  ];

  if (input.includeCategoryFilter) {
    usageBlocks.push(
      `Filter the report to one category:\n\n\`\`\`bash\n${config.categoryFilterCommand}\n\`\`\``
    );
  }

  sections.push(`## Usage\n\n${usageBlocks.join('\n\n')}`);

  sections.push(
    `## Example Output\n\n` +
      `Running \`${config.runCommand}\` on the sample CSV above produces:\n\n` +
      `\`\`\`text\n${config.sampleOutput}\n\`\`\``
  );

  if (input.includeUnitTests) {
    sections.push(
      `## Running Tests\n\n` +
        `Run the built-in \`unittest\` suite to verify category normalization, \`Decimal\` totaling, invalid-row warnings, and report formatting:\n\n` +
        `\`\`\`bash\n${config.testCommand}\n\`\`\``
    );
  }

  if (whatChanged) {
    sections.push(`## What I Changed & Added\n\n${formatOptionalBlock(whatChanged)}`);
  }

  if (whatLearned) {
    sections.push(`## Design Decisions & What I Learned\n\n${formatOptionalBlock(whatLearned)}`);
  }

  if (nextImprovements) {
    sections.push(`## Next Improvements\n\n${formatOptionalBlock(nextImprovements)}`);
  }

  return `${sections.join('\n\n')}\n`;
}
