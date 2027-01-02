/**
 * Shared in-memory sample database schema, presets, and expected-row comparison
 * for the click-to-run PGlite SQL Sandbox (reused by both the SQL lesson and
 * the LEFT JOIN Debugging Lab).
 */

export interface SqlPreset {
  id: string;
  label: string;
  sql: string;
}

export interface SqlComparisonResult {
  matchesExpected: boolean;
  summary: string;
}

/**
 * Reuses the exact `students` and `submissions` sample tables from the LEFT JOIN Debugging Lab.
 * Strictly local, in-memory sample data — zero connection to any hosted database.
 */
export const SAMPLE_DATABASE_SEED_SQL = `
DROP TABLE IF EXISTS submissions;
DROP TABLE IF EXISTS students;

CREATE TABLE students (
  id INTEGER PRIMARY KEY,
  name TEXT NOT NULL,
  major TEXT NOT NULL
);

CREATE TABLE submissions (
  id INTEGER PRIMARY KEY,
  student_id INTEGER NOT NULL REFERENCES students(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  status TEXT NOT NULL
);

INSERT INTO students (id, name, major) VALUES
  (1, 'Maya', 'CS'),
  (2, 'Kenji', 'IT'),
  (3, 'Sofia', 'CS'),
  (4, 'Liam', 'Math');

INSERT INTO submissions (id, student_id, title, status) VALUES
  (101, 1, 'Lab 1', 'graded'),
  (102, 2, 'Lab 1', 'draft'),
  (103, 3, 'Lab 1', 'graded');
`.trim();

export const LEFT_JOIN_BROKEN_SQL = `SELECT s.name, sub.title, sub.status
FROM students s
LEFT JOIN submissions sub
  ON sub.student_id = s.id
WHERE sub.status = 'graded'
ORDER BY s.id;`;

export const LEFT_JOIN_FIXED_SQL = `SELECT s.name, sub.title, sub.status
FROM students s
LEFT JOIN submissions sub
  ON sub.student_id = s.id
  AND sub.status = 'graded'
ORDER BY s.id;`;

export const LEFT_JOIN_EXPECTED_ROWS: Array<Record<string, unknown>> = [
  { name: 'Maya', title: 'Lab 1', status: 'graded' },
  { name: 'Kenji', title: null, status: null },
  { name: 'Sofia', title: 'Lab 1', status: 'graded' },
  { name: 'Liam', title: null, status: null },
];

export const LAB_SQL_PRESETS: SqlPreset[] = [
  {
    id: 'broken-where',
    label: 'Original query (drops rows)',
    sql: LEFT_JOIN_BROKEN_SQL,
  },
  {
    id: 'fixed-on',
    label: 'Move filter into ON',
    sql: LEFT_JOIN_FIXED_SQL,
  },
  {
    id: 'inspect-tables',
    label: 'Inspect all students',
    sql: 'SELECT * FROM students ORDER BY id;',
  },
];

export const LESSON_SQL_PRESETS: SqlPreset[] = [
  {
    id: 'left-join-counts',
    label: 'LEFT JOIN + COUNT',
    sql: `SELECT
  s.name,
  COUNT(sub.id) AS submission_count
FROM students s
LEFT JOIN submissions sub
  ON sub.student_id = s.id
GROUP BY s.id, s.name
ORDER BY s.id;`,
  },
  {
    id: 'graded-in-on',
    label: 'Graded filter in ON',
    sql: LEFT_JOIN_FIXED_SQL,
  },
  {
    id: 'broken-where',
    label: 'Try the WHERE trap',
    sql: LEFT_JOIN_BROKEN_SQL,
  },
  {
    id: 'insert-demo',
    label: 'Insert a new submission',
    sql: `INSERT INTO submissions (id, student_id, title, status)
VALUES (104, 4, 'Lab 1', 'graded');

SELECT s.name, sub.title, sub.status
FROM students s
LEFT JOIN submissions sub
  ON sub.student_id = s.id
ORDER BY s.id;`,
  },
];

function normalizeCell(val: unknown): string {
  if (val === null || val === undefined) return 'NULL';
  return String(val);
}

/**
 * Compares live SQL query rows against the LEFT JOIN lab's 4 expected student rows.
 */
export function compareLeftJoinResult(
  rows: Array<Record<string, unknown>>,
  columns: string[]
): SqlComparisonResult {
  const lowerCols = columns.map((c) => c.toLowerCase());
  const requiredCols = ['name', 'title', 'status'];
  const missingCols = requiredCols.filter((c) => !lowerCols.includes(c));
  if (missingCols.length > 0) {
    return {
      matchesExpected: false,
      summary: `Expected columns (name, title, status) to compare against the lab goal; missing: ${missingCols.join(', ')}.`,
    };
  }

  const pick = (row: Record<string, unknown>, col: string) => {
    const key = Object.keys(row).find((k) => k.toLowerCase() === col);
    return key ? row[key] : undefined;
  };

  if (rows.length === LEFT_JOIN_EXPECTED_ROWS.length) {
    const allMatch = LEFT_JOIN_EXPECTED_ROWS.every((exp, idx) => {
      const actual = rows[idx];
      return (
        normalizeCell(pick(actual, 'name')) === normalizeCell(exp.name) &&
        normalizeCell(pick(actual, 'title')) === normalizeCell(exp.title) &&
        normalizeCell(pick(actual, 'status')) === normalizeCell(exp.status)
      );
    });
    if (allMatch) {
      return {
        matchesExpected: true,
        summary: 'Matches expected output (4 of 4 rows: Maya, Kenji with NULL, Sofia, and Liam with NULL).',
      };
    }
  }

  const actualNames = new Set(rows.map((r) => normalizeCell(pick(r, 'name'))));
  const missingStudents = LEFT_JOIN_EXPECTED_ROWS.map((r) => String(r.name)).filter((n) => !actualNames.has(n));

  if (missingStudents.length > 0) {
    return {
      matchesExpected: false,
      summary: `Returned ${rows.length} row${rows.length === 1 ? '' : 's'} — missing ${missingStudents.join(' and ')} from the expected 4-student output.`,
    };
  }

  return {
    matchesExpected: false,
    summary: `Returned ${rows.length} row${rows.length === 1 ? '' : 's'}, which differs from the expected 4 graded/NULL rows. Check your ON filter and ORDER BY s.id.`,
  };
}
