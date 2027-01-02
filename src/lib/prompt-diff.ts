/**
 * Accessible word-level diff utilities for Dev Handbook Prompt Coach.
 *
 * Uses `diff` (jsdiff, BSD-3-Clause) with `diffWordsWithSpace` so whitespace—including
 * missing-space fixes like `loginpage` -> `login page` and line breaks—is preserved accurately.
 */

import { diffWordsWithSpace } from 'diff';

export interface DiffSegment {
  kind: 'unchanged' | 'added' | 'removed';
  value: string;
}

export interface PromptDiffResult {
  segments: DiffSegment[];
  addedWords: number;
  removedWords: number;
  hasChanges: boolean;
}

function countNonWhitespaceTokens(text: string): number {
  const trimmed = text.trim();
  if (!trimmed) return 0;
  return trimmed.split(/\s+/).filter(Boolean).length;
}

/**
 * Computes a whitespace-preserving word-level diff between `beforeText` and `afterText`.
 */
export function computePromptWordDiff(beforeText: string, afterText: string): PromptDiffResult {
  const rawParts = diffWordsWithSpace(beforeText || '', afterText || '');
  const segments: DiffSegment[] = [];
  let addedWords = 0;
  let removedWords = 0;

  for (const part of rawParts) {
    if (!part.value) continue;
    if (part.added) {
      segments.push({ kind: 'added', value: part.value });
      addedWords += countNonWhitespaceTokens(part.value);
    } else if (part.removed) {
      segments.push({ kind: 'removed', value: part.value });
      removedWords += countNonWhitespaceTokens(part.value);
    } else {
      segments.push({ kind: 'unchanged', value: part.value });
    }
  }

  const hasChanges = segments.some((s) => s.kind !== 'unchanged');
  return {
    segments,
    addedWords,
    removedWords,
    hasChanges,
  };
}
