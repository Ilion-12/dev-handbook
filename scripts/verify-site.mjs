import fs from 'node:fs';
import path from 'node:path';

const distDir = path.resolve('dist');
if (!fs.existsSync(distDir)) {
  console.error('ERROR: dist/ directory not found. Run `npm run build` first.');
  process.exit(1);
}

function collectHtmlFiles(dir) {
  const results = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      results.push(...collectHtmlFiles(full));
    } else if (entry.name.endsWith('.html')) {
      results.push(full);
    }
  }
  return results;
}

function routeExists(hrefPath) {
  const clean = hrefPath.split('#')[0].split('?')[0];
  if (!clean || clean === '/') {
    return fs.existsSync(path.join(distDir, 'index.html'));
  }
  const rel = clean.replace(/^\/+/, '');
  const candidates = [
    path.join(distDir, rel),
    path.join(distDir, rel, 'index.html'),
    path.join(distDir, `${rel}.html`),
  ];
  return candidates.some((c) => fs.existsSync(c));
}

const htmlFiles = collectHtmlFiles(distDir);
const brokenLinks = [];

for (const file of htmlFiles) {
  const html = fs
    .readFileSync(file, 'utf8')
    .replace(/<script[\s\S]*?<\/script>/gi, '')
    .replace(/<style[\s\S]*?<\/style>/gi, '')
    .replace(/<code[\s\S]*?<\/code>/gi, '');
  const hrefRegex = /href="([^"]+)"/g;
  let match;
  while ((match = hrefRegex.exec(html)) !== null) {
    const href = match[1];
    if (
      href.startsWith('http://') ||
      href.startsWith('https://') ||
      href.startsWith('mailto:') ||
      href.startsWith('#') ||
      href.startsWith('javascript:')
    ) {
      continue;
    }
    if (!routeExists(href)) {
      brokenLinks.push({ file: path.relative(distDir, file), href });
    }
  }
}

const searchIndexPath = path.join(distDir, 'search-index.json');
if (!fs.existsSync(searchIndexPath)) {
  console.error('ERROR: dist/search-index.json is missing.');
  process.exit(1);
}

const searchIndex = JSON.parse(fs.readFileSync(searchIndexPath, 'utf8'));
const allText = JSON.stringify(searchIndex).toLowerCase();
const requiredPhrases = [
  'command not found',
  'module not found',
  "localhost won't open",
  'the page is blank',
  'git push rejected',
  'works locally but fails on vercel',
  'psgc',
  'pglite',
  'mailpit',
  'vercel hobby',
];

const missingPhrases = requiredPhrases.filter((p) => !allText.includes(p));

console.log(`Checked ${htmlFiles.length} built HTML pages.`);
console.log(`Search index entries: ${searchIndex.length}`);

if (brokenLinks.length > 0) {
  console.error('BROKEN INTERNAL LINKS:');
  for (const item of brokenLinks) {
    console.error(`  - ${item.file} -> ${item.href}`);
  }
  process.exit(1);
}

if (missingPhrases.length > 0) {
  console.error('MISSING REQUIRED SEARCH PHRASES:', missingPhrases);
  process.exit(1);
}

console.log('✓ All internal links and search index entries verified cleanly.');
