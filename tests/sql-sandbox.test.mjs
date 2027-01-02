import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { PGlite } from '@electric-sql/pglite';
import {
  SAMPLE_DATABASE_SEED_SQL,
  LEFT_JOIN_BROKEN_SQL,
  LEFT_JOIN_FIXED_SQL,
  compareLeftJoinResult,
} from '../src/lib/sql-sandbox-data.ts';

test('PGlite in-memory sample database reproduces broken LEFT JOIN, fixed ON filter, SQL errors, and Reset cleanly', async () => {
  const db = new PGlite();
  try {
    await db.exec(SAMPLE_DATABASE_SEED_SQL);

    // 1. Original broken LEFT JOIN + WHERE drops Kenji and Liam (returns 2 rows)
    const brokenRes = await db.query(LEFT_JOIN_BROKEN_SQL);
    assert.equal(brokenRes.rows.length, 2);
    const brokenCmp = compareLeftJoinResult(
      brokenRes.rows,
      brokenRes.fields.map((f) => f.name)
    );
    assert.equal(brokenCmp.matchesExpected, false);
    assert.ok(brokenCmp.summary.includes('Kenji') && brokenCmp.summary.includes('Liam'));

    // 2. Fixed LEFT JOIN ... ON keeps all 4 students with NULL for Kenji & Liam
    const fixedRes = await db.query(LEFT_JOIN_FIXED_SQL);
    assert.equal(fixedRes.rows.length, 4);
    const fixedCmp = compareLeftJoinResult(
      fixedRes.rows,
      fixedRes.fields.map((f) => f.name)
    );
    assert.equal(fixedCmp.matchesExpected, true);

    // 3. Invalid SQL surfaces a readable PostgreSQL error
    await assert.rejects(
      async () => {
        await db.query('SELECT * FROM nonexistent_table;');
      },
      /nonexistent_table/i
    );

    // 4. Mutating sample data and running Reset restores exact initial 4 students + 3 submissions
    await db.exec("INSERT INTO submissions (id, student_id, title, status) VALUES (104, 4, 'Lab 1', 'graded');");
    const mutated = await db.query('SELECT COUNT(*)::int AS cnt FROM submissions;');
    assert.equal(mutated.rows[0].cnt, 4);

    await db.exec(SAMPLE_DATABASE_SEED_SQL);
    const restored = await db.query('SELECT COUNT(*)::int AS cnt FROM submissions;');
    assert.equal(restored.rows[0].cnt, 3);
  } finally {
    await db.close();
  }
});

test('SQL sandbox is lazy-loaded click-to-run, uses a Web Worker, and is mounted on both SQL lesson and LEFT JOIN lab', () => {
  const comp = fs.readFileSync(path.resolve('src/components/SqlSandbox.astro'), 'utf8');
  assert.ok(
    comp.includes("import('../lib/sql-sandbox-client')"),
    'SqlSandbox.astro must dynamically import sql-sandbox-client only after user click'
  );
  assert.ok(comp.includes('Start SQL Sandbox'), 'Missing Start SQL Sandbox click-to-load button');
  assert.ok(comp.includes('Reset sample data'), 'Missing Reset sample data button');
  assert.ok(comp.includes('Stop query'), 'Missing Stop query recovery button');

  const clientCode = fs.readFileSync(path.resolve('src/lib/sql-sandbox-client.ts'), 'utf8');
  assert.ok(clientCode.includes('new Worker('), 'SQL client must run PGlite inside a Web Worker');
  assert.ok(clientCode.includes('worker.terminate()'), 'SQL client must support terminating runaway queries');

  const workerCode = fs.readFileSync(path.resolve('src/workers/sql-sandbox.worker.ts'), 'utf8');
  assert.ok(workerCode.includes('new PGlite()'), 'Worker must instantiate PGlite strictly in memory');
  assert.equal(workerCode.includes('SUPABASE'), false, 'Sandbox must never reference Supabase or hosted databases');

  const learnPage = fs.readFileSync(path.resolve('src/pages/learn/[slug].astro'), 'utf8');
  assert.ok(learnPage.includes('SqlSandbox') && learnPage.includes('databases-sql-and-rls'));

  const labPage = fs.readFileSync(path.resolve('src/pages/stuck/debugging-lab.astro'), 'utf8');
  assert.ok(labPage.includes('SqlSandbox') && labPage.includes('sql-left-join-dropped-rows'));
});
