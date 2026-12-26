export type Stage = 'Learn Now' | 'Learn Next' | 'Explore Later';

export function stageBadgeClass(stage: Stage | string): string {
  switch (stage) {
    case 'Learn Now':
      return 'badge badge-now';
    case 'Learn Next':
      return 'badge badge-next';
    default:
      return 'badge badge-later';
  }
}

export function slugToTitle(slug: string): string {
  return slug
    .replace(/\.md$/, '')
    .split('-')
    .map((word) => {
      const upper: Record<string, string> = {
        cli: 'CLI',
        ci: 'CI',
        cd: 'CD',
        api: 'API',
        rest: 'REST',
        sql: 'SQL',
        html: 'HTML',
        css: 'CSS',
        http: 'HTTP',
        ai: 'AI',
        github: 'GitHub',
        nextjs: 'Next.js',
        typescript: 'TypeScript',
        powershell: 'PowerShell',
        postgres: 'PostgreSQL',
      };
      const low = word.toLowerCase();
      if (upper[low]) return upper[low];
      return word.charAt(0).toUpperCase() + word.slice(1);
    })
    .join(' ');
}

export function extractMarkdownTitle(body: string | undefined, fallbackSlug: string): string {
  if (body) {
    const match = body.match(/^#\s+(.+)$/m);
    if (match?.[1]) {
      return match[1].replace(/`/g, '').trim();
    }
  }
  return slugToTitle(fallbackSlug);
}

export function extractHeadings(body: string | undefined): string[] {
  if (!body) return [];
  return Array.from(body.matchAll(/^#{2,3}\s+(.+)$/gm)).map((m) =>
    m[1].replace(/`/g, '').trim()
  );
}
