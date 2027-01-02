/**
 * Typo-tolerant global search engine for Dev Handbook powered by MiniSearch (MIT, zero deps).
 *
 * - Lazy-loaded only when the user opens the Ctrl+K / `/` command palette.
 * - Preserves exact title and technical signature ranking (`CORS`, `EADDRINUSE`, `non-fast-forward`)
 *   while adding fuzzy tolerance for misspellings (`postgress`, `authetication`, `pyhton`).
 * - Returns matched indexed terms so the UI can highlight both exact and fuzzy-matched words.
 */

import MiniSearch from 'minisearch';

export interface SearchIndexItem {
  id: string;
  title: string;
  description: string;
  section: string;
  stage?: string;
  level?: string;
  url: string;
  headings?: string[];
  keywords?: string[];
  errorPhrases?: string[];
}

export interface SearchFilters {
  category?: string;
  level?: string;
  limit?: number;
}

export interface RankedSearchResult {
  item: SearchIndexItem;
  score: number;
  matchedTerms: string[];
  isFuzzyFallback: boolean;
}

interface IndexedDoc {
  id: string;
  title: string;
  description: string;
  section: string;
  stage: string;
  level: string;
  headingsText: string;
  keywordsText: string;
  errorPhrasesText: string;
}

function tokenizeSearchText(text: string): string[] {
  const lower = String(text || '').toLowerCase();
  const base = lower.match(/[a-z0-9_+#.-]+/g) || [];
  const tokens = new Set<string>();
  for (const tok of base) {
    const trimmed = tok.replace(/^[.-]+|[.-]+$/g, '');
    if (!trimmed) continue;
    tokens.add(trimmed);
    // Also index sub-parts of hyphenated/underscored/dotted identifiers (e.g. non-fast-forward, ERR_MODULE_NOT_FOUND)
    if (/[-_./]/.test(trimmed)) {
      for (const part of trimmed.split(/[-_./]+/)) {
        if (part.length >= 2) tokens.add(part);
      }
    }
  }
  return Array.from(tokens);
}

function exactPhraseBonus(item: SearchIndexItem, rawLower: string, queryTokens: string[]): number {
  let bonus = 0;
  const title = (item.title || '').toLowerCase();
  const desc = (item.description || '').toLowerCase();
  const keywords = (item.keywords || []).map((k) => k.toLowerCase());
  const keywordsJoined = keywords.join(' ');
  const phrases = (item.errorPhrases || []).map((p) => p.toLowerCase());
  const phrasesJoined = phrases.join(' ');
  const headingsJoined = (item.headings || []).join(' ').toLowerCase();

  // Exact match on a whole error phrase or keyword (e.g. "EADDRINUSE", "CORS")
  if (phrases.some((p) => p === rawLower) || phrasesJoined.includes(rawLower)) {
    bonus += 75;
  }
  if (title === rawLower) {
    bonus += 90;
  } else if (title.includes(rawLower)) {
    bonus += 55;
  }
  if (keywords.some((k) => k === rawLower)) {
    bonus += 42;
  } else if (keywordsJoined.includes(rawLower)) {
    bonus += 24;
  }
  if (headingsJoined.includes(rawLower)) {
    bonus += 18;
  }
  if (desc.includes(rawLower)) {
    bonus += 10;
  }

  // Boost when ALL query words appear verbatim in title/phrases/keywords
  if (queryTokens.length > 1) {
    const allInHighSignal = queryTokens.every(
      (t) => title.includes(t) || phrasesJoined.includes(t) || keywordsJoined.includes(t)
    );
    if (allInHighSignal) bonus += 28;
  }

  return bonus;
}

export class HandbookSearchEngine {
  private readonly items: SearchIndexItem[];
  private readonly byId: Map<string, SearchIndexItem>;
  private readonly mini: MiniSearch<IndexedDoc>;

  constructor(entries: SearchIndexItem[]) {
    this.items = entries;
    this.byId = new Map(entries.map((e) => [e.id, e]));

    this.mini = new MiniSearch<IndexedDoc>({
      idField: 'id',
      fields: ['errorPhrasesText', 'title', 'keywordsText', 'headingsText', 'description', 'section'],
      storeFields: ['section', 'level'],
      tokenize: tokenizeSearchText,
      processTerm: (term) => term.toLowerCase(),
      searchOptions: {
        boost: {
          errorPhrasesText: 5.5,
          title: 4.5,
          keywordsText: 3.2,
          headingsText: 2.2,
          description: 1.4,
          section: 1.0,
        },
      },
    });

    const docs: IndexedDoc[] = entries.map((e) => ({
      id: e.id,
      title: e.title || '',
      description: e.description || '',
      section: e.section || '',
      stage: e.stage || '',
      level: e.level || '',
      headingsText: (e.headings || []).join(' '),
      keywordsText: (e.keywords || []).join(' '),
      errorPhrasesText: (e.errorPhrases || []).join(' '),
    }));

    this.mini.addAll(docs);
  }

  private matchesFilters(item: SearchIndexItem, category: string, level: string): boolean {
    const catOk = category === 'All' || item.section === category;
    const itemLevel = (item.level || '').toLowerCase();
    const levelOk = level === 'All' || itemLevel === level.toLowerCase();
    return catOk && levelOk;
  }

  search(rawQuery: string, filters: SearchFilters = {}): RankedSearchResult[] {
    const category = filters.category || 'All';
    const level = filters.level || 'All';
    const limit = filters.limit ?? 14;
    const cleaned = String(rawQuery || '').trim().toLowerCase();

    if (!cleaned) {
      return this.items
        .filter((item) => this.matchesFilters(item, category, level))
        .slice(0, Math.min(limit, 10))
        .map((item) => ({
          item,
          score: 0,
          matchedTerms: [],
          isFuzzyFallback: false,
        }));
    }

    const queryTokens = tokenizeSearchText(cleaned);
    const filterFn = (result: { id: string }) => {
      const item = this.byId.get(result.id);
      return item ? this.matchesFilters(item, category, level) : false;
    };

    // Pass 1: Strict exact/prefix match so exact titles and technical tokens always dominate
    const exactHits = this.mini.search(cleaned, {
      prefix: true,
      fuzzy: false,
      combineWith: 'AND',
      filter: filterFn,
    });

    // Pass 2: Typo-tolerant fuzzy match for misspellings (e.g., "postgress", "authetication", "pyhton")
    const fuzzyHits = this.mini.search(cleaned, {
      prefix: true,
      fuzzy: (term) => (term.length >= 6 ? 0.25 : term.length >= 4 ? 0.2 : false),
      combineWith: queryTokens.length > 1 ? 'OR' : 'AND',
      filter: filterFn,
    });

    const merged = new Map<string, RankedSearchResult>();

    for (const hit of exactHits) {
      const item = this.byId.get(String(hit.id));
      if (!item) continue;
      const bonus = exactPhraseBonus(item, cleaned, queryTokens);
      // Strong base boost (+40) so exact/prefix matches stay strictly ahead of fuzzy-only matches
      merged.set(item.id, {
        item,
        score: hit.score + 40 + bonus,
        matchedTerms: Array.from(new Set([...queryTokens, ...hit.terms])),
        isFuzzyFallback: false,
      });
    }

    for (const hit of fuzzyHits) {
      const item = this.byId.get(String(hit.id));
      if (!item) continue;
      const existing = merged.get(item.id);
      if (existing) {
        existing.matchedTerms = Array.from(new Set([...existing.matchedTerms, ...hit.terms]));
        continue;
      }
      const bonus = exactPhraseBonus(item, cleaned, queryTokens);
      merged.set(item.id, {
        item,
        score: hit.score + bonus,
        matchedTerms: Array.from(new Set(hit.terms)),
        isFuzzyFallback: bonus === 0,
      });
    }

    // Fallback substring scan for rare symbol/code queries MiniSearch may tokenize differently (e.g. "404", "c++")
    if (merged.size === 0) {
      for (const item of this.items) {
        if (!this.matchesFilters(item, category, level)) continue;
        const bonus = exactPhraseBonus(item, cleaned, queryTokens);
        if (bonus > 0) {
          merged.set(item.id, {
            item,
            score: bonus,
            matchedTerms: queryTokens,
            isFuzzyFallback: false,
          });
        }
      }
    }

    return Array.from(merged.values())
      .sort((a, b) => b.score - a.score)
      .slice(0, limit);
  }
}

export function createHandbookSearchEngine(entries: SearchIndexItem[]): HandbookSearchEngine {
  return new HandbookSearchEngine(entries);
}
