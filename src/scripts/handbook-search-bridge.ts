/**
 * Lazy-loading bridge for the global Ctrl+K / `/` command palette.
 *
 * Neither `minisearch` nor `/search-index.json` is fetched until the user actually
 * opens the search dialog, keeping initial page loads lightweight across all routes.
 */

import type { HandbookSearchEngine, SearchIndexItem } from '../lib/handbook-search';

declare global {
  interface Window {
    __getHandbookSearchEngine?: () => Promise<HandbookSearchEngine>;
  }
}

let enginePromise: Promise<HandbookSearchEngine> | null = null;

async function buildEngine(): Promise<HandbookSearchEngine> {
  const [mod, res] = await Promise.all([
    import('../lib/handbook-search'),
    fetch('/search-index.json'),
  ]);
  const entries = res.ok ? await res.json() : [];
  return mod.createHandbookSearchEngine(Array.isArray(entries) ? (entries as SearchIndexItem[]) : []);
}

if (typeof window !== 'undefined') {
  window.__getHandbookSearchEngine = () => {
    if (!enginePromise) {
      enginePromise = buildEngine().catch(async () => {
        enginePromise = null;
        const mod = await import('../lib/handbook-search');
        return mod.createHandbookSearchEngine([]);
      });
    }
    return enginePromise;
  };
}
