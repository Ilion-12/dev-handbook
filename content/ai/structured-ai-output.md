---
title: "4. Work with Structured AI Output (JSON & Validation)"
description: "Ask a model for a tiny JSON contract, validate every field in your own code, and handle incomplete or broken responses gracefully."
order: 4
stage: "Learn Next"
track: "AI Engineering"
duration: "15 min"
outcome: "You will define a small JSON output contract, validate fields locally in JavaScript, and implement a safe fallback when a model returns incomplete data."
nextLesson:
  title: "5. Build a Small Documentation Assistant (Context & Evidence)"
  href: "/ai/build-a-docs-assistant"
keywords:
  - structured output
  - json
  - validation
  - schema
  - fallback
  - ai engineering
---

## Why your app must validate AI JSON

Free-form paragraphs are hard for UI components to render reliably. When your app needs badges, cards, or categories from a model, define a **small JSON contract** — and **always validate the parsed object** in your own code before displaying or saving it.

### Target JSON contract (study task tagger)

```json
{
  "category": "debugging",
  "estimatedMinutes": 20,
  "firstStep": "Open DevTools Console and read the top error line."
}
```

Rules your app enforces:
- `category` must be one of `"setup"`, `"coding"`, `"debugging"`, or `"deploy"`.
- `estimatedMinutes` must be an integer between `5` and `180`.
- `firstStep` must be a non-empty string (`>= 8` characters).

## Worked example: validating mock model responses

Save this as `validate-ai-json.mjs` and run `node validate-ai-json.mjs` (zero API key needed):

```javascript
// validate-ai-json.mjs
const ALLOWED_CATEGORIES = new Set(['setup', 'coding', 'debugging', 'deploy']);

function parseAndValidateTaskPlan(rawModelText) {
  let parsed;
  try {
    parsed = JSON.parse(rawModelText);
  } catch {
    return { ok: false, reason: 'Model returned invalid JSON', fallback: defaultFallback() };
  }

  const errors = [];
  if (!ALLOWED_CATEGORIES.has(parsed?.category)) {
    errors.push('category must be one of setup, coding, debugging, deploy');
  }
  if (!Number.isInteger(parsed?.estimatedMinutes) || parsed.estimatedMinutes < 5 || parsed.estimatedMinutes > 180) {
    errors.push('estimatedMinutes must be an integer between 5 and 180');
  }
  if (typeof parsed?.firstStep !== 'string' || parsed.firstStep.trim().length < 8) {
    errors.push('firstStep must be a non-empty string');
  }

  if (errors.length > 0) {
    return { ok: false, reason: errors.join('; '), fallback: defaultFallback() };
  }

  return {
    ok: true,
    data: {
      category: parsed.category,
      estimatedMinutes: parsed.estimatedMinutes,
      firstStep: parsed.firstStep.trim(),
    },
  };
}

function defaultFallback() {
  return {
    category: 'coding',
    estimatedMinutes: 15,
    firstStep: 'Review the task manually — automatic suggestion was incomplete.',
  };
}

const goodResponse = '{"category":"debugging","estimatedMinutes":20,"firstStep":"Open DevTools Console first."}';
const incompleteResponse = '{"category":"debugging","firstStep":"Check logs"}';
const brokenResponse = 'Sure! Here is your JSON: {category: debugging}';

console.log('1. Valid:', parseAndValidateTaskPlan(goodResponse));
console.log('2. Incomplete:', parseAndValidateTaskPlan(incompleteResponse));
console.log('3. Broken JSON:', parseAndValidateTaskPlan(brokenResponse));
```

**Expected output:**

```text
1. Valid: { ok: true, data: { category: 'debugging', estimatedMinutes: 20, firstStep: 'Open DevTools Console first.' } }
2. Incomplete: { ok: false, reason: 'estimatedMinutes must be an integer between 5 and 180', fallback: { ... } }
3. Broken JSON: { ok: false, reason: 'Model returned invalid JSON', fallback: { ... } }
```

### What your app should do when validation fails

1. **Never crash the UI** or save unvalidated fields straight to a database.
2. **Fall back safely** (show a neutral default or let the user edit the fields manually).
3. **Log the validation reason** (without user secrets) so you can tighten your prompt or schema later.

## Practice task (5 minutes)

Add an optional `confidence` field (`"low" | "medium" | "high"`) to `parseAndValidateTaskPlan`. If the model omits `confidence` or sends an unknown value like `"100%"`, default it safely to `"low"` instead of rejecting an otherwise valid response.

<details>
<summary>Expected result</summary>

Passing `'{"category":"deploy","estimatedMinutes":15,"firstStep":"Run npm run build locally first."}'` returns `{ ok: true, data: { category: 'deploy', estimatedMinutes: 15, firstStep: 'Run npm run build locally first.', confidence: 'low' } }`.

</details>
