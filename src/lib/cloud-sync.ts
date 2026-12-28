/**
 * Supabase-backed LearningStorageAdapter with:
 * - Intelligent localStorage <-> Supabase merge on sign-in (never silently overwrites local progress)
 * - Sync status reporting: 'local' | 'syncing' | 'synced' | 'failed'
 * - Offline preservation queue flushed automatically when connectivity returns
 * - Cloud DevLab progress synchronization
 */

import type { User } from '@supabase/supabase-js';
import { getSupabaseClient } from './supabase';
import {
  BrowserLearningAdapter,
  classifyItemType,
  createEmptyState,
  mergeLearningStates,
  normalizeItemId,
  type LearningState,
  type LearningStorageAdapter,
  type TrackedItem,
} from './learning-store';
import type { ActivityType } from './database.types';

export type SyncStatus = 'local' | 'syncing' | 'synced' | 'failed';

export interface SyncStatusEventDetail {
  status: SyncStatus;
  message: string;
  lastSyncedAt: string | null;
  pendingOffline: boolean;
}

export interface LocalDevLabRecord {
  scenarioId: string;
  completed: boolean;
  bestScore: number;
  attempts: number;
  hintsUsed: number;
  cluesInspected: number;
  achievements: string[];
  lastAttemptAt: string;
  completedAt: string | null;
}

export const PENDING_SYNC_KEY = 'dev-handbook:pending-sync:v1';
export const DEVLAB_LOCAL_KEY = 'dev-handbook:devlab:v1';

export function loadLocalDevLabMap(): Record<string, LocalDevLabRecord> {
  if (typeof window === 'undefined') return {};
  try {
    const raw = window.localStorage.getItem(DEVLAB_LOCAL_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch {
    return {};
  }
}

export function saveLocalDevLabMap(map: Record<string, LocalDevLabRecord>): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(DEVLAB_LOCAL_KEY, JSON.stringify(map));
  } catch {
    // ignore
  }
}

export function mergeDevLabRecord(
  local: LocalDevLabRecord | undefined,
  cloud: LocalDevLabRecord | undefined
): LocalDevLabRecord | null {
  if (!local && !cloud) return null;
  if (!local) return cloud!;
  if (!cloud) return local;
  const achievements = Array.from(new Set([...cloud.achievements, ...local.achievements]));
  const completed = local.completed || cloud.completed;
  return {
    scenarioId: local.scenarioId || cloud.scenarioId,
    completed,
    bestScore: Math.max(local.bestScore, cloud.bestScore),
    attempts: Math.max(local.attempts, cloud.attempts),
    hintsUsed: Math.min(local.hintsUsed, cloud.hintsUsed),
    cluesInspected: Math.max(local.cluesInspected, cloud.cluesInspected),
    achievements,
    lastAttemptAt:
      Date.parse(local.lastAttemptAt) >= Date.parse(cloud.lastAttemptAt)
        ? local.lastAttemptAt
        : cloud.lastAttemptAt,
    completedAt: local.completedAt || cloud.completedAt || (completed ? new Date().toISOString() : null),
  };
}

export class SupabaseLearningAdapter implements LearningStorageAdapter {
  readonly kind = 'supabase' as const;
  private browser = new BrowserLearningAdapter();
  private user: User | null = null;
  private status: SyncStatus = 'local';
  private message = 'Local only (saved in this browser)';
  private lastSyncedAt: string | null = null;
  private pushTimer: number | null = null;

  constructor() {
    if (typeof window !== 'undefined') {
      window.addEventListener('online', () => {
        if (this.user && this.hasPendingOfflineChanges()) {
          void this.flushPendingSync();
        }
      });
      window.addEventListener('offline', () => {
        if (this.user) {
          this.setPendingOffline(true);
          this.emitStatus('local', 'Offline — changes queued locally');
        }
      });
    }
  }

  getStatus(): SyncStatusEventDetail {
    return {
      status: this.status,
      message: this.message,
      lastSyncedAt: this.lastSyncedAt,
      pendingOffline: this.hasPendingOfflineChanges(),
    };
  }

  setUser(user: User | null): void {
    this.user = user;
    if (!user) {
      this.lastSyncedAt = null;
      this.emitStatus('local', 'Local only');
    }
  }

  load(): LearningState {
    return this.browser.load();
  }

  save(state: LearningState): void {
    this.browser.save(state);
    if (!this.user) {
      this.emitStatus('local', 'Local only');
      return;
    }

    if (typeof navigator !== 'undefined' && !navigator.onLine) {
      this.setPendingOffline(true);
      this.emitStatus('local', 'Offline — queued for sync');
      return;
    }

    this.schedulePush(state);
  }

  private schedulePush(state: LearningState): void {
    if (typeof window === 'undefined') return;
    if (this.pushTimer !== null) {
      window.clearTimeout(this.pushTimer);
    }
    this.pushTimer = window.setTimeout(() => {
      this.pushTimer = null;
      void this.pushStateToCloud(state);
    }, 350);
  }

  private setPendingOffline(flag: boolean): void {
    if (typeof window === 'undefined') return;
    try {
      if (flag) window.localStorage.setItem(PENDING_SYNC_KEY, '1');
      else window.localStorage.removeItem(PENDING_SYNC_KEY);
    } catch {
      // ignore
    }
  }

  hasPendingOfflineChanges(): boolean {
    if (typeof window === 'undefined') return false;
    try {
      return window.localStorage.getItem(PENDING_SYNC_KEY) === '1';
    } catch {
      return false;
    }
  }

  private emitStatus(status: SyncStatus, message: string): void {
    this.status = status;
    this.message = message;
    if (typeof window === 'undefined') return;
    const detail: SyncStatusEventDetail = {
      status,
      message,
      lastSyncedAt: this.lastSyncedAt,
      pendingOffline: this.hasPendingOfflineChanges(),
    };
    window.dispatchEvent(new CustomEvent('dev-handbook:sync-status', { detail }));
  }

  /**
   * Intelligent localStorage -> Supabase merge executed on sign-in or manual sync.
   * Preserves local progress AND cloud progress without silently overwriting either.
   */
  async syncOnSignIn(user: User): Promise<{ merged: LearningState; mergedCount: number } | null> {
    const supabase = getSupabaseClient();
    this.user = user;
    if (!supabase) {
      this.emitStatus('local', 'Local only');
      return null;
    }

    if (typeof navigator !== 'undefined' && !navigator.onLine) {
      this.setPendingOffline(true);
      this.emitStatus('local', 'Offline — will merge when online');
      return null;
    }

    this.emitStatus('syncing', 'Syncing local & cloud progress...');

    try {
      const localState = this.browser.load();

      const [stateRes, bookmarksRes, activityRes, devLabRes] = await Promise.all([
        supabase
          .from('user_learning_state')
          .select('completed_ids, search_history, last_synced_at')
          .eq('user_id', user.id)
          .maybeSingle(),
        supabase
          .from('user_bookmarks')
          .select('item_id, title, url, section_label, created_at')
          .eq('user_id', user.id)
          .order('created_at', { ascending: false })
          .limit(50),
        supabase
          .from('user_recent_activity')
          .select('item_id, title, url, section_label, occurred_at')
          .eq('user_id', user.id)
          .eq('activity_type', 'viewed')
          .order('occurred_at', { ascending: false })
          .limit(12),
        supabase
          .from('user_dev_lab_progress')
          .select('*')
          .eq('user_id', user.id),
      ]);

      if (stateRes.error) throw stateRes.error;
      if (bookmarksRes.error) throw bookmarksRes.error;
      if (activityRes.error) throw activityRes.error;

      const cloudState: LearningState = createEmptyState();
      if (stateRes.data) {
        cloudState.completed = (stateRes.data.completed_ids || []).map(normalizeItemId).filter(Boolean);
        cloudState.searchHistory = stateRes.data.search_history || [];
      }
      cloudState.bookmarks = (bookmarksRes.data || []).map((row) => ({
        id: normalizeItemId(row.item_id),
        title: row.title,
        url: row.url,
        sectionLabel: row.section_label,
        timestamp: row.created_at,
      }));
      cloudState.recentlyViewed = (activityRes.data || []).map((row) => ({
        id: normalizeItemId(row.item_id),
        title: row.title,
        url: row.url,
        sectionLabel: row.section_label,
        timestamp: row.occurred_at,
      }));

      const merged = mergeLearningStates(localState, cloudState);
      this.browser.save(merged);

      // Persist merged learning state + bookmarks back to cloud
      await this.pushStateToCloud(merged, false);

      // Merge DevLab progress if present
      if (!devLabRes.error) {
        const localDevLab = loadLocalDevLabMap();
        const cloudDevLabRows = devLabRes.data || [];
        const allScenarioIds = new Set<string>([
          ...Object.keys(localDevLab),
          ...cloudDevLabRows.map((r) => r.scenario_id),
        ]);

        for (const scenarioId of allScenarioIds) {
          const cloudRow = cloudDevLabRows.find((r) => r.scenario_id === scenarioId);
          const cloudRec: LocalDevLabRecord | undefined = cloudRow
            ? {
                scenarioId: cloudRow.scenario_id,
                completed: cloudRow.completed,
                bestScore: cloudRow.best_score,
                attempts: cloudRow.attempts,
                hintsUsed: cloudRow.hints_used,
                cluesInspected: cloudRow.clues_inspected,
                achievements: cloudRow.achievements || [],
                lastAttemptAt: cloudRow.last_attempt_at,
                completedAt: cloudRow.completed_at,
              }
            : undefined;
          const mergedRec = mergeDevLabRecord(localDevLab[scenarioId], cloudRec);
          if (mergedRec) {
            localDevLab[scenarioId] = mergedRec;
            await supabase.from('user_dev_lab_progress').upsert(
              {
                user_id: user.id,
                scenario_id: mergedRec.scenarioId,
                completed: mergedRec.completed,
                best_score: mergedRec.bestScore,
                attempts: mergedRec.attempts,
                hints_used: mergedRec.hintsUsed,
                clues_inspected: mergedRec.cluesInspected,
                achievements: mergedRec.achievements,
                last_attempt_at: mergedRec.lastAttemptAt,
                completed_at: mergedRec.completedAt,
              },
              { onConflict: 'user_id,scenario_id' }
            );
          }
        }
        saveLocalDevLabMap(localDevLab);
      }

      this.setPendingOffline(false);
      this.lastSyncedAt = new Date().toISOString();
      this.emitStatus('synced', 'Synced to cloud');

      if (typeof window !== 'undefined') {
        window.dispatchEvent(new CustomEvent('dev-handbook:learning-updated', { detail: merged }));
      }

      return {
        merged,
        mergedCount: merged.completed.length + merged.bookmarks.length,
      };
    } catch (err) {
      this.setPendingOffline(true);
      const reason = err instanceof Error ? err.message : 'Unable to reach Supabase';
      this.emitStatus('failed', `Sync failed: ${reason}`);
      return null;
    }
  }

  async pushStateToCloud(state: LearningState, updateStatus = true): Promise<boolean> {
    const supabase = getSupabaseClient();
    if (!supabase || !this.user) return false;

    if (typeof navigator !== 'undefined' && !navigator.onLine) {
      this.setPendingOffline(true);
      if (updateStatus) this.emitStatus('local', 'Offline — queued for sync');
      return false;
    }

    if (updateStatus) this.emitStatus('syncing', 'Syncing...');

    try {
      const nowIso = new Date().toISOString();
      const { error: stateErr } = await supabase.from('user_learning_state').upsert(
        {
          user_id: this.user.id,
          completed_ids: state.completed,
          search_history: state.searchHistory.slice(0, 8),
          last_synced_at: nowIso,
        },
        { onConflict: 'user_id' }
      );
      if (stateErr) throw stateErr;

      // Sync bookmarks: upsert current items and delete removed ones
      const { data: existingRows, error: fetchBmErr } = await supabase
        .from('user_bookmarks')
        .select('item_id')
        .eq('user_id', this.user.id);
      if (fetchBmErr) throw fetchBmErr;

      const desiredIds = new Set(state.bookmarks.map((b) => normalizeItemId(b.id)));
      const toDelete = (existingRows || [])
        .map((r) => normalizeItemId(r.item_id))
        .filter((id) => !desiredIds.has(id));

      if (toDelete.length > 0) {
        const { error: delErr } = await supabase
          .from('user_bookmarks')
          .delete()
          .eq('user_id', this.user.id)
          .in('item_id', toDelete);
        if (delErr) throw delErr;
      }

      if (state.bookmarks.length > 0) {
        const rows = state.bookmarks.map((b: TrackedItem) => ({
          user_id: this.user!.id,
          item_id: normalizeItemId(b.id),
          title: b.title.slice(0, 200),
          url: b.url.startsWith('/') ? b.url : `/${normalizeItemId(b.id)}`,
          section_label: (b.sectionLabel || 'Handbook').slice(0, 80),
          item_type: classifyItemType(b.id, b.url),
        }));
        const { error: upsertBmErr } = await supabase
          .from('user_bookmarks')
          .upsert(rows, { onConflict: 'user_id,item_id' });
        if (upsertBmErr) throw upsertBmErr;
      }

      this.setPendingOffline(false);
      this.lastSyncedAt = nowIso;
      if (updateStatus) this.emitStatus('synced', 'Synced');
      return true;
    } catch (err) {
      this.setPendingOffline(true);
      const reason = err instanceof Error ? err.message : 'Sync error';
      if (updateStatus) this.emitStatus('failed', `Sync failed: ${reason}`);
      return false;
    }
  }

  async flushPendingSync(): Promise<boolean> {
    if (!this.user) return false;
    const result = await this.syncOnSignIn(this.user);
    return result !== null;
  }

  async recordActivity(entry: {
    id: string;
    title: string;
    url: string;
    sectionLabel: string;
    activityType: ActivityType;
  }): Promise<void> {
    const supabase = getSupabaseClient();
    if (!supabase || !this.user) return;
    if (typeof navigator !== 'undefined' && !navigator.onLine) return;

    try {
      await supabase.from('user_recent_activity').insert({
        user_id: this.user.id,
        item_id: normalizeItemId(entry.id),
        title: entry.title.slice(0, 200),
        url: entry.url.startsWith('/') ? entry.url : `/${normalizeItemId(entry.id)}`,
        section_label: (entry.sectionLabel || 'Handbook').slice(0, 80),
        activity_type: entry.activityType,
      });
    } catch {
      // Non-blocking activity log
    }
  }

  async saveDevLabProgress(record: LocalDevLabRecord): Promise<boolean> {
    const map = loadLocalDevLabMap();
    const merged = mergeDevLabRecord(record, map[record.scenarioId]) || record;
    map[record.scenarioId] = merged;
    saveLocalDevLabMap(map);

    const supabase = getSupabaseClient();
    if (!supabase || !this.user) return false;
    if (typeof navigator !== 'undefined' && !navigator.onLine) {
      this.setPendingOffline(true);
      this.emitStatus('local', 'Offline — DevLab progress saved locally');
      return false;
    }

    try {
      const { error } = await supabase.from('user_dev_lab_progress').upsert(
        {
          user_id: this.user.id,
          scenario_id: merged.scenarioId,
          completed: merged.completed,
          best_score: merged.bestScore,
          attempts: merged.attempts,
          hints_used: merged.hintsUsed,
          clues_inspected: merged.cluesInspected,
          achievements: merged.achievements,
          last_attempt_at: merged.lastAttemptAt,
          completed_at: merged.completedAt,
        },
        { onConflict: 'user_id,scenario_id' }
      );
      if (error) throw error;
      this.lastSyncedAt = new Date().toISOString();
      this.emitStatus('synced', 'Synced');
      return true;
    } catch {
      this.setPendingOffline(true);
      this.emitStatus('failed', 'Sync failed (saved locally)');
      return false;
    }
  }
}

export const cloudLearningAdapter = new SupabaseLearningAdapter();
