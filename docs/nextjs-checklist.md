# React & Next.js Engineering Checklist

## Server vs. Client Boundaries

- Default to Server Components; add `'use client'` only at interactive leaf components.
- Avoid passing large non-serializable objects across the server/client boundary.

## Data Fetching & Performance

- Fetch independent requests in parallel with `Promise.all`.
- Use streaming with `<Suspense>` boundaries for slow data sections.
- Optimize images with `next/image` and explicit dimensions to avoid layout shift (CLS).

## State & Re-renders

- Derive values during render instead of syncing state inside `useEffect`.
- Keep state as close as possible to the components that read it.
