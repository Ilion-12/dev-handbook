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

## Symptom

`npm run dev` looks great on your laptop, but deploying to Vercel either fails during the build step or serves broken pages / `500` / `404` errors in production.

## First Check

Run the **production build locally** (`npm run build`), not just `npm run dev`. Dev servers skip strict type checks, bundling, and static page generation that Vercel always runs.

## Likely Causes

1. **Filename case sensitivity (Windows/macOS vs. Linux):** Windows treats `Header.astro` and `header.astro` as the same file; Vercel builds on **Linux**, which fails with `Module not found` if casing does not match exactly.
2. **Missing Environment Variables:** Your `.env.local` works on your laptop, but `.env.local` is gitignored — Vercel does not have those variables unless you add them in **Project Settings → Environment Variables** (or `vercel env add`).
3. **Node.js or dependency mismatch:** A package was installed globally on your machine or missing from `package.json` (`dependencies` vs `devDependencies`), or `package-lock.json` is out of sync.
4. **Hardcoded `localhost` URLs:** Code calling `fetch('http://localhost:3000/api/...')` fails for real visitors on `https://your-site.vercel.app`. Use relative paths like `fetch('/api/...')` instead.

## How to Tell Them Apart

Inspect the **exact Vercel build log** (in the Vercel dashboard or via `vercel inspect <url> --logs`):

- **Build fails with `Cannot find module './Component'`?** Check exact filename casing with `git ls-files`.
- **Build fails with TypeScript / Astro / Next.js errors?** Run `npm run check && npm run build` locally and fix every error before pushing.
- **Build succeeds, but deployed page shows `undefined` config or `500` API error?** Check missing Environment Variables in Preview/Production and verify you redeployed *after* adding them.
- **Build succeeds, but Network tab tries to hit `localhost`?** Search your repo for `localhost` and replace with relative URLs or an environment variable.

## How to Verify the Fix

1. Run `npm run build` locally with zero errors.
2. Deploy a **Preview** first (`vercel` or open a PR) and inspect the preview URL in a fresh browser tab with DevTools open.
3. Only after the preview passes, deploy to production (`vercel --prod` or merge to `main`).
