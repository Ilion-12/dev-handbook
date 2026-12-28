/**
 * Unified Learning Store — Single source of truth for lesson completion,
 * project progress, bookmarks, recently viewed items, and search history.
 *
 * Uses BrowserLearningAdapter (localStorage) by default so Dev Handbook works
 * completely offline with zero account required. Structured around the
 * LearningStorageAdapter interface so Supabase cloud sync can plug in later
 * without changing any page or UI component.
 */

export interface TrackedItem {
  id: string;
  title: string;
  url: string;
  sectionLabel: string;
  timestamp: string;
}

export interface LearningState {
  version: 2;
  completed: string[];
  bookmarks: TrackedItem[];
  recentlyViewed: TrackedItem[];
  searchHistory: string[];
}

export interface LearningStorageAdapter {
  readonly kind: 'browser' | 'supabase';
  load(): LearningState;
  save(state: LearningState): void;
}

export const LEARNING_STORAGE_KEY = 'dev-handbook:learning:v2';
export const LEGACY_PROGRESS_KEY = 'dev-handbook:progress:v1';

export function normalizeItemId(rawId: string): string {
  return rawId.trim().replace(/^\/+|\/+$/g, '').toLowerCase();
}

export function createEmptyState(): LearningState {
  return {
    version: 2,
    completed: [],
    bookmarks: [],
    recentlyViewed: [],
    searchHistory: [],
  };
}

/**
 * Computes consistent completion counts for any group of IDs.
 * Supports alternative tracks joined with `|` (e.g. `start-here/python|start-here/js`)
 * where completing either alternative completes that step.
 */
export function computeProgress(completedIds: Iterable<string>, trackedSpecs: string[]) {
  const completedSet = new Set(Array.from(completedIds, normalizeItemId));
  const cleanSpecs = trackedSpecs.map((s) => s.trim()).filter(Boolean);
  let done = 0;

  for (const spec of cleanSpecs) {
    const alternatives = spec.split('|').map(normalizeItemId).filter(Boolean);
    if (alternatives.some((id) => completedSet.has(id))) {
      done += 1;
    }
  }

  const total = cleanSpecs.length;
  const percent = total > 0 ? Math.round((done / total) * 100) : 0;
  return { done, total, percent };
}

export function isSpecCompleted(completedIds: Iterable<string>, spec: string): boolean {
  const completedSet = new Set(Array.from(completedIds, normalizeItemId));
  return spec
    .split('|')
    .map(normalizeItemId)
    .filter(Boolean)
    .some((id) => completedSet.has(id));
}

export function toggleCompleted(state: LearningState, rawId: string): LearningState {
  const id = normalizeItemId(rawId);
  if (!id) return state;
  const set = new Set(state.completed.map(normalizeItemId));
  if (set.has(id)) {
    set.delete(id);
  } else {
    set.add(id);
  }
  return { ...state, completed: Array.from(set) };
}

export function toggleBookmark(
  state: LearningState,
  item: Omit<TrackedItem, 'timestamp'>
): LearningState {
  const id = normalizeItemId(item.id);
  const exists = state.bookmarks.some((b) => normalizeItemId(b.id) === id);
  if (exists) {
    return {
      ...state,
      bookmarks: state.bookmarks.filter((b) => normalizeItemId(b.id) !== id),
    };
  }
  return {
    ...state,
    bookmarks: [
      { ...item, id, timestamp: new Date().toISOString() },
      ...state.bookmarks.filter((b) => normalizeItemId(b.id) !== id),
    ].slice(0, 30),
  };
}

export function recordRecentlyViewed(
  state: LearningState,
  item: Omit<TrackedItem, 'timestamp'>
): LearningState {
  const id = normalizeItemId(item.id);
  const filtered = state.recentlyViewed.filter((entry) => normalizeItemId(entry.id) !== id);
  return {
    ...state,
    recentlyViewed: [{ ...item, id, timestamp: new Date().toISOString() }, ...filtered].slice(0, 8),
  };
}

export function recordSearchQuery(state: LearningState, query: string): LearningState {
  const clean = query.trim();
  if (clean.length < 2) return state;
  const filtered = state.searchHistory.filter((q) => q.toLowerCase() !== clean.toLowerCase());
  return {
    ...state,
    searchHistory: [clean, ...filtered].slice(0, 8),
  };
}

export function clearSearchHistory(state: LearningState): LearningState {
  return { ...state, searchHistory: [] };
}

/**
 * Migrates legacy v1 progress (`dev-handbook:progress:v1`) into v2 cleanly.
 */
export function parseOrMigrateState(rawV2: string | null, rawV1: string | null): LearningState {
  if (rawV2) {
    try {
      const parsed = JSON.parse(rawV2);
      return {
        version: 2,
        completed: Array.isArray(parsed.completed)
          ? Array.from(new Set(parsed.completed.map((id: unknown) => normalizeItemId(String(id))).filter(Boolean)))
          : [],
        bookmarks: Array.isArray(parsed.bookmarks) ? parsed.bookmarks : [],
        recentlyViewed: Array.isArray(parsed.recentlyViewed) ? parsed.recentlyViewed : [],
        searchHistory: Array.isArray(parsed.searchHistory) ? parsed.searchHistory : [],
      };
    } catch {
      return createEmptyState();
    }
  }

  if (rawV1) {
    try {
      const legacy = JSON.parse(rawV1);
      const migrated = createEmptyState();
      if (Array.isArray(legacy.completed)) {
        migrated.completed = Array.from(
          new Set(legacy.completed.map((id: unknown) => normalizeItemId(String(id))).filter(Boolean))
        );
      }
      if (legacy.lastVisited && legacy.lastVisited.url && legacy.lastVisited.id) {
        migrated.recentlyViewed = [
          {
            id: normalizeItemId(String(legacy.lastVisited.id)),
            title: String(legacy.lastVisited.title || 'Last lesson'),
            url: String(legacy.lastVisited.url),
            sectionLabel: String(legacy.lastVisited.sectionLabel || 'Continue reading'),
            timestamp: String(legacy.lastVisited.visitedAt || new Date().toISOString()),
          },
        ];
      }
      return migrated;
    } catch {
      return createEmptyState();
    }
  }

  return createEmptyState();
}

/**
 * Future backend readiness: contract for optional Supabase cloud synchronization.
 * Not active in the zero-account static release.
 */
export interface FutureSupabaseSyncConfig {
  url: string;
  publishableKey: string;
  tableName: 'user_learning_state';
}
