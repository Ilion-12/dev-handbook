---
title: 'React, TypeScript & Next.js Errors (Hydration, Types & Client/Server)'
description: "Fix React hydration mismatches, infinite re-render loops, TypeScript undefined errors, and Next.js Server vs Client Component boundaries."
order: 12
category: "Browser & Frontend"
errorPhrases:
  - "Hydration failed"
  - "Text content does not match server-rendered HTML"
  - "Too many re-renders"
  - "useState only works in a Client Component"
  - "Object is possibly 'undefined'"
  - "Property does not exist on type"
  - "Cannot read properties of null"
keywords:
  - react
  - typescript
  - nextjs
  - hydration
  - use client
  - useState
  - useEffect
  - undefined
---

## Exact error & what it means

```text
Error: Hydration failed because the server rendered HTML didn't match the client.
# or: You're importing a component that needs `useState`. This React hook only works in a Client Component.
# or: TS2532: Object is possibly 'undefined'.
```

These errors come from three distinct rules: (1) SSR HTML must match the browser's first render, (2) hooks/browser APIs only run in Client Components, and (3) TypeScript refuses to let you read a property that might be missing at runtime.

## First thing to check

Read the **exact component name and line number** in the error overlay or terminal output. In TypeScript, run `npx tsc --noEmit` (or `npm run check`) to see every type error cleanly in one list.

## Match what you see to what to check next

| What you see | What to check next |
| :--- | :--- |
| `Hydration failed` / mismatch on date, `Math.random()`, or `localStorage` | Never read `window`, `localStorage`, or non-deterministic `new Date().toLocaleTimeString()` directly during initial SSR render — move client-only reads into `useEffect`. |
| `Too many re-renders. React limits the number of renders` | You called `setState(...)` directly in the component body or wrote `onClick={setCount(1)}` instead of `onClick={() => setCount(1)}`. |
| `useState` / `onClick` error in Next.js App Router | Add `'use client';` as the very first line of that interactive leaf component (keep parent data-fetching components as Server Components). |
| TypeScript `Object is possibly 'undefined'` (`TS2532`) | Narrow the value first (`if (!user) return null;`) or use optional chaining + fallback (`user?.name ?? 'Guest'`) instead of silencing with `as any`. |

## Verify the fix

Run `npm run check` (or `npx tsc --noEmit`) and `npm run build`, then hard-reload the page in Chrome/Firefox and verify zero red hydration or runtime errors in DevTools **Console**.

## Related problems

- ["the page is blank"](/stuck/page-is-blank) · [Frontend Frameworks & React](/learn/frontend-frameworks-and-react) · [TypeScript Patterns](/reference/typescript-patterns)
