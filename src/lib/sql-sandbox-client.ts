/**
 * Main-thread controller for the click-to-run PGlite SQL Web Worker.
 *
 * - Instantiates the worker ONLY when `start()` is explicitly invoked by the user.
 * - Enforces a query timeout and exposes `cancelAndRestart()` so users can immediately
 *   kill a runaway or infinite recursive query (`worker.terminate()`) and restore a
 *   fresh sample database without reloading the page.
 */

export interface SqlRunSuccess {
  ok: true;
  columns: string[];
  rows: Array<Record<string, unknown>>;
  affectedRows: number;
  statementCount: number;
  durationMs: number;
}

export interface SqlRunFailure {
  ok: false;
  error: string;
  timedOut?: boolean;
  cancelled?: boolean;
}

export type SqlRunResponse = SqlRunSuccess | SqlRunFailure;

interface PendingCall {
  resolve: (value: unknown) => void;
  reject: (err: Error) => void;
  timer: number | null;
}

export class SqlSandboxClient {
  private worker: Worker | null = null;
  private reqId = 0;
  private pending = new Map<number, PendingCall>();
  private ready = false;
  private readonly queryTimeoutMs: number;

  constructor(options: { queryTimeoutMs?: number } = {}) {
    this.queryTimeoutMs = options.queryTimeoutMs ?? 8000;
  }

  static isSupported(): boolean {
    return typeof window !== 'undefined' && typeof Worker !== 'undefined' && typeof WebAssembly !== 'undefined';
  }

  isReady(): boolean {
    return this.ready && this.worker !== null;
  }

  private spawnWorker(): Worker {
    const w = new Worker(new URL('../workers/sql-sandbox.worker.ts', import.meta.url), {
      type: 'module',
    });

    w.addEventListener('message', (event: MessageEvent) => {
      const data = event.data;
      if (!data || typeof data.id !== 'number') return;
      const entry = this.pending.get(data.id);
      if (!entry) return;
      this.pending.delete(data.id);
      if (entry.timer !== null) window.clearTimeout(entry.timer);

      if (data.type === 'error') {
        entry.reject(new Error(data.message || 'SQL execution failed.'));
      } else {
        entry.resolve(data);
      }
    });

    w.addEventListener('error', (err) => {
      const message = err.message || 'SQL worker encountered an unexpected error.';
      this.rejectAllPending(new Error(message));
      this.terminateWorker();
    });

    this.worker = w;
    return w;
  }

  private rejectAllPending(err: Error) {
    for (const [id, entry] of this.pending.entries()) {
      if (entry.timer !== null) window.clearTimeout(entry.timer);
      entry.reject(err);
      this.pending.delete(id);
    }
  }

  private terminateWorker() {
    if (this.worker) {
      try {
        this.worker.terminate();
      } catch {
        // ignore
      }
      this.worker = null;
    }
    this.ready = false;
  }

  private sendRequest<T>(payload: Record<string, unknown>, timeoutMs: number): Promise<T> {
    if (!this.worker) {
      return Promise.reject(new Error('SQL sandbox has not been started yet.'));
    }
    const id = ++this.reqId;
    return new Promise<T>((resolve, reject) => {
      const timer =
        timeoutMs > 0
          ? window.setTimeout(() => {
              this.pending.delete(id);
              this.terminateWorker();
              reject(new Error('__SQL_TIMEOUT__'));
            }, timeoutMs)
          : null;

      this.pending.set(id, {
        resolve: (v) => resolve(v as T),
        reject,
        timer,
      });

      this.worker?.postMessage({ ...payload, id });
    });
  }

  async start(): Promise<{ durationMs: number }> {
    if (!SqlSandboxClient.isSupported()) {
      throw new Error('This browser does not support Web Workers or WebAssembly required for in-browser PostgreSQL.');
    }
    if (this.ready && this.worker) {
      return { durationMs: 0 };
    }
    this.terminateWorker();
    this.spawnWorker();
    // Generous startup timeout (30s) for initial WASM boot on slower connections
    const res = await this.sendRequest<{ durationMs: number }>({ type: 'init' }, 30000);
    this.ready = true;
    return res;
  }

  async run(sql: string): Promise<SqlRunResponse> {
    if (!this.ready || !this.worker) {
      await this.start();
    }
    try {
      const res = await this.sendRequest<{
        columns: string[];
        rows: Array<Record<string, unknown>>;
        affectedRows: number;
        statementCount: number;
        durationMs: number;
      }>({ type: 'run', sql }, this.queryTimeoutMs);

      return {
        ok: true,
        columns: res.columns,
        rows: res.rows,
        affectedRows: res.affectedRows,
        statementCount: res.statementCount,
        durationMs: res.durationMs,
      };
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      if (msg === '__SQL_TIMEOUT__') {
        // Automatically recover with a fresh in-memory database after killing the runaway worker
        try {
          await this.start();
        } catch {
          // user can retry via Start button
        }
        return {
          ok: false,
          timedOut: true,
          error: `Query exceeded ${Math.round(this.queryTimeoutMs / 1000)} seconds and was stopped automatically. The sample database has been restarted cleanly.`,
        };
      }
      if (msg === '__SQL_CANCELLED__') {
        return {
          ok: false,
          cancelled: true,
          error: 'Query stopped and sample database restarted cleanly.',
        };
      }
      return {
        ok: false,
        error: msg,
      };
    }
  }

  async reset(): Promise<{ durationMs: number }> {
    if (!this.worker || !this.ready) {
      return this.start();
    }
    const res = await this.sendRequest<{ durationMs: number }>({ type: 'reset' }, 15000);
    return res;
  }

  /**
   * Immediately terminates a hung worker thread and boots a fresh in-memory sample DB.
   */
  async cancelAndRestart(): Promise<void> {
    this.rejectAllPending(new Error('__SQL_CANCELLED__'));
    this.terminateWorker();
    await this.start();
  }

  dispose(): void {
    this.rejectAllPending(new Error('SQL sandbox closed.'));
    this.terminateWorker();
  }
}
