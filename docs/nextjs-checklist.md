---
title: "React & Next.js Engineering Checklist"
description: "Practical checklist for Server vs. Client Components, parallel data fetching, caching, and clean state management."
category: "Web & Languages"
stage: "Explore Later"
order: 6
relatedLessons:
  - title: "5. Web Fundamentals: HTML, CSS, DevTools & Fetch"
    href: "/start-here/web-fundamentals"
  - title: "7. Explore Later: TypeScript, Frameworks, SQL & Backends"
    href: "/start-here/next-steps-stack"
keywords:
  - react
  - nextjs
  - server components
  - performance
  - state
  - suspense
---

# React & Next.js Engineering Checklist

Related lessons: [5. Web Fundamentals](/start-here/web-fundamentals) · [7. Explore Later](/start-here/next-steps-stack)

## Server vs. Client Boundaries

- Default to Server Components; add `'use client'` only at interactive leaf components.
- Avoid passing large non-serializable objects across the server/client boundary.
- Never import server-only secrets (`process.env.DATABASE_URL`, service keys) into a `'use client'` file — client bundles are publicly visible in the browser.

## Data Fetching & Performance

- Fetch independent requests in parallel with `Promise.all`.
- Use streaming with `<Suspense>` boundaries for slow data sections.
- Optimize images with `next/image` and explicit dimensions to avoid layout shift (CLS).

## State & Re-renders

- Derive values during render instead of syncing state inside `useEffect`.
- Keep state as close as possible to the components that read it.
