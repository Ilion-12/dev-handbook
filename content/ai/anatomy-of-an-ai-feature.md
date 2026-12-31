---
title: "3. Understand What an AI Feature Needs"
description: "Learn the four moving parts of an AI-powered software feature — inputs, server-side model calls, validated outputs, and safe API key boundaries."
order: 3
stage: "Learn Next"
track: "AI Engineering"
duration: "15 min"
outcome: "You will map the request flow of an AI feature, explain why API keys belong on the server, and run a local mock handler with zero paid credentials."
nextLesson:
  title: "4. Work with Structured AI Output (JSON & Validation)"
  href: "/ai/structured-ai-output"
keywords:
  - ai engineering
  - api key
  - server side
  - architecture
  - inputs
  - outputs
  - mock model
---

## The 4 parts every AI feature needs

When you build a feature that uses a model (like a study-note summarizer or Q&A box), the model is **only one step** in a normal web backend:

```text
[ Browser UI ]
   │  1. Sends user input (never holds the model API key)
   ▼
[ Your Server Route: POST /api/summarize ]
   │  2. Validates input length & reads process.env.MODEL_API_KEY
   │  3. Calls Model API with system instructions + context
   ▼
[ Model Provider API ]
   │  4. Returns draft text or JSON
   ▼
[ Your Server Route ]
   │  5. Validates output, handles timeouts/errors, returns safe JSON
   ▼
[ Browser UI ]  ──► Renders answer + fallback error state cleanly
```

### Where API keys belong (non-negotiable rule)

- **NEVER** put a secret model API key inside client-side browser JavaScript or prefix it with `PUBLIC_` / `NEXT_PUBLIC_` / `VITE_`. Anyone can inspect DevTools **Network** and steal it in 5 seconds.
- **ALWAYS** keep model keys in server-only environment variables (such as `MODEL_API_KEY` in `.env.local` locally and Vercel Environment Variables in production) and call the model from a server route or edge function.

## Worked example: a mock AI endpoint you can run locally

Save this tiny Node script as `ai-feature-demo.mjs` and run `node ai-feature-demo.mjs` — it simulates the exact server boundary using a mock model function (zero API key required):

```javascript
// ai-feature-demo.mjs (run with: node ai-feature-demo.mjs)
async function mockModelCall(prompt, apiKey) {
  if (!apiKey) throw new Error('Missing server-side MODEL_API_KEY');
  return {
    summary: `Summary (${prompt.length} chars): Focus on isolating one cause and verifying with a test.`,
    model: 'mock-text-v1',
  };
}

async function handleSummarizeRequest(body, env) {
  const text = typeof body?.text === 'string' ? body.text.trim() : '';
  if (text.length < 10 || text.length > 2000) {
    return { status: 400, json: { error: 'Input must be between 10 and 2000 characters.' } };
  }

  try {
    const result = await mockModelCall(text, env.MODEL_API_KEY);
    return { status: 200, json: result };
  } catch (err) {
    return { status: 503, json: { error: 'AI helper is temporarily unavailable. Try again shortly.' } };
  }
}

console.log('Valid:', await handleSummarizeRequest({ text: 'Check Console, then Network, then Sources.' }, { MODEL_API_KEY: 'demo-server-only' }));
console.log('Too short:', await handleSummarizeRequest({ text: 'hi' }, { MODEL_API_KEY: 'demo-server-only' }));
console.log('Missing key:', await handleSummarizeRequest({ text: 'Check Console, then Network, then Sources.' }, {}));
```

**Expected output:**

```text
Valid: { status: 200, json: { summary: 'Summary (42 chars): Focus on isolating one cause and verifying with a test.', model: 'mock-text-v1' } }
Too short: { status: 400, json: { error: 'Input must be between 10 and 2000 characters.' } }
Missing key: { status: 503, json: { error: 'AI helper is temporarily unavailable. Try again shortly.' } }
```

## Practice task (5 minutes)

Add a **length check and timeout guard** to `handleSummarizeRequest`:

1. Reject any input containing the placeholder string `"sk-"` (a quick safety net warning users not to paste API keys) with HTTP `400` and message `"Remove API keys before submitting."`.
2. Re-run `node ai-feature-demo.mjs` with `{ text: 'My key is sk-demo123456' }` and verify it returns `status: 400` without ever calling `mockModelCall`.

<details>
<summary>Expected result</summary>

```text
Blocked secret: { status: 400, json: { error: 'Remove API keys before submitting.' } }
```

</details>
