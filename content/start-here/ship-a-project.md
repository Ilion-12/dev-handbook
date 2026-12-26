---
title: "6. Ship a Project: README, Previews & Launch Checks"
description: "Turn a local repository into a trustworthy live link: write a clear README, protect environment variables, test a preview deploy, and run launch checks."
order: 7
stage: "Learn Next"
track: "core"
duration: "25 min"
goal: "Prepare a project repository with a complete README, clean .gitignore, verified preview deployment, and pre-share quality checks."
prerequisites:
  - "Completed Git & GitHub: Commits, Pulls & Pull Requests"
  - "Have one small working script or website ready to share"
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

## 1. Write a README Anyone Can Run in 60 Seconds

A strong `README.md` answers four questions immediately:

1. **What does this do?** (One plain sentence + a live link or screenshot.)
2. **How do I run it locally?** (Exact copy-paste commands + prerequisites like Node or Python version.)
3. **What decisions did I make?** (One short section explaining trade-offs or improvements you added.)
4. **What environment variables are required?** (Document names in `.env.example`, never real values.)

## 2. Protect Environment Variables Before Your First Push

Secrets belong in environment variables — **never** in Git history:

```text
# .env.example (SAFE to commit)
PUBLIC_SITE_URL=http://localhost:4321
API_KEY=replace-with-your-key
```

Add `.env` and `.env.local` to `.gitignore`, then check what Git is about to commit:

```bash
git status
```

If you deploy to Vercel, add real values in **Project Settings → Environment Variables** (or via `vercel env add`) for Preview and Production separately.

## 3. Preview Deployment First, Production Second

Never discover a broken build for the first time on your live production URL.

One small example workflow with Vercel CLI (or GitHub pull requests connected to Vercel):

```bash
# 1. Run the exact production build locally first
npm run build

# 2. Deploy a preview URL and test it in a real browser
vercel

# 3. Once the preview passes your checks, deploy to production
vercel --prod
```

## 4. Pre-Share Launch Checklist

Run through these checks on your **preview URL** before sharing the live link:

- [ ] **Direct URL navigation works:** Refresh a nested page (not just `/`) to verify there are no 404 routing errors.
- [ ] **Clean DevTools console:** Zero uncaught JavaScript errors or broken asset 404s.
- [ ] **Mobile check (`375px` width):** No clipped text, no sideways page scrolling, tap targets work.
- [ ] **Keyboard check:** Press `Tab` through navigation links, forms, and buttons — focus outline stays visible.
- [ ] **No secrets leaked:** Inspect `git status` and browser Network/source tabs to confirm zero private keys are exposed.

## 5. Your Turn: Try This Task

Pick one project folder on your computer and add a `.env.example` (if it uses configuration) plus a 4-section `README.md`. Then run your local build command and test the built output in a fresh private/incognito browser window.

<details>
<summary>Hint (try before peeking at the solution)</summary>

In an incognito window, your browser has no cached assets and no old `localStorage` data — it shows you the exact experience a first-time visitor or recruiter gets.

</details>

<details>
<summary>Solution</summary>

```markdown
# Study Planner

A lightweight browser study planner that tracks subjects, sessions, and completion locally with zero backend.

## Live Demo
https://your-project.vercel.app

## Run Locally
npm install
npm run dev

## Design Decisions
- Stored data in `localStorage` with a versioned key so future schema updates do not break saved items.
- Used semantic `<form>` and `<button>` elements so every action works from the keyboard.
```

</details>

## Expected Result

A stranger can clone your repository, run the exact commands in `README.md`, and verify the live link with zero missing files or console errors.

## Where to Go Deeper (Primary Sources)

- [MIT Missing Semester (2026) — Packaging and Shipping Code](https://missing.csail.mit.edu/2026/shipping-code/) — Best overview of dependencies, build artifacts, and reproducible releases.
- [Vercel Docs — Deployments Overview](https://vercel.com/docs/deployments) — Best primary reference for Preview vs. Production deployments and environment variables.

## Next Step

Ready to see how TypeScript, frameworks, SQL, and backend APIs fit into your roadmap? Read [7. Explore Later: TypeScript, Frameworks, SQL & Backends](/start-here/next-steps-stack).
