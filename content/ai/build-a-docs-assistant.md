---
title: "5. Build a Small Documentation Assistant (Context & Evidence)"
description: "Retrieve relevant snippets from sample project notes, inject only that context into a prompt, and require quoted evidence so the assistant refuses to guess."
order: 5
stage: "Learn Next"
track: "AI Engineering"
duration: "20 min"
outcome: "You will build a runnable local documentation assistant over sample project notes that retrieves relevant context, cites its source, and refuses to guess when a fact is missing."
nextLesson:
  title: "6. Test an AI Feature (Small Eval Set)"
  href: "/ai/test-an-ai-feature"
keywords:
  - documentation assistant
  - rag
  - retrieval
  - grounding
  - citations
  - evidence
  - ai engineering
---

## Why models need context + evidence rules

A general AI model does **not** know your private project's ports, folder structure, or deployment rules. Giving it only the **2–3 most relevant project notes** (often called **retrieval-augmented generation**, or RAG) and requiring it to cite the matching note prevents made-up answers.

## Worked example: local docs assistant over sample notes

Save this runnable script as `docs-assistant.mjs` and run `node docs-assistant.mjs` (zero API keys required):

```javascript
// docs-assistant.mjs — sample project notes + simple retrieval + grounded mock responder
const PROJECT_NOTES = [
  {
    id: 'setup.md',
    title: 'Local Setup',
    text: 'Run npm install, copy .env.example to .env.local, and start the dev server with npm run dev on http://localhost:4321.',
  },
  {
    id: 'deploy.md',
    title: 'Deployment Rules',
    text: 'Always run npm run build locally first. Add PUBLIC_SITE_URL in Vercel Project Settings for both Preview and Production.',
  },
  {
    id: 'testing.md',
    title: 'Testing Policy',
    text: 'Run npm test before opening a pull request. Pure helper tests live in the tests/ folder using node --test.',
  },
];

export function retrieveNotes(question, notes = PROJECT_NOTES, limit = 2) {
  const words = question
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, ' ')
    .split(/\s+/)
    .filter((w) => w.length >= 3);

  return notes
    .map((note) => {
      const hay = `${note.title} ${note.text}`.toLowerCase();
      const hits = words.filter((w) => hay.includes(w)).length;
      return { note, hits };
    })
    .filter((x) => x.hits > 0)
    .sort((a, b) => b.hits - a.hits)
    .slice(0, limit)
    .map((x) => x.note);
}

export function buildGroundedPrompt(question, matchedNotes) {
  const contextBlock = matchedNotes
    .map((n) => `[${n.id}] ${n.title}: ${n.text}`)
    .join('\n');

  return [
    'Answer ONLY using the project notes below.',
    'Cite the exact note filename in brackets (for example [setup.md]) and quote the supporting phrase.',
    'If the notes do not contain the answer, reply: "The provided project notes do not cover this."',
    '',
    'Project notes:',
    contextBlock || '(No matching notes found)',
    '',
    `Question: ${question}`,
  ].join('\n');
}

export function mockGroundedAnswer(question, notes = PROJECT_NOTES) {
  const matched = retrieveNotes(question, notes);
  if (matched.length === 0) {
    return {
      answered: false,
      answer: 'The provided project notes do not cover this.',
      sources: [],
    };
  }
  const top = matched[0];
  return {
    answered: true,
    answer: `Based on [${top.id}]: "${top.text}"`,
    sources: matched.map((n) => n.id),
  };
}

console.log('Q1 (port):', mockGroundedAnswer('What localhost port does the dev server use?'));
console.log('Q2 (billing):', mockGroundedAnswer('What Stripe webhook secret should we configure?'));
```

**Expected output:**

```text
Q1 (port): { answered: true, answer: 'Based on [setup.md]: "Run npm install, copy .env.example to .env.local, and start the dev server with npm run dev on http://localhost:4321."', sources: [ 'setup.md' ] }
Q2 (billing): { answered: false, answer: 'The provided project notes do not cover this.', sources: [] }
```

## Practice task (5 minutes)

1. Add a fourth sample note (`database.md`: `"PostgreSQL migrations live in supabase/migrations/ and every public table must enable Row Level Security."`) to `PROJECT_NOTES`.
2. Ask `"Where do database migrations live?"` and verify `sources` includes `database.md`.
3. Paste the output of `buildGroundedPrompt(...)` into [Prompt Coach](/ai/prompt-coach) and verify that it already includes Goal, Context, Constraints, and Evidence rules!

<details>
<summary>Expected result</summary>

`mockGroundedAnswer('Where do database migrations live?')` returns `answered: true` with `sources: ['database.md']` and quotes the exact migration folder sentence.

</details>
