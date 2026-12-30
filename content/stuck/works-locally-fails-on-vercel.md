---
title: '"works locally but fails on Vercel"'
description: "Your project runs fine on localhost, but the Vercel build fails or the deployed live URL breaks."
order: 6
category: "Deployment & Vercel"
errorPhrases:
  - "works locally but fails on Vercel"
  - "vercel build failed"
  - "works on localhost"
  - "404 on refresh"
  - "missing environment variable"
  - "case sensitive import"
keywords:
  - vercel
  - deployment
  - build
  - env
  - environment variables
  - linux
  - case sensitivity
  - node version
---

## First check: run the production build locally

Run `npm run build` on your computer — not just `npm run dev`. Local dev servers skip strict type-checking, static route generation, and production bundling that Vercel always runs.

## Match what you see to what to check next

| What you see | What to check next |
| :--- | :--- |
| Vercel build fails with `Cannot find module './Header'` | **Filename casing mismatch:** Windows/macOS ignore letter case, but Vercel builds on Linux. Check exact names with `git ls-files`. |
| Build fails with TypeScript / Astro / Next.js compiler errors | Run `npm run check` and `npm run build` locally and fix every error before pushing. |
| Build succeeds, but deployed app throws `500` or shows `undefined` config | **Missing environment variables:** `.env.local` is gitignored. Add variables in Vercel **Project Settings → Environment Variables** (or `vercel env add`) and redeploy. |
| Build succeeds, but Network tab calls `http://localhost:3000/...` | Replace hardcoded `localhost` URLs with relative paths (`/api/...`) or an environment variable. |
| Build fails with missing package or lockfile mismatch | Confirm the package is in `package.json` (`dependencies` vs `devDependencies`) and push an up-to-date `package-lock.json`. |

## Verify the fix

1. Confirm `npm run build` passes locally with zero errors.
2. Test the **Preview URL** first in a private browser window with DevTools open.
3. Promote or merge to production only after the preview passes.

## Practice in the Interactive Lab

Want to walk through a real Preview-vs-Production environment variable failure step by step? Try the [Interactive Debugging Lab — Vercel: Works in Preview, Fails in Production](/stuck/debugging-lab?lab=vercel-preview-vs-production).
