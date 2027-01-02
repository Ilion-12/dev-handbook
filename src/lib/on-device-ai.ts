/**
 * Optional on-device AI rewrite wrapper for Dev Handbook Prompt Coach.
 *
 * - Uses Chrome's stable Web `LanguageModel` API (`globalThis.LanguageModel`) — zero API keys,
 *   zero origin-trial tokens, zero network transmission of user prompts.
 * - Checks availability at runtime without triggering a download.
 * - Starts model download ONLY when the user explicitly clicks "Rewrite with on-device AI",
 *   reporting progress via `downloadprogress` events.
 * - Validates the model's output before displaying it so explicit constraints, code spans,
 *   filenames, and technical identifiers are never silently dropped.
 */

import type { ResolvedPromptGoal } from './prompt-coach.ts';

export type OnDeviceAvailability = 'available' | 'downloadable' | 'downloading' | 'unavailable';

export interface LanguageModelDownloadEvent {
  loaded?: number;
  total?: number;
}

export interface LanguageModelMonitor {
  addEventListener(type: 'downloadprogress', listener: (event: LanguageModelDownloadEvent) => void): void;
}

export interface LanguageModelSession {
  prompt(input: string, options?: { signal?: AbortSignal }): Promise<string>;
  destroy?: () => void;
}

export interface StableLanguageModelAPI {
  availability(options?: Record<string, unknown>): Promise<string>;
  create(options?: {
    initialPrompts?: Array<{ role: 'system' | 'user' | 'assistant'; content: string }>;
    expectedInputs?: Array<{ type: 'text'; languages?: string[] }>;
    expectedOutputs?: Array<{ type: 'text'; languages?: string[] }>;
    temperature?: number;
    topK?: number;
    signal?: AbortSignal;
    monitor?: (m: LanguageModelMonitor) => void;
  }): Promise<LanguageModelSession>;
}

export interface RewriteValidationResult {
  ok: boolean;
  cleanedText: string;
  issues: string[];
}

export interface OnDeviceRewriteRequest {
  originalPrompt: string;
  correctedPrompt: string;
  ruleBasedRewrite: string;
  resolvedGoal: ResolvedPromptGoal;
  goalLabel: string;
  onProgress?: (percent: number) => void;
  signal?: AbortSignal;
  /** Optional injection point for unit tests; defaults to `globalThis.LanguageModel` */
  api?: StableLanguageModelAPI | null;
}

export interface OnDeviceRewriteOutcome {
  ok: boolean;
  rewrittenPrompt?: string;
  reason?: string;
  validationIssues?: string[];
}

export function getStableLanguageModelAPI(
  injected?: StableLanguageModelAPI | null
): StableLanguageModelAPI | null {
  if (injected !== undefined) return injected;
  const g = globalThis as unknown as { LanguageModel?: StableLanguageModelAPI };
  if (
    g &&
    g.LanguageModel &&
    typeof g.LanguageModel.availability === 'function' &&
    typeof g.LanguageModel.create === 'function'
  ) {
    return g.LanguageModel;
  }
  return null;
}

function normalizeAvailability(raw: string | null | undefined): OnDeviceAvailability {
  const val = String(raw || '').toLowerCase();
  if (val === 'available' || val === 'readily') return 'available';
  if (val === 'downloadable' || val === 'after-download') return 'downloadable';
  if (val === 'downloading') return 'downloading';
  return 'unavailable';
}

/**
 * Checks whether the browser supports Chrome's stable Web LanguageModel API without
 * starting any model download.
 */
export async function checkOnDeviceAIAvailability(
  injected?: StableLanguageModelAPI | null
): Promise<OnDeviceAvailability> {
  const api = getStableLanguageModelAPI(injected);
  if (!api) return 'unavailable';

  try {
    const status = await api.availability({
      expectedInputs: [{ type: 'text', languages: ['en'] }],
      expectedOutputs: [{ type: 'text', languages: ['en'] }],
    });
    return normalizeAvailability(status);
  } catch {
    try {
      const fallbackStatus = await api.availability();
      return normalizeAvailability(fallbackStatus);
    } catch {
      return 'unavailable';
    }
  }
}

/**
 * Extracts protected technical tokens, filenames, inline code, and explicit constraints
 * from the user's prompt so we can verify an on-device model didn't silently drop them.
 */
export function extractMustPreserveTokens(sourceText: string): {
  technicalTokens: string[];
  constraints: string[];
} {
  const tech = new Set<string>();

  // Backticked inline code (short identifiers/files/errors)
  for (const m of sourceText.matchAll(/`([^`\n]{2,50})`/g)) {
    const val = m[1].trim();
    if (val && val.length <= 45) tech.add(val);
  }

  // Explicit source filenames (Header.astro, summary.py, app.js, expenses.csv, etc.)
  for (const m of sourceText.matchAll(
    /\b([A-Za-z0-9_./-]+\.(?:astro|tsx?|jsx?|mjs|cjs|py|html|css|json|sql|csv|md|vue|svelte|env))\b/gi
  )) {
    tech.add(m[1]);
  }

  // Explicit viewport numbers (390px / 320px)
  for (const m of sourceText.matchAll(/\b(320|360|375|390|414|768|1024|1280)\s*px\b/gi)) {
    tech.add(m[1]);
  }

  // Explicit storage/env keys (UPPER_SNAKE_CASE or colon-versioned keys like study-planner:v1)
  for (const m of sourceText.matchAll(/\b([A-Z][A-Z0-9_]{4,}|[a-z][a-z0-9-]+:v\d+)\b/g)) {
    tech.add(m[1]);
  }

  // Key negations & preservation constraints
  const constraints: string[] = [];
  const constraintChecks: Array<{ regex: RegExp; checkToken: string }> = [
    { regex: /\bno\s+paid\s+api\b|\bno\s+paid\s+services?\b/i, checkToken: 'no paid' },
    { regex: /\bno\s+external\s+libraries?\b|\bwithout\s+external\s+libraries?\b/i, checkToken: 'external librar' },
    { regex: /\bkeep\s+(?:the\s+)?current\s+layout\b/i, checkToken: 'current layout' },
    { regex: /\bdo\s+not\s+add\s+tailwind\b|\bdon't\s+add\s+tailwind\b|\bno\s+tailwind\b/i, checkToken: 'tailwind' },
    { regex: /\bdo\s+not\s+rewrite\b|\bdon't\s+rewrite\b/i, checkToken: 'rewrite' },
    { regex: /\bwait\s+for\s+my\s+attempt\b/i, checkToken: 'attempt' },
  ];

  for (const item of constraintChecks) {
    if (item.regex.test(sourceText)) {
      constraints.push(item.checkToken);
    }
  }

  return {
    technicalTokens: Array.from(tech).slice(0, 10),
    constraints,
  };
}

/**
 * Validates on-device model output before displaying it to the learner.
 */
export function validateOnDeviceRewrite(
  rawOutput: string,
  sourcePrompt: string
): RewriteValidationResult {
  const cleaned = String(rawOutput || '')
    .trim()
    .replace(/^```(?:markdown|text|prompt)?\s*\n?/i, '')
    .replace(/\n?```\s*$/i, '')
    .trim();

  const issues: string[] = [];

  if (cleaned.length < 30) {
    issues.push('Model output was too short to be a complete prompt.');
  }
  if (cleaned.length > 3500) {
    issues.push('Model output was overly long and unfocused.');
  }
  if (/\[(?:insert|paste|add|your|describe|fill|specify)[^\]]{2,40}\]/i.test(cleaned)) {
    issues.push('Model output included bracketed fill-in placeholders.');
  }
  if (/^(?:as an ai|i cannot|i'm sorry|sure,\s*here(?:'s| is))/i.test(cleaned)) {
    // Strip harmless chat preamble if present; fail if refusal
    if (/^(?:as an ai|i cannot|i'm sorry)/i.test(cleaned)) {
      issues.push('Model returned a refusal instead of a rewritten prompt.');
    }
  }

  const { technicalTokens, constraints } = extractMustPreserveTokens(sourcePrompt);
  const lowerOut = cleaned.toLowerCase();

  for (const tok of technicalTokens) {
    if (!lowerOut.includes(tok.toLowerCase())) {
      issues.push(`Dropped technical identifier "${tok}" from your original prompt.`);
    }
  }

  for (const c of constraints) {
    if (!lowerOut.includes(c.toLowerCase())) {
      issues.push(`Dropped explicit constraint referencing "${c}".`);
    }
  }

  // Clean harmless "Sure, here is..." single-line lead-in if otherwise valid
  const finalClean = cleaned.replace(/^sure,\s*here(?:'s| is)[^:\n]*:\s*\n+/i, '').trim();

  return {
    ok: issues.length === 0,
    cleanedText: finalClean,
    issues,
  };
}

/**
 * Runs an explicit user-triggered rewrite with Chrome's stable on-device LanguageModel API.
 */
export async function runOnDevicePromptRewrite(
  req: OnDeviceRewriteRequest
): Promise<OnDeviceRewriteOutcome> {
  const api = getStableLanguageModelAPI(req.api);
  if (!api) {
    return {
      ok: false,
      reason: 'This browser does not expose the stable Web LanguageModel API. Using the local rule-based rewrite.',
    };
  }

  const availability = await checkOnDeviceAIAvailability(api);
  if (availability === 'unavailable') {
    return {
      ok: false,
      reason: 'On-device AI model is unavailable on this device/browser. Using the local rule-based rewrite.',
    };
  }

  let session: LanguageModelSession | null = null;
  try {
    session = await api.create({
      temperature: 0.3,
      topK: 16,
      signal: req.signal,
      expectedInputs: [{ type: 'text', languages: ['en'] }],
      expectedOutputs: [{ type: 'text', languages: ['en'] }],
      initialPrompts: [
        {
          role: 'system',
          content: [
            'You are a concise coding prompt editor for self-taught developers.',
            'Rewrite the user draft into a single clear, ready-to-paste prompt for a coding AI.',
            'Rules:',
            '1. Output ONLY the rewritten prompt text (no preamble like "Sure, here is...").',
            '2. Preserve EVERY filename, inline code span, error message, viewport size, key name, and explicit constraint/negation (e.g. "no paid API", "keep the current layout", "do not add tailwind").',
            '3. Do NOT invent a framework, paid service, or root cause the user did not state.',
            '4. Do NOT use bracketed fill-in placeholders like [paste code here]. Instead, tell the receiving AI to ask 1-2 quick questions if key info is missing.',
            '5. Keep the prompt practical, structured, and concise with clear verification checks.',
          ].join('\n'),
        },
      ],
      monitor(m) {
        m.addEventListener('downloadprogress', (event) => {
          if (typeof event.loaded === 'number') {
            const pct = Math.max(0, Math.min(100, Math.round(event.loaded * 100)));
            req.onProgress?.(pct);
          }
        });
      },
    });

    const userMessage = [
      `Goal: ${req.goalLabel} (${req.resolvedGoal})`,
      `Original prompt: ${req.originalPrompt}`,
      `Spelling/spacing-normalized prompt: ${req.correctedPrompt}`,
      '',
      'Rewrite this into a clean, copy-ready coding prompt following all system rules.',
    ].join('\n');

    const rawResponse = await session.prompt(userMessage, { signal: req.signal });
    const validation = validateOnDeviceRewrite(rawResponse, req.correctedPrompt);

    if (!validation.ok) {
      return {
        ok: false,
        reason: 'The on-device model dropped required details from your prompt, so Dev Handbook kept the verified rule-based rewrite.',
        validationIssues: validation.issues,
      };
    }

    return {
      ok: true,
      rewrittenPrompt: validation.cleanedText,
    };
  } catch (err) {
    const msg = err instanceof Error ? err.message : 'On-device model failed or was cancelled.';
    return {
      ok: false,
      reason: `On-device AI could not complete (${msg}). Your rule-based rewrite is still ready above.`,
    };
  } finally {
    try {
      session?.destroy?.();
    } catch {
      // ignore cleanup error
    }
  }
}
