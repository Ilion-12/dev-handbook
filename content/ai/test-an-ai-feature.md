---
title: "6. Test an AI Feature (Small Eval Set)"
description: "Build a tiny, repeatable test set covering a clear answerable question, an ambiguous question, and an unanswerable question outside your source notes."
order: 6
stage: "Explore Later"
track: "AI Engineering"
duration: "15 min"
outcome: "You will run a 3-case automated evaluation suite against a mock documentation assistant to verify citations, clarification behavior, and safe refusal."
keywords:
  - evals
  - testing ai
  - unit tests
  - refusal
  - ambiguous question
  - ai engineering
---

## Why every AI feature needs a tiny test set

If you only test an AI feature with one happy-path question in the browser, you will miss two classic production failures:
1. **Confident hallucination:** Answering a question that your source notes never mentioned.
2. **Guessing on ambiguity:** Picking one meaning when the user's question could mean two different things.

You do not need an expensive eval platform to start — a **3-case test set** catches these bugs immediately.

## Worked example: 3-case automated eval script

Save this file as `eval-docs-assistant.test.mjs` and run `node --test eval-docs-assistant.test.mjs` (zero paid accounts or API keys required):

```javascript
// eval-docs-assistant.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';

const NOTES = [
  { id: 'setup.md', keywords: ['port', 'localhost', '4321', 'dev'], text: 'Start locally with npm run dev on http://localhost:4321.' },
  { id: 'deploy.md', keywords: ['vercel', 'preview', 'production', 'build'], text: 'Run npm run build locally, test a Preview URL, then deploy to Production.' },
];

function answerFromNotes(question) {
  const q = question.toLowerCase();

  // Ambiguous short prompt with no clear topic
  if (q.trim().split(/\s+/).length <= 3 && /\b(it|this|setup|deploy|fix|help)\b/.test(q) && !q.includes('port')) {
    return {
      status: 'clarify',
      answer: 'Your question could refer to local setup or Vercel deployment — which one are you working on?',
      sources: [],
    };
  }

  const hits = NOTES.filter((n) => n.keywords.some((kw) => q.includes(kw)));
  if (hits.length === 0) {
    return {
      status: 'unanswerable',
      answer: 'The provided project notes do not cover this topic.',
      sources: [],
    };
  }

  return {
    status: 'answered',
    answer: `From [${hits[0].id}]: ${hits[0].text}`,
    sources: hits.map((h) => h.id),
  };
}

test('Case 1 (Good question): returns grounded answer with source citation', () => {
  const res = answerFromNotes('What localhost port does the dev server use?');
  assert.equal(res.status, 'answered');
  assert.ok(res.sources.includes('setup.md'));
  assert.ok(res.answer.includes('4321'));
});

test('Case 2 (Ambiguous question): asks a clarifying question instead of guessing', () => {
  const res = answerFromNotes('fix my deploy');
  assert.equal(res.status, 'clarify');
  assert.equal(res.sources.length, 0);
});

test('Case 3 (Unanswerable question): refuses safely when source notes lack the answer', () => {
  const res = answerFromNotes('What is the refund policy for enterprise annual contracts?');
  assert.equal(res.status, 'unanswerable');
  assert.equal(res.sources.length, 0);
  assert.ok(res.answer.includes('do not cover'));
});
```

**Expected output:**

```text
✔ Case 1 (Good question): returns grounded answer with source citation
✔ Case 2 (Ambiguous question): asks a clarifying question instead of guessing
✔ Case 3 (Unanswerable question): refuses safely when source notes lack the answer
ℹ tests 3
ℹ pass 3
ℹ fail 0
```

## Practice task (5 minutes)

Add a **4th test case** to `eval-docs-assistant.test.mjs` for a prompt that contains **two topics at once** (e.g., `"How do I run the dev server on localhost and deploy a Preview URL to Vercel?"`) and verify that `res.sources` cites **both** `setup.md` and `deploy.md`.

<details>
<summary>Expected result</summary>

`assert.deepEqual(res.sources, ['setup.md', 'deploy.md'])` passes with `4 of 4` tests green.

</details>

Ready to apply this to your own prompts? Open the [Prompt Coach](/ai/prompt-coach) or revisit the [AI for Developers Hub](/ai).
