/**
 * Dedicated Web Worker running PGlite (PostgreSQL compiled to WebAssembly)
 * strictly in memory against the handbook's isolated sample database.
 *
 * Keeps all SQL compilation and execution off the main UI thread so heavy
 * queries never freeze scrolling or buttons — and allows instant termination
 * (`worker.terminate()`) to recover from runaway or infinite recursive queries.
 */

import { PGlite } from '@electric-sql/pglite';
import { SAMPLE_DATABASE_SEED_SQL } from '../lib/sql-sandbox-data';

type WorkerRequest =
  | { type: 'init'; id: number }
  | { type: 'run'; id: number; sql: string }
  | { type: 'reset'; id: number };

let db: PGlite | null = null;

async function ensureDatabase(): Promise<PGlite> {
  if (!db) {
    // Strictly in-memory (no dataDir -> never touches IndexedDB, OPFS, or any hosted DB)
    db = new PGlite();
    await db.waitReady;
    await db.exec(SAMPLE_DATABASE_SEED_SQL);
  }
  return db;
}

async function resetDatabase(): Promise<void> {
  if (db) {
    try {
      await db.close();
    } catch {
      // ignore close errors on reset
    }
    db = null;
  }
  await ensureDatabase();
}

self.addEventListener('message', async (event: MessageEvent<WorkerRequest>) => {
  const msg = event.data;
  if (!msg) return;

  try {
    if (msg.type === 'init') {
      const start = performance.now();
      await ensureDatabase();
      const durationMs = Math.round(performance.now() - start);
      self.postMessage({ type: 'ready', id: msg.id, durationMs });
      return;
    }

    if (msg.type === 'reset') {
      const start = performance.now();
      await resetDatabase();
      const durationMs = Math.round(performance.now() - start);
      self.postMessage({ type: 'reset-done', id: msg.id, durationMs });
      return;
    }

    if (msg.type === 'run') {
      const trimmed = String(msg.sql || '').trim();
      if (!trimmed) {
        self.postMessage({
          type: 'error',
          id: msg.id,
          message: 'Enter a SQL query before clicking Run SQL.',
        });
        return;
      }

      const instance = await ensureDatabase();
      const start = performance.now();
      const results = await instance.exec(trimmed);
      const durationMs = Math.round(performance.now() - start);

      // Prefer the last statement that returned columns/rows; otherwise summarize affected rows
      const lastWithFields = [...results].reverse().find((r) => r.fields && r.fields.length > 0);
      const lastResult = lastWithFields || results[results.length - 1];

      const columns = lastResult?.fields ? lastResult.fields.map((f) => f.name) : [];
      const rows = lastResult?.rows ? (lastResult.rows as Array<Record<string, unknown>>) : [];
      const affectedRows = results.reduce((sum, r) => sum + (typeof r.affectedRows === 'number' ? r.affectedRows : 0), 0);

      self.postMessage({
        type: 'result',
        id: msg.id,
        columns,
        rows,
        affectedRows,
        statementCount: results.length,
        durationMs,
      });
    }
  } catch (err) {
    const rawMsg = err instanceof Error ? err.message : String(err);
    self.postMessage({
      type: 'error',
      id: msg.id,
      message: rawMsg || 'SQL execution failed.',
    });
  }
});
