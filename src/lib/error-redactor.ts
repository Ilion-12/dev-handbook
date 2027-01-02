/**
 * Client-side secret redaction, stack-frame spotlighting, and bug-report builder
 * for Dev Handbook's "Paste Your Error" panel.
 *
 * - Runs 100% locally in memory (never mutates user input, never writes to storage/network).
 * - Uses `stacktrace-parser` to parse JavaScript/Node/Browser stack traces and prefer likely
 *   application-code frames over framework/dependency frames.
 * - Also parses Python tracebacks cleanly and falls back gracefully on plain logs.
 * - Masks common secrets (Authorization headers, Bearer/Basic tokens, JWTs, API keys,
 *   passwords, and credentials inside connection strings) before building a copyable report.
 */

import * as stackTraceParser from 'stacktrace-parser';
import { normalizeErrorInput, type ErrorAnalysisResult } from './error-analyzer.ts';

export interface RedactionCategoryCount {
  category: string;
  count: number;
}

export interface RedactionResult {
  redactedText: string;
  redactions: RedactionCategoryCount[];
  totalRedacted: number;
}

export interface HighlightedStackFrame {
  /** Redacted file path or filename safe to display and copy */
  file: string;
  /** Original (unredacted) frame file kept in memory only */
  rawFile: string;
  methodName: string | null;
  lineNumber: number | null;
  column: number | null;
  /** True when the frame appears to belong to the user's own app code rather than dependencies */
  isLikelyAppCode: boolean;
  /** Parser source used */
  source: 'js-stacktrace-parser' | 'python-traceback' | 'inline-location';
  /** Number of dependency/runtime frames skipped before this starting point */
  skippedFrameworkFrames: number;
  /** Friendly label reminding beginners this is a starting point, not guaranteed root cause */
  label: string;
}

export interface RedactedBugReport {
  markdown: string;
  redactedExcerpt: string;
  redactions: RedactionCategoryCount[];
  totalRedacted: number;
  frame: HighlightedStackFrame | null;
  caveat: string;
}

export const REDACTION_CAVEAT =
  'Automatic redaction masks common tokens, passwords, and connection-string credentials, but it can miss custom secrets, emails, or private URLs. Review the preview before copying.';

interface SecretRule {
  category: string;
  regex: RegExp;
  replace: string | ((...args: string[]) => string);
}

const SECRET_RULES: SecretRule[] = [
  {
    category: 'Private key block',
    regex: /-----BEGIN [A-Z0-9 ]*PRIVATE KEY-----[\s\S]*?-----END [A-Z0-9 ]*PRIVATE KEY-----/g,
    replace: '[REDACTED_PRIVATE_KEY]',
  },
  {
    category: 'Connection string credentials',
    regex: /\b((?:postgres(?:ql)?|mysql|mariadb|mongodb(?:\+srv)?|redis|rediss|amqp|amqps|mssql|https?):\/\/)([^/\s:@'"]+):([^/\s@'"]+)@/gi,
    replace: '$1[REDACTED_USER]:[REDACTED_PASSWORD]@',
  },
  {
    category: 'Authorization header',
    regex: /(\bauthorization\s*[:=]\s*['"]?(?:bearer|basic|token|apikey)\s+)([^\s'",;)}\]]+)/gi,
    replace: '$1[REDACTED_TOKEN]',
  },
  {
    category: 'Bearer / Basic token',
    regex: /(\b(?:Bearer|Basic)\s+)([A-Za-z0-9\-._~+/]{12,}=*)/g,
    replace: '$1[REDACTED_TOKEN]',
  },
  {
    category: 'JWT token',
    regex: /\beyJ[A-Za-z0-9_-]{8,}\.eyJ[A-Za-z0-9_-]{8,}\.[A-Za-z0-9_-]{8,}\b/g,
    replace: '[REDACTED_JWT]',
  },
  {
    category: 'Provider API key / token',
    regex:
      /\b(?:sk-(?:proj-|ant-api\d+-|live-|test-)?[A-Za-z0-9_-]{16,}|gh[pousr]_[A-Za-z0-9_]{16,}|github_pat_[A-Za-z0-9_]{20,}|AIza[0-9A-Za-z_-]{20,}|sb_(?:secret|publishable)_[A-Za-z0-9_-]{16,}|xox[baprs]-[A-Za-z0-9-]{14,}|AKIA[0-9A-Z]{16}|npm_[A-Za-z0-9]{20,}|gsk_[A-Za-z0-9]{20,}|rk_(?:live|test)_[A-Za-z0-9]{16,}|pk_(?:live|test)_[A-Za-z0-9]{16,})\b/g,
    replace: '[REDACTED_API_KEY]',
  },
  {
    category: 'Secret / password assignment',
    regex:
      /(\b(?:[A-Z0-9_]*?(?:API_?KEY|SECRET_?KEY|ACCESS_?TOKEN|AUTH_?TOKEN|REFRESH_?TOKEN|PRIVATE_?KEY|CLIENT_?SECRET|PASSWORD|PASSWD|DB_PASS|JWT_SECRET|WEBHOOK_SECRET)|apiKey|api_key|accessToken|authToken|password|passwd|clientSecret|secret)\b\s*["']?\s*[:=]\s*["']?)([^\s'",;)}\]]{4,})/gi,
    replace: (match: string, prefix: string, value: string) => {
      // Avoid redacting placeholder words already describing a missing var or already redacted
      if (/^(?:undefined|null|true|false|missing|required|\[REDACTED[^\]]*\]|<[^>]+>)$/i.test(value)) {
        return match;
      }
      return `${prefix}[REDACTED_SECRET]`;
    },
  },
  {
    category: 'URL secret query parameter',
    regex: /([?&](?:api_?key|access_?token|auth_?token|token|secret|password|passwd|key)=)([^&\s'"#)]+)/gi,
    replace: '$1[REDACTED]',
  },
  {
    category: 'Local username in file path',
    regex: /(\b[A-Za-z]:\\Users\\|(?:\/|\b)(?:Users|home)\/)([^\\/\s:'"]+)/g,
    replace: '$1<user>',
  },
];

/**
 * Redacts common secrets, tokens, passwords, and connection-string credentials locally in memory.
 * Never alters the caller's original string.
 */
export function redactErrorLog(rawText: string): RedactionResult {
  if (!rawText) {
    return { redactedText: '', redactions: [], totalRedacted: 0 };
  }

  let working = rawText;
  const counts = new Map<string, number>();

  for (const rule of SECRET_RULES) {
    let ruleHits = 0;
    working = working.replace(rule.regex, (...args) => {
      const fullMatch = args[0] as string;
      const replacement =
        typeof rule.replace === 'function'
          ? rule.replace(...(args as string[]))
          : fullMatch.replace(new RegExp(rule.regex.source, rule.regex.flags.replace('g', '')), rule.replace);

      if (replacement !== fullMatch) {
        ruleHits += 1;
      }
      return replacement;
    });

    if (ruleHits > 0) {
      counts.set(rule.category, (counts.get(rule.category) || 0) + ruleHits);
    }
  }

  const redactions: RedactionCategoryCount[] = Array.from(counts.entries()).map(([category, count]) => ({
    category,
    count,
  }));
  const totalRedacted = redactions.reduce((sum, item) => sum + item.count, 0);

  return {
    redactedText: working,
    redactions,
    totalRedacted,
  };
}

const FRAMEWORK_OR_DEPENDENCY_PATTERNS: RegExp[] = [
  /(?:^|[\\/])node_modules(?:[\\/]|$)/i,
  /^node:/i,
  /\binternal\/modules\//i,
  /\bnode:internal\//i,
  /\b(?:webpack|vite|rollup|esbuild|astro|next)[\\/](?:dist|runtime|client|server)\b/i,
  /\breact-dom\b/i,
  /\bscheduler\b/i,
  /^chrome-extension:\/\//i,
  /^moz-extension:\/\//i,
  /^<anonymous>$/i,
  /^native$/i,
  /[\\/](?:site-packages|dist-packages)[\\/]/i,
  /[\\/]Python\d+[\\/]lib[\\/]/i,
  /\/usr\/lib\/python/i,
];

function isFrameworkOrDependencyFile(filePath: string): boolean {
  const clean = filePath.trim();
  if (!clean) return true;
  return FRAMEWORK_OR_DEPENDENCY_PATTERNS.some((rx) => rx.test(clean));
}

function formatDisplayPath(rawFile: string): string {
  const redacted = redactErrorLog(rawFile).redactedText;
  return redacted
    .replace(/^file:\/\/\/?/i, '')
    .replace(/^\/vercel\/path\d+\//, '')
    .replace(/^https?:\/\/(?:localhost|127\.0\.0\.1)(?::\d+)?\//i, '');
}

/**
 * Extracts the most helpful likely app-code frame from JS/TS stack traces (using `stacktrace-parser`),
 * Python tracebacks, or inline `file:line` references. Falls back cleanly to null for plain logs.
 */
export function extractUsefulStackFrame(rawText: string): HighlightedStackFrame | null {
  const cleaned = normalizeErrorInput(rawText);
  if (!cleaned) return null;

  // 1. JavaScript / TypeScript / Node / Browser stack traces via `stacktrace-parser`
  try {
    const parsedFrames = stackTraceParser
      .parse(cleaned)
      .filter((f) => Boolean(f.file && f.file !== '<unknown>' && (f.lineNumber != null || /\.[a-z0-9]+$/i.test(f.file))));

    if (parsedFrames.length > 0) {
      const firstAppIdx = parsedFrames.findIndex((f) => f.file && !isFrameworkOrDependencyFile(f.file));
      const chosenIdx = firstAppIdx >= 0 ? firstAppIdx : 0;
      const chosen = parsedFrames[chosenIdx];
      const rawFile = chosen.file || '';
      const displayFile = formatDisplayPath(rawFile);
      const isApp = firstAppIdx >= 0;
      const methodName =
        chosen.methodName && chosen.methodName !== '<unknown>' ? chosen.methodName : null;

      return {
        file: displayFile,
        rawFile,
        methodName,
        lineNumber: chosen.lineNumber ?? null,
        column: chosen.column ?? null,
        isLikelyAppCode: isApp,
        source: 'js-stacktrace-parser',
        skippedFrameworkFrames: isApp ? firstAppIdx : 0,
        label: isApp
          ? 'Likely app-code starting point (check this file & line first)'
          : 'Top stack frame (framework/runtime frame — trace back to where your code called it)',
      };
    }
  } catch {
    // Graceful fallback if stacktrace-parser receives an unsupported format
  }

  // 2. Python tracebacks: File "summary.py", line 14, in load_expenses
  // In Python tracebacks, the LAST frame is the innermost call; prefer the last likely app-code frame.
  const pyMatches = Array.from(
    cleaned.matchAll(/File\s+["']([^"'\n]+)["'],\s*line\s+(\d+)(?:,\s*in\s+([^\n]+))?/g)
  );
  if (pyMatches.length > 0) {
    const frames = pyMatches.map((m) => ({
      rawFile: m[1].trim(),
      lineNumber: Number(m[2]),
      methodName: m[3] ? m[3].trim() : null,
    }));

    let chosenIdx = -1;
    for (let i = frames.length - 1; i >= 0; i--) {
      if (!isFrameworkOrDependencyFile(frames[i].rawFile)) {
        chosenIdx = i;
        break;
      }
    }
    const isApp = chosenIdx >= 0;
    const picked = frames[isApp ? chosenIdx : frames.length - 1];
    const skipped = isApp ? frames.length - 1 - chosenIdx : 0;

    return {
      file: formatDisplayPath(picked.rawFile),
      rawFile: picked.rawFile,
      methodName: picked.methodName,
      lineNumber: picked.lineNumber,
      column: null,
      isLikelyAppCode: isApp,
      source: 'python-traceback',
      skippedFrameworkFrames: skipped,
      label: isApp
        ? 'Likely app-code starting point (Python traceback)'
        : 'Innermost traceback frame (library frame — check the caller in your own script)',
    };
  }

  // 3. Inline file:line reference (e.g., imported from /vercel/path0/src/pages/index.astro or app.ts:12:4)
  const importedFromMatch = cleaned.match(
    /\bimported from\s+['"`]?([^\s'"`\n]+\.(?:astro|tsx?|jsx?|mjs|cjs|vue|svelte|py))(?::(\d+)(?::(\d+))?)?['"`]?/i
  );
  if (importedFromMatch && importedFromMatch[1]) {
    const rawFile = importedFromMatch[1];
    return {
      file: formatDisplayPath(rawFile),
      rawFile,
      methodName: null,
      lineNumber: importedFromMatch[2] ? Number(importedFromMatch[2]) : null,
      column: importedFromMatch[3] ? Number(importedFromMatch[3]) : null,
      isLikelyAppCode: !isFrameworkOrDependencyFile(rawFile),
      source: 'inline-location',
      skippedFrameworkFrames: 0,
      label: 'Likely app-code starting point (referenced in error log)',
    };
  }

  return null;
}

function buildExcerpt(redactedText: string, evidenceLine?: string): string {
  const lines = redactedText
    .replace(/\r\n?/g, '\n')
    .split('\n')
    .map((l) => l.trimEnd())
    .filter((l, idx, arr) => l.trim() !== '' || (idx > 0 && arr[idx - 1].trim() !== ''));

  if (lines.length <= 16) {
    return lines.join('\n').trim();
  }

  // Center excerpt around the evidence line if available so noisy prefixes are trimmed
  let anchor = 0;
  if (evidenceLine) {
    const needle = evidenceLine.slice(0, 48).toLowerCase();
    const foundIdx = lines.findIndex((l) => l.toLowerCase().includes(needle));
    if (foundIdx >= 0) anchor = foundIdx;
  }

  const start = Math.max(0, anchor - 3);
  const end = Math.min(lines.length, start + 14);
  const slice = lines.slice(start, end);
  const prefix = start > 0 ? '[... earlier lines omitted ...]\n' : '';
  const suffix = end < lines.length ? '\n[... remaining lines omitted ...]' : '';
  return `${prefix}${slice.join('\n')}${suffix}`.trim();
}

export function formatFrameLocation(frame: HighlightedStackFrame): string {
  const loc =
    frame.lineNumber != null
      ? `${frame.file}:${frame.lineNumber}${frame.column != null ? `:${frame.column}` : ''}`
      : frame.file;
  return frame.methodName ? `${loc} (in ${frame.methodName})` : loc;
}

/**
 * Builds a clean, previewable, copy-ready Markdown bug report with sensitive values redacted.
 */
export function buildRedactedBugReport(params: {
  rawLog: string;
  analysis: ErrorAnalysisResult;
}): RedactedBugReport {
  const { rawLog, analysis } = params;
  const cleaned = normalizeErrorInput(rawLog);
  const redaction = redactErrorLog(cleaned);
  const frame = extractUsefulStackFrame(cleaned);
  const topMatch = analysis.matches[0] || null;

  const redactedEvidence = topMatch ? redactErrorLog(topMatch.evidenceLine).redactedText : undefined;
  const redactedExcerpt = buildExcerpt(redaction.redactedText, redactedEvidence);

  const rawSummary = topMatch
    ? `${topMatch.guideTitle} — ${topMatch.whyThisMatches.explanation}`
    : analysis.didYouMean
      ? `Possible typo for ${analysis.didYouMean.suggestedTerm} (no exact signature matched yet).`
      : analysis.guidance?.message || 'Error log awaiting additional context.';
  const summary = redactErrorLog(rawSummary).redactedText;

  const rawFirstCheck = topMatch
    ? topMatch.firstCheck
    : analysis.guidance?.missingDetailQuestion || 'Inspect the exact failing line and surrounding context.';
  const firstCheck = redactErrorLog(rawFirstCheck).redactedText;

  const lines: string[] = [
    '### Bug Report (Redacted)',
    '',
    `**Error summary:** ${summary}`,
  ];

  if (frame) {
    lines.push(`**Starting point to inspect:** \`${formatFrameLocation(frame)}\``);
  }

  lines.push(
    '',
    '**Redacted log excerpt:**',
    '```text',
    redactedExcerpt || '(no log lines provided)',
    '```',
    '',
    `**Suggested first check:** ${firstCheck}`
  );

  if (topMatch?.command) {
    const safeCmd = redactErrorLog(topMatch.command.command).redactedText;
    lines.push('', `**Diagnostic command (${topMatch.command.label}):**`, '```text', safeCmd, '```');
  }

  if (topMatch) {
    lines.push('', `**Guide:** https://dev-handbook-tau.vercel.app${topMatch.guideUrl}`);
  }

  return {
    markdown: lines.join('\n'),
    redactedExcerpt,
    redactions: redaction.redactions,
    totalRedacted: redaction.totalRedacted,
    frame,
    caveat: REDACTION_CAVEAT,
  };
}
