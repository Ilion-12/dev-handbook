/**
 * Pure, dependency-free core utilities powering the Dev Handbook Developer Toolbox.
 * Runs 100% locally in the browser and is unit-testable in Node.js.
 */

export function formatJson(input: string, minify = false): { ok: true; output: string } | { ok: false; error: string } {
  if (!input.trim()) return { ok: false, error: 'Enter JSON text to format or validate.' };
  try {
    const parsed = JSON.parse(input);
    return { ok: true, output: JSON.stringify(parsed, null, minify ? 0 : 2) };
  } catch (err) {
    return { ok: false, error: err instanceof Error ? err.message : 'Invalid JSON syntax.' };
  }
}

function toPascalCase(key: string): string {
  return (
    key
      .replace(/[^a-zA-Z0-9]+/g, ' ')
      .trim()
      .split(/\s+/)
      .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
      .join('') || 'Item'
  );
}

export function jsonToTypeScript(
  input: string,
  rootName = 'RootResponse'
): { ok: true; output: string } | { ok: false; error: string } {
  if (!input.trim()) return { ok: false, error: 'Paste valid JSON to convert to TypeScript interfaces.' };
  let parsed: unknown;
  try {
    parsed = JSON.parse(input);
  } catch (err) {
    return { ok: false, error: err instanceof Error ? err.message : 'Invalid JSON.' };
  }

  const interfaces: string[] = [];
  const seenNames = new Set<string>();

  function uniqueName(base: string): string {
    let name = toPascalCase(base);
    let i = 2;
    while (seenNames.has(name)) {
      name = `${toPascalCase(base)}${i++}`;
    }
    seenNames.add(name);
    return name;
  }

  function inferType(val: unknown, nameHint: string): string {
    if (val === null) return 'null';
    if (Array.isArray(val)) {
      if (val.length === 0) return 'unknown[]';
      const elemTypes = Array.from(new Set(val.map((item) => inferType(item, `${nameHint}Item`))));
      return elemTypes.length === 1 ? `${elemTypes[0]}[]` : `(${elemTypes.join(' | ')})[]`;
    }
    if (typeof val === 'object') {
      const ifaceName = uniqueName(nameHint);
      const entries = Object.entries(val as Record<string, unknown>);
      const lines = entries.map(([k, v]) => {
        const safeKey = /^[a-zA-Z_$][a-zA-Z0-9_$]*$/.test(k) ? k : JSON.stringify(k);
        return `  ${safeKey}: ${inferType(v, k)};`;
      });
      interfaces.push(`export interface ${ifaceName} {\n${lines.join('\n')}\n}`);
      return ifaceName;
    }
    return typeof val;
  }

  const rootType = inferType(parsed, rootName);
  if (interfaces.length === 0) {
    return { ok: true, output: `export type ${toPascalCase(rootName)} = ${rootType};` };
  }
  return { ok: true, output: interfaces.reverse().join('\n\n') };
}

export function decodeJwtLocal(token: string):
  | { ok: true; header: Record<string, unknown>; payload: Record<string, unknown>; signature: string; expNote: string }
  | { ok: false; error: string } {
  const trimmed = token.trim();
  const parts = trimmed.split('.');
  if (parts.length !== 3) {
    return { ok: false, error: 'A JWT must have exactly 3 dot-separated segments (header.payload.signature).' };
  }
  try {
    const decodePart = (seg: string) => {
      const base64 = seg.replace(/-/g, '+').replace(/_/g, '/');
      const padded = base64 + '='.repeat((4 - (base64.length % 4)) % 4);
      const bin = atob(padded);
      const bytes = Uint8Array.from(bin, (c) => c.charCodeAt(0));
      return JSON.parse(new TextDecoder().decode(bytes));
    };
    const header = decodePart(parts[0]);
    const payload = decodePart(parts[1]);
    let expNote = 'No exp (expiration) claim found.';
    if (typeof payload.exp === 'number') {
      const expDate = new Date(payload.exp * 1000);
      const expired = expDate.getTime() < Date.now();
      expNote = `${expired ? 'Expired' : 'Valid until'} ${expDate.toISOString()} (UTC)`;
    }
    return { ok: true, header, payload, signature: parts[2], expNote };
  } catch {
    return { ok: false, error: 'Could not Base64URL-decode JWT header or payload JSON.' };
  }
}

export function formatSql(input: string): string {
  if (!input.trim()) return '';
  const keywords = [
    'LEFT OUTER JOIN',
    'RIGHT OUTER JOIN',
    'FULL OUTER JOIN',
    'INNER JOIN',
    'LEFT JOIN',
    'RIGHT JOIN',
    'FULL JOIN',
    'GROUP BY',
    'ORDER BY',
    'INSERT INTO',
    'DELETE FROM',
    'SELECT',
    'FROM',
    'WHERE',
    'HAVING',
    'LIMIT',
    'OFFSET',
    'VALUES',
    'UPDATE',
    'SET',
    'AND',
    'OR',
  ];
  let formatted = input.trim().replace(/\s+/g, ' ');
  for (const kw of keywords) {
    const re = new RegExp(`\\b${kw.replace(/\s+/g, '\\s+')}\\b`, 'gi');
    formatted = formatted.replace(re, kw);
  }
  const newlineKeywords = [
    'FROM',
    'INNER JOIN',
    'LEFT JOIN',
    'RIGHT JOIN',
    'FULL JOIN',
    'LEFT OUTER JOIN',
    'RIGHT OUTER JOIN',
    'FULL OUTER JOIN',
    'WHERE',
    'GROUP BY',
    'HAVING',
    'ORDER BY',
    'LIMIT',
    'OFFSET',
    'SET',
    'VALUES',
  ];
  for (const kw of newlineKeywords) {
    const re = new RegExp(`\\s+${kw}\\b`, 'g');
    formatted = formatted.replace(re, `\n${kw}`);
  }
  formatted = formatted.replace(/\s+(AND|OR)\b/g, '\n  $1');
  return formatted;
}

export function explainCron(expr: string): { ok: true; summary: string } | { ok: false; error: string } {
  const parts = expr.trim().split(/\s+/);
  if (parts.length !== 5) {
    return { ok: false, error: 'Enter a standard 5-field cron expression: minute hour day-of-month month day-of-week.' };
  }
  const [min, hour, dom, mon, dow] = parts;
  const fieldRe = /^(\*|\d+|\d+-\d+|\*\/\d+|\d+\/\d+|[\d,]+)$/;
  if (!parts.every((p) => fieldRe.test(p))) {
    return { ok: false, error: 'One or more cron fields contain unsupported characters.' };
  }

  const minDesc =
    min === '*'
      ? 'every minute'
      : min.startsWith('*/')
        ? `every ${min.slice(2)} minutes`
        : `at minute ${min}`;
  const hourDesc =
    hour === '*'
      ? 'of every hour'
      : hour.startsWith('*/')
        ? `every ${hour.slice(2)} hours`
        : `at hour ${hour.padStart(2, '0')}:00`;
  const domDesc = dom === '*' ? 'every day of the month' : `on day ${dom} of the month`;
  const monDesc = mon === '*' ? 'every month' : `in month ${mon}`;
  const dowMap: Record<string, string> = {
    '0': 'Sunday',
    '1': 'Monday',
    '2': 'Tuesday',
    '3': 'Wednesday',
    '4': 'Thursday',
    '5': 'Friday',
    '6': 'Saturday',
    '7': 'Sunday',
    '1-5': 'Monday through Friday',
    '0,6': 'weekends',
  };
  const dowDesc = dow === '*' ? 'every day of the week' : `on ${dowMap[dow] || `weekday ${dow}`}`;

  return {
    ok: true,
    summary: `Runs ${minDesc}, ${hourDesc}, ${domDesc}, ${monDesc}, ${dowDesc}.`,
  };
}

export function encodeHtmlEntities(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export function decodeHtmlEntities(str: string): string {
  return str
    .replace(/&#39;|&apos;/g, "'")
    .replace(/&quot;/g, '"')
    .replace(/&gt;/g, '>')
    .replace(/&lt;/g, '<')
    .replace(/&amp;/g, '&');
}

export function hexToRgbAndHsl(hex: string):
  | { ok: true; hex: string; rgb: string; hsl: string; contrastWhite: number; contrastDark: number }
  | { ok: false; error: string } {
  const clean = hex.trim().replace(/^#/, '');
  const full =
    clean.length === 3
      ? clean
          .split('')
          .map((c) => c + c)
          .join('')
      : clean;
  if (!/^[0-9a-fA-F]{6}$/.test(full)) {
    return { ok: false, error: 'Enter a valid 3- or 6-digit HEX color (e.g. #34d399).' };
  }
  const r = parseInt(full.slice(0, 2), 16);
  const g = parseInt(full.slice(2, 4), 16);
  const b = parseInt(full.slice(4, 6), 16);

  const rn = r / 255;
  const gn = g / 255;
  const bn = b / 255;
  const max = Math.max(rn, gn, bn);
  const min = Math.min(rn, gn, bn);
  const l = (max + min) / 2;
  let h = 0;
  let s = 0;
  if (max !== min) {
    const d = max - min;
    s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
    switch (max) {
      case rn:
        h = (gn - bn) / d + (gn < bn ? 6 : 0);
        break;
      case gn:
        h = (bn - rn) / d + 2;
        break;
      default:
        h = (rn - gn) / d + 4;
    }
    h *= 60;
  }

  const relLum = (c: number) => (c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4));
  const L = 0.2126 * relLum(rn) + 0.7152 * relLum(gn) + 0.0722 * relLum(bn);
  const contrastWhite = Number(((1.05) / (L + 0.05)).toFixed(2));
  const darkL = 0.005; // #0b0e14 approx
  const contrastDark = Number(((Math.max(L, darkL) + 0.05) / (Math.min(L, darkL) + 0.05)).toFixed(2));

  return {
    ok: true,
    hex: `#${full.toLowerCase()}`,
    rgb: `rgb(${r}, ${g}, ${b})`,
    hsl: `hsl(${Math.round(h)}, ${Math.round(s * 100)}%, ${Math.round(l * 100)}%)`,
    contrastWhite,
    contrastDark,
  };
}
