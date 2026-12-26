---
title: "Curriculum Notes & Source Comparison"
description: "Maintainer note comparing six primary learning curricula, explaining the sequencing of Dev Handbook, and noting when to use each external source."
category: "About & Maintainer Notes"
stage: "Learn Now"
order: 99
relatedLessons:
  - title: "Start Here Roadmap"
    href: "/start-here"
  - title: "AI for Developers"
    href: "/ai"
keywords:
  - curriculum
  - mdn
  - odin project
  - cs50p
  - missing semester
  - github skills
  - diataxis
  - sources
---

# Curriculum Notes & Source Comparison

This maintainer note records the primary curriculum research behind **Dev Handbook**, the gaps we intentionally bridge, and when to send learners directly to each external source.

## Source Comparison (Scope & Sequencing)

| Source | Primary Strength & Order | Best Moment to Use It |
| :--- | :--- | :--- |
| **[MDN Curriculum](https://developer.mozilla.org/en-US/curriculum/)** | Web-standards-first roadmap: Getting Started (soft skills, environment setup, first website) → Core (semantic HTML, CSS layout, JS fundamentals, accessibility, Git) → Extensions. | When learning HTML semantics, accessibility, CSS layout, or checking authoritative browser APIs. |
| **[The Odin Project — Foundations](https://www.theodinproject.com/paths/foundations/courses/foundations/)** | Project-driven full-stack web onboarding: Mindset & Asking for Help → Installations & CLI → Git → HTML/CSS/Flexbox → JS Basics, Problem Solving, Understanding Errors, DOM. | When you want full, structured front-end projects with community norms and thorough error-reading practice. |
| **[Harvard CS50P](https://cs50.harvard.edu/python/)** | 10-week Python progression: Functions & Variables → Conditionals → Loops → Exceptions → Libraries → Unit Tests → File I/O → Regex → OOP → Final Project. | When you want deep, rigorous Python fundamentals, exception handling, and unit testing practice. |
| **[MIT Missing Semester (2026)](https://missing.csail.mit.edu/2026/)** | Practical engineering tools missing from university courses: Shell → CLI Environment → Dev Tools → Debugging & Profiling → Git → Packaging & Shipping → Agentic Coding → Code Quality. | Once basics feel steady and you want mastery of shells, debuggers, Git internals, shipping, and responsible AI workflows. |
| **[GitHub Skills](https://skills.github.com/)** | Short interactive GitHub Actions sandbox courses (Introduction to GitHub, pull requests, Pages, Actions). | When practicing branches, pull requests, and merges inside a safe, live GitHub repository. |
| **[Diátaxis](https://diataxis.fr/)** | Documentation architecture separating **Tutorials** (learning), **How-to Guides** (problem-solving), **Reference** (lookup), and **Explanation** (concepts) to prevent mode-mixing. | Used to structure this entire handbook so lessons (`Start Here`), troubleshooting (`I'm Stuck`), and lookup sheets (`Reference`) stay clean and distinct. |

## Gaps Across Sources That Dev Handbook Bridges

No single source puts every early survival skill in one beginner-friendly sequence:

1. **First-time Windows & macOS terminal friction:** Most CS courses assume Unix/Bash; Dev Handbook labels PowerShell and Bash clearly only where they diverge.
2. **Dual standalone beginner tracks:** CS50P is Python-only while MDN and Odin are web/JavaScript-only. Dev Handbook offers standalone Python and JavaScript basics lessons feeding into shared Git, debugging, and shipping fundamentals.
3. **Reading errors & DevTools early:** Beginners often hit blank screens or `TypeError`s before learning DevTools. Our [Interactive Debugging Lab](/stuck/debugging-lab) and searchable [I'm Stuck](/stuck) guides use exact beginner search phrases.
4. **Asking for help & checking AI output:** Combining Odin's *Asking for Help* habits with MIT Missing Semester 2026's *Agentic Coding* discipline, our [AI for Developers](/ai) section enforces one-hint learning, secret scrubbing, diff review, and primary-doc verification.
5. **Shipping a first project end to end:** We connect local coding directly to README quality, `.env` hygiene, preview deployments, and pre-launch checks before introducing heavier stacks (`Explore Later`).

## Diátaxis Mapping in This Repository

- **Tutorials:** `content/start-here/*.md` — ordered, hands-on lessons with a guaranteed small win.
- **How-to Guides:** `content/stuck/*.md`, `content/projects/*.md`, `content/ai/*.md` — goal-oriented recipes and troubleshooting.
- **Reference:** `docs/*.md` — preserved as the single source of truth on GitHub and rendered directly at `/reference/<slug>`.
- **Explanation:** Sequencing rationale in `content/start-here/next-steps-stack.md` and this maintainer note.
