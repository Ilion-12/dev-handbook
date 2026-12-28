---
title: "Project 11: AI-Powered Study & Code Explanation Assistant"
description: "Build a responsible AI app with a server-side API key proxy, structured JSON outputs, streaming responses, source citations, and automated prompt evaluation tests."
order: 11
stage: "Explore Later"
level: "Advanced"
stack: "TypeScript / Next.js (or Python FastAPI) + Gemini/Groq API (Server-Side)"
duration: "8–12 hours"
difficulty: "Advanced"
diagramId: "client-server"
keywords:
  - ai app
  - llm
  - streaming
  - structured output
  - server proxy
  - gemini api
  - evals
  - advanced project
---

## Prerequisites & What This Teaches

- **Prerequisites:** [Backend APIs & Auth](/learn/backend-apis-and-auth), [AI for Developers](/ai).
- **What you learn:** Protecting AI API keys strictly on the server, constraining model output with JSON schemas, streaming partial responses to the UI, scrubbing secrets from user prompts, and writing evaluation tests to catch regressions.

## Starter Structure

```text
ai-study-helper/
├── src/
│   ├── api/explain.ts    # Server route: validates input, calls LLM, enforces rate limit
│   ├── prompts/tutor.ts  # System prompt (one-hint mode + citation rule)
│   ├── guardrails.ts     # Redacts API keys/tokens before sending to provider
│   └── ui/chat.ts        # Streaming output viewer + copy/reset controls
├── evals/cases.json      # 10 fixed test cases verifying hint-first behavior
└── .env.example          # GEMINI_API_KEY=replace-me (never PUBLIC_!)
```

## Milestones

1. **Milestone 1 — Safe Server Proxy:** Create `POST /api/explain` that reads `process.env.GEMINI_API_KEY` on the server only, validates max prompt length (`<= 4,000 chars`), and returns structured JSON `{ hint, fileOrLineToCheck, nextQuestion }`.
2. **Milestone 2 — Secret Redaction & Streaming:** Automatically strip patterns resembling API keys (`sk-...`, `AIza...`, `ghp_...`) before forwarding to the model, and stream tokens cleanly to the browser with an **Abort / Stop** button.
3. **Milestone 3 — Evaluation Suite:** Run 10 fixed sample questions (e.g., beginner Python `ZeroDivisionError`, CSS flexbox bug) and assert the model gives a **hint** rather than dumping a full unexplained solution.

## Common Problems & Testing Checklist

- **Common problems:** Accidentally exposing `NEXT_PUBLIC_GEMINI_API_KEY` in client bundles; unbounded token costs without per-IP rate limiting; failing to handle provider `429 Rate Limit` responses gracefully.
- **Testing checklist:**
  - [ ] Inspect built client JS bundle — confirm API key string never appears.
  - [ ] Provider `429` or timeout renders a calm retry message instead of a blank screen.
  - [ ] Secret redactor replaces test tokens with `[REDACTED]` before outbound fetch.

## Deployment & Stretch Goals

Deploy to Vercel with `GEMINI_API_KEY` configured in Project Settings (Preview + Production). Stretch goals: add Markdown/code syntax highlighting and a "Compare before/after" diff viewer.
