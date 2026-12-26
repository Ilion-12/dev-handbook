---
title: "6. Ship a Project: README, Previews & Launch Checks"
description: "Turn a local repository into a trustworthy live link: write a clear README, protect environment variables, test a preview deploy, and run launch checks."
order: 7
stage: "Learn Next"
track: "core"
duration: "25 min"
goal: "You will test a production build locally, protect secrets with .env.example, verify a preview URL, and publish cleanly."
prerequisites:
  - "Completed Git & GitHub: Commits, Pulls & Pull Requests"
  - "One small working script or website ready to share"
nextLesson:
  title: "7. Explore Later: TypeScript, Frameworks, SQL & Backends"
  href: "/start-here/next-steps-stack"
relatedRefs:
  - title: "Free Tools: Free Hosting & Student Benefits"
    href: "/free-tools?category=Hosting"
  - title: "I'm Stuck: Works locally but fails on Vercel"
    href: "/stuck/works-locally-fails-on-vercel"
  - title: "GitHub Actions CI/CD Patterns"
    href: "/reference/github-actions-ci"
  - title: "Web Security & HTTP Headers Checklist"
    href: "/reference/web-security-headers"
keywords:
  - ship
  - deploy
  - readme
  - preview deployment
  - vercel
  - environment variables
  - env
  - checklist
  - production
---

## Build locally and test a preview first

Never discover a broken build for the first time on your live URL. Run the exact production build locally, test a **preview deployment** (a private/branch URL), and promote to production only after it passes:

```bash
# 1. Run the exact production build locally first
npm run build

# 2. Deploy a preview URL and test it in a real browser
vercel

# 3. Deploy to production once the preview passes
vercel --prod
```

**Expected result:** `npm run build` exits with 0 errors, and your preview URL loads cleanly in a private browser window.

## Protect environment variables before pushing

**Environment variables** store secrets (API keys, database URLs) outside your source code so they never enter Git history. Commit a placeholder `.env.example`, and add `.env` / `.env.local` to `.gitignore`:

```text
# .env.example (SAFE to commit)
PUBLIC_SITE_URL=http://localhost:4321
API_KEY=replace-with-your-key
```

Check `git status` before pushing. On Vercel, add real values under **Project Settings → Environment Variables** (or `vercel env add`) for Preview and Production separately.

## Write a README anyone can run in 60 seconds

1. **What it does:** One plain sentence + a live demo link or screenshot.
2. **Run locally:** Exact copy-paste commands + required Node/Python version.
3. **Key decisions:** Two or three bullets explaining what you chose or fixed yourself.
4. **Environment variables:** Variable names from `.env.example` (never real secrets).

## Run the pre-share launch checklist

Check these five items on your **preview URL** before sharing:

- [ ] **Direct URLs work:** Refresh a nested page (not just `/`) to verify no 404 routing errors.
- [ ] **Clean DevTools Console:** Zero uncaught JavaScript errors or red `404` assets.
- [ ] **Mobile (`375px`):** Zero horizontal scrolling and readable tap targets.
- [ ] **Keyboard:** Press `Tab` through links, forms, and buttons — focus outline stays visible.
- [ ] **Zero leaked secrets:** Check `git status` and DevTools Network to verify no private keys are exposed.

## Try a small variation

Pick one local project folder, add a 4-section `README.md` (plus `.env.example` if it uses config), run its build command, and inspect the output in a fresh private/incognito window.

<details>
<summary>Hint (try before peeking at the solution)</summary>

An incognito window starts with an empty cache and empty `localStorage`, showing you the exact experience a first-time visitor or reviewer gets.

</details>

<details>
<summary>Solution</summary>

```markdown
# Study Planner

A browser study planner that tracks subjects, sessions, and completion locally with zero backend.

## Live Demo
https://your-project.vercel.app

## Run Locally
python -m http.server 8000

## Design Decisions
- Stored data under a versioned `localStorage` key (`study-planner:v1`).
- Used semantic `<form>` and `<button>` elements for full keyboard access.
```

</details>

## Where to go deeper

- [MIT Missing Semester (2026) — Packaging and Shipping Code](https://missing.csail.mit.edu/2026/shipping-code/) — Dependencies, build artifacts, and reproducible releases.
- [Vercel Docs — Deployments Overview](https://vercel.com/docs/deployments) — Primary docs for Preview vs. Production deployments and env vars.
