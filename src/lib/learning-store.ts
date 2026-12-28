/**
 * Unified Learning Store — Single source of truth for lesson completion,
 * project progress, bookmarks, recently viewed items, and search history.
 *
 * Uses BrowserLearningAdapter (localStorage) by default so Dev Handbook works
 * completely offline with zero account required. SupabaseLearningAdapter wraps
 * this same LearningStorageAdapter contract to add cloud synchronization,
 * intelligent localStorage -> cloud merge, and offline queueing.
 */

import type { BookmarkItemType } from './database.types';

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

export function classifyItemType(id: string, url: string): BookmarkItemType {
  const value = `${normalizeItemId(id)} ${url.toLowerCase()}`;
  if (value.includes('projects/') || value.includes('/projects')) return 'project';
  if (value.includes('stuck/') || value.includes('/stuck')) return 'troubleshooting';
  if (value.includes('reference/') || value.includes('/reference')) return 'reference';
  if (value.includes('tools/') || value.includes('/tools') || value.includes('free-tools')) return 'tool';
  if (value.includes('ai/') || value.includes('/ai')) return 'ai';
  return 'lesson';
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
    ].slice(0, 50),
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
    recentlyViewed: [{ ...item, id, timestamp: new Date().toISOString() }, ...filtered].slice(0, 12),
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

function parseTimeMs(iso?: string): number {
  if (!iso) return 0;
  const ms = Date.parse(iso);
  return Number.isNaN(ms) ? 0 : ms;
}

/**
 * Intelligent merge for localStorage -> Supabase sign-in migration.
 * - Completed IDs: union of local and cloud (never silently drops local or cloud completions).
 * - Bookmarks: deduplicated by normalized ID, retaining the newest timestamp (max 50).
 * - Recently viewed: deduplicated by normalized ID, sorted newest-first (max 12).
 * - Search history: deduplicated case-insensitively, preserving local recency first (max 8).
 */
export function mergeLearningStates(local: LearningState, cloud: LearningState): LearningState {
  const completedSet = new Set<string>();
  for (const id of [...cloud.completed, ...local.completed]) {
    const clean = normalizeItemId(id);
    if (clean) completedSet.add(clean);
  }

  const bookmarkMap = new Map<string, TrackedItem>();
  for (const item of [...cloud.bookmarks, ...local.bookmarks]) {
    const id = normalizeItemId(item.id);
    if (!id) continue;
    const normalized: TrackedItem = {
      id,
      title: item.title || id,
      url: item.url.startsWith('/') ? item.url : `/${id}`,
      sectionLabel: item.sectionLabel || 'Handbook',
      timestamp: item.timestamp || new Date().toISOString(),
    };
    const existing = bookmarkMap.get(id);
    if (!existing || parseTimeMs(normalized.timestamp) >= parseTimeMs(existing.timestamp)) {
      bookmarkMap.set(id, normalized);
    }
  }
  const bookmarks = Array.from(bookmarkMap.values())
    .sort((a, b) => parseTimeMs(b.timestamp) - parseTimeMs(a.timestamp))
    .slice(0, 50);

  const recentMap = new Map<string, TrackedItem>();
  for (const item of [...cloud.recentlyViewed, ...local.recentlyViewed]) {
    const id = normalizeItemId(item.id);
    if (!id) continue;
    const normalized: TrackedItem = {
      id,
      title: item.title || id,
      url: item.url.startsWith('/') ? item.url : `/${id}`,
      sectionLabel: item.sectionLabel || 'Handbook',
      timestamp: item.timestamp || new Date().toISOString(),
    };
    const existing = recentMap.get(id);
    if (!existing || parseTimeMs(normalized.timestamp) >= parseTimeMs(existing.timestamp)) {
      recentMap.set(id, normalized);
    }
  }
  const recentlyViewed = Array.from(recentMap.values())
    .sort((a, b) => parseTimeMs(b.timestamp) - parseTimeMs(a.timestamp))
    .slice(0, 12);

  const searchSeen = new Set<string>();
  const searchHistory: string[] = [];
  for (const q of [...local.searchHistory, ...cloud.searchHistory]) {
    const clean = q.trim();
    const key = clean.toLowerCase();
    if (clean.length >= 2 && !searchSeen.has(key)) {
      searchSeen.add(key);
      searchHistory.push(clean);
    }
    if (searchHistory.length >= 8) break;
  }

  return {
    version: 2,
    completed: Array.from(completedSet),
    bookmarks,
    recentlyViewed,
    searchHistory,
  };
}

/**
 * Computes real daily/weekly counts and learning streak from actual ISO timestamps.
 * Never fabricates activity.
 */
export function computeActivityMetrics(timestamps: string[], now: Date = new Date()) {
  const validDates = timestamps
    .map((ts) => new Date(ts))
    .filter((d) => !Number.isNaN(d.getTime()));

  const toDayKey = (d: Date) => d.toISOString().slice(0, 10);
  const todayKey = toDayKey(now);
  const sevenDaysAgoMs = now.getTime() - 7 * 24 * 60 * 60 * 1000;

  let todayCount = 0;
  let weekCount = 0;
  const uniqueDays = new Set<string>();

  for (const d of validDates) {
    const key = toDayKey(d);
    uniqueDays.add(key);
    if (key === todayKey) todayCount += 1;
    if (d.getTime() >= sevenDaysAgoMs) weekCount += 1;
  }

  const sortedDays = Array.from(uniqueDays).sort();
  let longestStreak = 0;
  let run = 0;
  let prevDayMs: number | null = null;

  for (const day of sortedDays) {
    const dayMs = Date.parse(`${day}T00:00:00Z`);
    if (prevDayMs !== null && dayMs - prevDayMs === 86_400_000) {
      run += 1;
    } else {
      run = 1;
    }
    if (run > longestStreak) longestStreak = run;
    prevDayMs = dayMs;
  }

  // Current streak counts backward from today (or yesterday if user hasn't studied today yet)
  let currentStreak = 0;
  const cursor = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()));
  if (!uniqueDays.has(toDayKey(cursor))) {
    cursor.setUTCDate(cursor.getUTCDate() - 1);
  }
  while (uniqueDays.has(toDayKey(cursor))) {
    currentStreak += 1;
    cursor.setUTCDate(cursor.getUTCDate() - 1);
  }

  return {
    todayCount,
    weekCount,
    activeDays: uniqueDays.size,
    currentStreak,
    longestStreak,
  };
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

export class BrowserLearningAdapter implements LearningStorageAdapter {
  readonly kind = 'browser' as const;

  load(): LearningState {
    if (typeof window === 'undefined') return createEmptyState();
    try {
      const state = parseOrMigrateState(
        window.localStorage.getItem(LEARNING_STORAGE_KEY),
        window.localStorage.getItem(LEGACY_PROGRESS_KEY)
      );
      return state;
    } catch {
      return createEmptyState();
    }
  }

  save(state: LearningState): void {
    if (typeof window === 'undefined') return;
    try {
      window.localStorage.setItem(LEARNING_STORAGE_KEY, JSON.stringify(state));
    } catch {
      // localStorage disabled or quota exceeded
    }
  }
}

export interface SupabaseSyncConfig {
  url: string;
  publishableKey: string;
  tableName: 'user_learning_state';
}
