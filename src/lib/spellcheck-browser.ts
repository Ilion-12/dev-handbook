/**
 * Lazy browser-only loader for nspell + dictionary-en.
 *
 * Loaded via dynamic import ONLY on /ai/prompt-coach so the dictionary chunk
 * adds 0 bytes to the homepage, lessons, troubleshooting, or other routes.
 */

import type { SpellChecker } from './text-normalizer.ts';

let cachedPromise: Promise<SpellChecker | null> | null = null;

export function loadBrowserSpellChecker(): Promise<SpellChecker | null> {
  if (cachedPromise) return cachedPromise;
  cachedPromise = Promise.all([import('nspell'), import('virtual:dictionary-en')])
    .then(([nspellMod, dictMod]) => {
      const nspell = nspellMod.default;
      const checker = nspell({ aff: dictMod.aff, dic: dictMod.dic });
      return {
        correct: (word: string) => checker.correct(word),
        suggest: (word: string) => checker.suggest(word),
      };
    })
    .catch(() => null);
  return cachedPromise;
}
