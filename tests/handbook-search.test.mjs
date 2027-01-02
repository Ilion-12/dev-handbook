import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { createHandbookSearchEngine } from '../src/lib/handbook-search.ts';

function loadBuiltOrSampleIndex() {
  const builtIndexPath = path.resolve('dist/search-index.json');
  if (fs.existsSync(builtIndexPath)) {
    return JSON.parse(fs.readFileSync(builtIndexPath, 'utf8'));
  }
  return [
    {
      id: 'stuck/cors-blocked',
      title: '"blocked by CORS policy" (No Access-Control-Allow-Origin)',
      description: 'Browser blocked fetch() due to missing CORS headers.',
      section: "I'm Stuck",
      stage: 'API & Network',
      level: 'Beginner',
      url: '/stuck/cors-blocked',
      headings: ['First thing to check'],
      keywords: ['cors', 'fetch', 'browser'],
      errorPhrases: ['blocked by CORS policy', 'Access-Control-Allow-Origin'],
    },
    {
      id: 'stuck/localhost-wont-open',
      title: '"localhost won\'t open" or "This site can\'t be reached"',
      description: 'Fix EADDRINUSE port conflicts and ERR_CONNECTION_REFUSED.',
      section: "I'm Stuck",
      stage: 'Local Server',
      level: 'Beginner',
      url: '/stuck/localhost-wont-open',
      headings: ['First check'],
      keywords: ['localhost', 'port', 'eaddrinuse'],
      errorPhrases: ['EADDRINUSE', 'ERR_CONNECTION_REFUSED'],
    },
    {
      id: 'learn/databases-sql-and-rls',
      title: 'Databases: SQL, Postgres vs MySQL vs MongoDB, Joins, Indexes, Transactions & RLS',
      description: 'Model relational tables with PostgreSQL, joins, indexes, transactions, and RLS.',
      section: 'Learn',
      stage: 'Databases',
      level: 'Intermediate',
      url: '/learn/databases-sql-and-rls',
      headings: ['Run a tiny SQL join', 'Database choices compared'],
      keywords: ['sql', 'postgresql', 'postgres', 'joins', 'rls'],
      errorPhrases: [],
    },
    {
      id: 'stuck/api-and-auth-errors',
      title: 'API & Authentication Errors (401, 403, 422, 500 & Expired JWT)',
      description: 'Diagnose HTTP authentication and JWT failures.',
      section: "I'm Stuck",
      stage: 'API & Auth',
      level: 'Beginner',
      url: '/stuck/api-and-auth-errors',
      headings: ['First thing to check'],
      keywords: ['authentication', 'auth', 'jwt', '401', '403'],
      errorPhrases: ['401 Unauthorized', 'jwt expired'],
    },
    {
      id: 'reference/postgres-cheatsheet',
      title: 'PostgreSQL & Supabase Quick Reference',
      description: 'Essential PostgreSQL commands, joins, and psql flags.',
      section: 'Reference',
      stage: 'Databases',
      level: 'Intermediate',
      url: '/reference/postgres-cheatsheet',
      headings: ['psql commands'],
      keywords: ['postgres', 'postgresql', 'psql', 'sql'],
      errorPhrases: [],
    },
  ];
}

// Legacy substring scorer from HandbookLayout for regression ranking comparison
function legacySubstringSearch(entries, query) {
  const cleaned = query.trim().toLowerCase();
  const terms = cleaned.split(/\s+/).filter(Boolean);
  return entries
    .map((item) => {
      let score = 0;
      const title = (item.title || '').toLowerCase();
      const desc = (item.description || '').toLowerCase();
      const keywords = (item.keywords || []).join(' ').toLowerCase();
      const phrases = (item.errorPhrases || []).join(' ').toLowerCase();
      if (phrases.includes(cleaned)) score += 35;
      if (title.includes(cleaned)) score += 26;
      if (keywords.includes(cleaned)) score += 16;
      if (desc.includes(cleaned)) score += 10;
      for (const term of terms) {
        if (phrases.includes(term)) score += 12;
        if (title.includes(term)) score += 9;
        if (keywords.includes(term)) score += 5;
        if (desc.includes(term)) score += 3;
      }
      return { item, score };
    })
    .filter((x) => x.score > 0)
    .sort((a, b) => b.score - a.score);
}

test('MiniSearch prioritizes exact titles and technical terms like CORS and EADDRINUSE', () => {
  const entries = loadBuiltOrSampleIndex();
  const engine = createHandbookSearchEngine(entries);

  const cors = engine.search('CORS');
  assert.ok(cors.length > 0, 'Expected matches for CORS');
  assert.equal(cors[0].item.url, '/stuck/cors-blocked', 'CORS troubleshooting guide must rank #1 for CORS');
  assert.equal(cors[0].isFuzzyFallback, false);

  const portErr = engine.search('EADDRINUSE');
  assert.ok(portErr.length > 0, 'Expected matches for EADDRINUSE');
  assert.ok(
    portErr[0].item.url.startsWith('/stuck/'),
    `Expected /stuck guide first for EADDRINUSE, got ${portErr[0].item.url}`
  );
  assert.equal(
    portErr.slice(0, 2).some((r) => r.item.url === '/stuck/localhost-wont-open'),
    true,
    'localhost-wont-open guide must be at top for EADDRINUSE'
  );
});

test('MiniSearch resolves misspellings like "postgress" and "authetication" where legacy substring search returned 0 results', () => {
  const entries = loadBuiltOrSampleIndex();
  const engine = createHandbookSearchEngine(entries);

  // Confirm legacy substring search misses both misspellings
  assert.equal(legacySubstringSearch(entries, 'postgress').length, 0);
  assert.equal(legacySubstringSearch(entries, 'authetication').length, 0);

  // MiniSearch finds Postgres / PostgreSQL guides cleanly for "postgress"
  const pgRes = engine.search('postgress');
  assert.ok(pgRes.length > 0, 'Expected fuzzy results for "postgress"');
  assert.ok(
    pgRes.slice(0, 3).some((r) => /postgres/i.test(r.item.title) || /postgres/i.test(r.item.url)),
    `Expected a Postgres guide in top 3 for "postgress", got: ${pgRes.slice(0, 3).map((r) => r.item.title).join(' | ')}`
  );

  // MiniSearch finds Authentication guides cleanly for "authetication"
  const authRes = engine.search('authetication');
  assert.ok(authRes.length > 0, 'Expected fuzzy results for "authetication"');
  assert.ok(
    authRes.slice(0, 3).some((r) => /auth/i.test(r.item.title) || /auth/i.test(r.item.url)),
    `Expected an Authentication guide in top 3 for "authetication", got: ${authRes.slice(0, 3).map((r) => r.item.title).join(' | ')}`
  );
});

test('MiniSearch respects category and difficulty filters and lazy-loads search bridge cleanly', () => {
  const entries = loadBuiltOrSampleIndex();
  const engine = createHandbookSearchEngine(entries);

  const stuckOnly = engine.search('authetication', { category: "I'm Stuck" });
  assert.ok(stuckOnly.length > 0);
  assert.ok(stuckOnly.every((r) => r.item.section === "I'm Stuck"));

  const intermediateOnly = engine.search('postgress', { level: 'Intermediate' });
  assert.ok(intermediateOnly.length > 0);
  assert.ok(intermediateOnly.every((r) => (r.item.level || '').toLowerCase() === 'intermediate'));

  const bridgeCode = fs.readFileSync(path.resolve('src/scripts/handbook-search-bridge.ts'), 'utf8');
  assert.ok(
    bridgeCode.includes("import('../lib/handbook-search')"),
    'Search bridge must dynamically import handbook-search (and MiniSearch) only on demand'
  );
});
