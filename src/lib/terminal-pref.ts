/**
 * Single source of truth for the PowerShell / Bash terminal switcher.
 *
 * - Guests: stored in `localStorage` under `dev-handbook:terminal:v1`.
 * - Signed-in users: synced with `public.user_preferences.preferred_terminal`.
 * - Updates all `.shell-block` command pairs and `TerminalAnatomyVisual` on the page,
 *   ensuring every Copy button copies the currently displayed variant.
 */

export type TerminalShell = 'powershell' | 'bash';

export const TERMINAL_STORAGE_KEY = 'dev-handbook:terminal:v1';

export function normalizeShell(raw: string | null | undefined): TerminalShell {
  return raw === 'bash' ? 'bash' : 'powershell';
}

export function loadLocalTerminal(): TerminalShell {
  if (typeof window === 'undefined') return 'powershell';
  try {
    return normalizeShell(window.localStorage.getItem(TERMINAL_STORAGE_KEY));
  } catch {
    return 'powershell';
  }
}

export function saveLocalTerminal(shell: TerminalShell): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(TERMINAL_STORAGE_KEY, shell);
  } catch {
    // storage disabled
  }
}

export function getActiveShellCommandText(blockEl: Element, shell: TerminalShell): string {
  const activePane =
    blockEl.querySelector<HTMLElement>(`[data-shell-pane="${shell}"]`) ||
    blockEl.querySelector<HTMLElement>('[data-shell-pane]');
  if (!activePane) return '';
  const code = activePane.querySelector('code');
  return (code ? code.textContent : activePane.textContent || '').trim();
}

export function applyTerminalShellToDocument(shell: TerminalShell): void {
  if (typeof document === 'undefined') return;
  document.documentElement.dataset.shell = shell;

  // Update all shell selector toggle buttons
  document.querySelectorAll<HTMLButtonElement>('[data-shell-choice]').forEach((btn) => {
    const isSelected = btn.dataset.shellChoice === shell;
    btn.setAttribute('aria-pressed', String(isSelected));
  });

  // Update all paired shell command blocks
  document.querySelectorAll<HTMLElement>('[data-shell-block]').forEach((block) => {
    const panes = Array.from(block.querySelectorAll<HTMLElement>('[data-shell-pane]'));
    const hasExact = panes.some((p) => p.dataset.shellPane === shell);

    panes.forEach((pane) => {
      if (hasExact) {
        pane.hidden = pane.dataset.shellPane !== shell;
      } else {
        // Single-shell block stays visible with its explicit shell-only badge
        pane.hidden = false;
      }
    });

    const activeLabel = block.querySelector<HTMLElement>('[data-shell-active-label]');
    if (activeLabel && hasExact) {
      activeLabel.textContent = shell === 'bash' ? 'Bash / Zsh (macOS / Linux)' : 'Windows PowerShell';
    }
  });

  // Sync TerminalAnatomyVisual if present on Setup page
  const visualTarget = shell === 'bash' ? 'bash' : 'ps';
  document.querySelectorAll<HTMLButtonElement>('[data-term-shell]').forEach((btn) => {
    const match = btn.getAttribute('data-term-shell') === visualTarget;
    btn.setAttribute('aria-pressed', String(match));
  });
  const promptEl = document.getElementById('term-prompt-text');
  const chromeEl = document.getElementById('term-chrome-label');
  const folderEl = document.getElementById('term-legend-folder');
  if (promptEl && chromeEl && folderEl) {
    if (shell === 'bash') {
      promptEl.textContent = 'you@laptop:~/dev-practice$';
      chromeEl.textContent = 'Bash / Zsh — ~/dev-practice';
      folderEl.textContent = '~/dev-practice';
    } else {
      promptEl.textContent = 'PS C:\\Users\\you\\dev-practice>';
      chromeEl.textContent = 'PowerShell — dev-practice';
      folderEl.textContent = 'C:\\Users\\you\\dev-practice';
    }
  }
}

export function initShellSwitchers(onChange?: (shell: TerminalShell) => void): TerminalShell {
  const initial = loadLocalTerminal();
  applyTerminalShellToDocument(initial);

  // Wire selector buttons
  document.querySelectorAll<HTMLButtonElement>('[data-shell-choice]').forEach((btn) => {
    if (btn.dataset.shellBound === '1') return;
    btn.dataset.shellBound = '1';
    btn.addEventListener('click', () => {
      const next = normalizeShell(btn.dataset.shellChoice);
      saveLocalTerminal(next);
      applyTerminalShellToDocument(next);
      window.dispatchEvent(new CustomEvent('dev-handbook:terminal-changed', { detail: { shell: next } }));
      onChange?.(next);
    });
  });

  // Wire Copy buttons on every .shell-block so they ALWAYS copy the active visible variant
  document.querySelectorAll<HTMLElement>('[data-shell-block]').forEach((block) => {
    const copyBtn = block.querySelector<HTMLButtonElement>('[data-shell-copy]');
    if (!copyBtn || copyBtn.dataset.shellCopyBound === '1') return;
    copyBtn.dataset.shellCopyBound = '1';
    copyBtn.addEventListener('click', async () => {
      const currentShell = normalizeShell(document.documentElement.dataset.shell || loadLocalTerminal());
      const text = getActiveShellCommandText(block, currentShell);
      if (!text) return;
      try {
        await navigator.clipboard.writeText(text);
        copyBtn.textContent = 'Copied!';
        window.setTimeout(() => {
          copyBtn.textContent = 'Copy';
        }, 1500);
      } catch {
        copyBtn.textContent = 'Select & copy';
        window.setTimeout(() => {
          copyBtn.textContent = 'Copy';
        }, 1500);
      }
    });
  });

  return initial;
}
