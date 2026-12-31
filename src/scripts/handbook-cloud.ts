/**
 * Global client bridge loaded once in HandbookLayout.
 * Connects the existing zero-account localStorage UI to Supabase Auth + Cloud Sync
 * as a pure progressive enhancement.
 */

import type { User } from '@supabase/supabase-js';
import { getSupabaseClient, isSupabaseConfigured } from '../lib/supabase';
import {
  cloudLearningAdapter,
  type SyncStatusEventDetail,
} from '../lib/cloud-sync';
import type { LearningState } from '../lib/learning-store';
import {
  applyTerminalShellToDocument,
  initShellSwitchers,
  normalizeShell,
  saveLocalTerminal,
  type TerminalShell,
} from '../lib/terminal-pref';

declare global {
  interface Window {
    __devHandbookStore?: {
      readStore: () => LearningState;
      writeStore: (state: LearningState) => void;
      syncLearningUI: () => void;
    };
    __devHandbookCloud?: {
      adapter: typeof cloudLearningAdapter;
      getUser: () => User | null;
      syncNow: () => Promise<boolean>;
      notifyLocalMutation: (
        state: LearningState,
        activity?: {
          id: string;
          title: string;
          url: string;
          sectionLabel: string;
          activityType: 'viewed' | 'completed' | 'bookmarked' | 'devlab_completed';
        }
      ) => void;
    };
  }
}

function getInitials(nameOrEmail: string): string {
  const clean = nameOrEmail.trim();
  if (!clean) return 'U';
  const parts = clean.split(/[\s@._-]+/).filter(Boolean);
  if (parts.length >= 2) return (parts[0][0] + parts[1][0]).toUpperCase();
  return clean.slice(0, 2).toUpperCase();
}

function updateSyncBadges(detail: SyncStatusEventDetail): void {
  const labelMap: Record<SyncStatusEventDetail['status'], string> = {
    local: detail.pendingOffline ? 'Offline queue' : 'Local only',
    syncing: 'Syncing…',
    synced: 'Synced',
    failed: 'Sync failed',
  };

  document.querySelectorAll<HTMLElement>('[data-sync-status-pill]').forEach((el) => {
    el.setAttribute('data-sync-state', detail.status);
    el.textContent = labelMap[detail.status];
    el.title = detail.message;
  });

  document.querySelectorAll<HTMLElement>('[data-sync-status-detail]').forEach((el) => {
    el.textContent = detail.message;
  });
}

async function refreshUnreadBadge(userId: string): Promise<void> {
  const supabase = getSupabaseClient();
  if (!supabase) return;
  try {
    const { count } = await supabase
      .from('notifications')
      .select('id', { count: 'exact', head: true })
      .eq('user_id', userId)
      .is('read_at', null);

    const unread = count ?? 0;
    document.querySelectorAll<HTMLElement>('[data-unread-badge]').forEach((el) => {
      if (unread > 0) {
        el.hidden = false;
        el.textContent = unread > 9 ? '9+' : String(unread);
      } else {
        el.hidden = true;
        el.textContent = '';
      }
    });
  } catch {
    // Non-blocking
  }
}

async function initCloudBridge(): Promise<void> {
  const signInLink = document.getElementById('header-signin-link') as HTMLAnchorElement | null;
  const accountWrap = document.getElementById('header-account-wrap') as HTMLElement | null;
  const accountBtn = document.getElementById('header-account-btn') as HTMLButtonElement | null;
  const accountMenu = document.getElementById('header-account-menu') as HTMLElement | null;
  const avatarEl = document.getElementById('header-account-avatar') as HTMLElement | null;
  const accountEmailEl = document.getElementById('header-account-email') as HTMLElement | null;
  const headerSignOutBtn = document.getElementById('header-signout-btn') as HTMLButtonElement | null;
  const headerSyncBtn = document.getElementById('header-sync-now-btn') as HTMLButtonElement | null;

  let currentUser: User | null = null;
  let syncedUserId: string | null = null;

  async function savePreferredTerminalCloud(shell: TerminalShell): Promise<void> {
    const client = getSupabaseClient();
    if (!client || !currentUser) return;
    if (typeof navigator !== 'undefined' && !navigator.onLine) return;
    try {
      await client
        .from('user_preferences')
        .upsert({ user_id: currentUser.id, preferred_terminal: shell }, { onConflict: 'user_id' });
    } catch {
      // Non-blocking preference sync
    }
  }

  // Initialize PowerShell / Bash switchers on every page (guest localStorage + cloud sync when signed in)
  initShellSwitchers((nextShell) => {
    void savePreferredTerminalCloud(nextShell);
  });

  function renderAuthHeader(user: User | null): void {
    currentUser = user;
    if (signInLink) signInLink.hidden = Boolean(user);
    if (accountWrap) accountWrap.hidden = !user;

    if (user) {
      const displayName =
        (typeof user.user_metadata?.display_name === 'string' && user.user_metadata.display_name) ||
        user.email ||
        'Account';
      if (avatarEl) avatarEl.textContent = getInitials(displayName);
      if (accountEmailEl) accountEmailEl.textContent = user.email || displayName;
    } else {
      document.querySelectorAll<HTMLElement>('[data-unread-badge]').forEach((el) => {
        el.hidden = true;
      });
    }
  }

  // Dropdown toggle behavior
  if (accountBtn && accountMenu) {
    accountBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      const isOpen = !accountMenu.hidden;
      accountMenu.hidden = isOpen;
      accountBtn.setAttribute('aria-expanded', String(!isOpen));
    });

    document.addEventListener('click', (e) => {
      if (!accountWrap?.contains(e.target as Node)) {
        accountMenu.hidden = true;
        accountBtn.setAttribute('aria-expanded', 'false');
      }
    });

    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && !accountMenu.hidden) {
        accountMenu.hidden = true;
        accountBtn.setAttribute('aria-expanded', 'false');
        accountBtn.focus();
      }
    });
  }

  window.addEventListener('dev-handbook:sync-status', (e) => {
    const detail = (e as CustomEvent<SyncStatusEventDetail>).detail;
    if (detail) updateSyncBadges(detail);
  });

  window.addEventListener('dev-handbook:learning-updated', () => {
    window.__devHandbookStore?.syncLearningUI();
  });

  // Expose cloud bridge to inline scripts & pages
  window.__devHandbookCloud = {
    adapter: cloudLearningAdapter,
    getUser: () => currentUser,
    syncNow: async () => {
      if (!currentUser) return false;
      const result = await cloudLearningAdapter.syncOnSignIn(currentUser);
      if (result) {
        window.__devHandbookStore?.syncLearningUI();
        void refreshUnreadBadge(currentUser.id);
      }
      return result !== null;
    },
    notifyLocalMutation: (state, activity) => {
      cloudLearningAdapter.save(state);
      if (activity && currentUser) {
        void cloudLearningAdapter.recordActivity(activity);
      }
    },
  };

  updateSyncBadges(cloudLearningAdapter.getStatus());

  if (!isSupabaseConfigured()) {
    renderAuthHeader(null);
    return;
  }

  const supabase = getSupabaseClient();
  if (!supabase) {
    renderAuthHeader(null);
    return;
  }

  async function handleSignedInUser(user: User): Promise<void> {
    renderAuthHeader(user);
    cloudLearningAdapter.setUser(user);

    if (syncedUserId !== user.id) {
      syncedUserId = user.id;
      await cloudLearningAdapter.syncOnSignIn(user);
      window.__devHandbookStore?.syncLearningUI();

      // Load user's saved preferred_terminal from Supabase user_preferences
      if (supabase) {
        try {
          const { data: prefRow } = await supabase
            .from('user_preferences')
            .select('preferred_terminal')
            .eq('user_id', user.id)
            .maybeSingle();
          if (prefRow?.preferred_terminal) {
            const shell = normalizeShell(prefRow.preferred_terminal);
            saveLocalTerminal(shell);
            applyTerminalShellToDocument(shell);
          }
        } catch {
          // Non-blocking
        }
      }

      // Log current page view if tracked
      const trackRaw = document.body.getAttribute('data-track-lesson');
      if (trackRaw) {
        try {
          const lesson = JSON.parse(trackRaw);
          void cloudLearningAdapter.recordActivity({
            id: lesson.id,
            title: lesson.title,
            url: lesson.url,
            sectionLabel: lesson.sectionLabel,
            activityType: 'viewed',
          });
        } catch {
          // ignore
        }
      }
    }

    void refreshUnreadBadge(user.id);
  }

  const { data } = await supabase.auth.getSession();
  if (data.session?.user) {
    await handleSignedInUser(data.session.user);
  } else {
    renderAuthHeader(null);
    cloudLearningAdapter.setUser(null);
  }

  supabase.auth.onAuthStateChange((_event, session) => {
    if (session?.user) {
      void handleSignedInUser(session.user);
    } else {
      syncedUserId = null;
      renderAuthHeader(null);
      cloudLearningAdapter.setUser(null);
    }
  });

  if (headerSyncBtn) {
    headerSyncBtn.addEventListener('click', async () => {
      if (!currentUser) return;
      headerSyncBtn.disabled = true;
      await cloudLearningAdapter.syncOnSignIn(currentUser);
      window.__devHandbookStore?.syncLearningUI();
      await refreshUnreadBadge(currentUser.id);
      headerSyncBtn.disabled = false;
    });
  }

  if (headerSignOutBtn) {
    headerSignOutBtn.addEventListener('click', async () => {
      await supabase.auth.signOut();
      if (accountMenu) accountMenu.hidden = true;
      window.location.href = '/';
    });
  }
}

void initCloudBridge();
