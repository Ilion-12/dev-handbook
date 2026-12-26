---
title: "Project 2: Responsive Student Portfolio Page"
description: "Build a fast, semantic, keyboard-accessible single-page portfolio using modern HTML and CSS without any frameworks."
order: 2
stage: "Learn Next"
stack: "Semantic HTML5 & Responsive CSS"
duration: "2–4 hours"
difficulty: "Beginner–Intermediate"
examplePath: "examples/student-portfolio"
keywords:
  - html
  - css
  - responsive
  - accessibility
  - portfolio
  - flexbox
  - grid
  - project
---

## Overview

Build a crisp, fast-loading personal portfolio page using pure HTML and CSS. Instead of hiding behind a template, you will craft semantic landmarks, responsive CSS Grid layouts, high-contrast typography, and keyboard-first navigation that looks sharp on both a `375px` phone and a wide desktop monitor.

## Starter Instructions

1. Create a folder `student-portfolio` with `index.html` and `styles.css`.
2. Preview locally using a local server (`python -m http.server 8000` or VS Code Live Server) rather than double-clicking the file.
3. Keep DevTools open with the Device Toolbar (`Ctrl + Shift + M` / `Cmd + Shift + M`) so you check mobile widths at every milestone.

## Milestones

### Milestone 1 — Semantic HTML Structure First (No CSS Yet)
- Add a **"Skip to main content"** link as the very first focusable element.
- Use `<header>`, `<nav>`, `<main>`, `<section>`, `<article>`, and `<footer>`.
- Include 4 real sections: **Intro / About**, **Selected Projects** (at least 2–3 cards with problem, stack, and links), **Skills / Currently Learning**, and **Contact**.
- Verify the raw unstyled HTML reads clearly from top to bottom.

### Milestone 2 — Responsive Typography & Layout
- Use CSS custom properties (`:root`) for colors, spacing, and fonts so your palette stays consistent.
- Build the project grid with `grid-template-columns: repeat(auto-fit, minmax(260px, 1fr))` so cards reflow cleanly without fragile breakpoints.
- Style clear `:focus-visible` outlines on every link and button.

### Milestone 3 — Polish, Accessibility & Deployment
- Verify contrast ratios (dark text on light background or light text on dark background — at least 4.5:1 for body text).
- Test navigating the entire page using **only the `Tab` and `Enter` keys**.
- Deploy the static folder to Vercel or GitHub Pages and verify it on a real phone.

## Definition of Done

- [ ] Zero horizontal scrolling at `375px`, `768px`, and `1280px` viewport widths.
- [ ] Every section uses proper semantic landmarks and ordered headings (`h1` → `h2` → `h3`).
- [ ] Pressing `Tab` moves logically through skip link, nav links, project links, and contact links with visible focus rings.
- [ ] Every project card describes **what the project does**, **what you learned or chose**, and links to source code or a live demo.

## Independent Stretch Task

Add a print stylesheet (`@media print`) that turns your portfolio page into a clean one-page résumé when someone presses `Ctrl + P`, **or** add CSS-only `prefers-color-scheme: dark` support using your custom properties.

## README Checklist

- [ ] Live deployed URL at the very top of the README.
- [ ] Desktop and mobile screenshots (stored in a `screenshots/` folder).
- [ ] Accessibility checks you ran (keyboard navigation, skip link, color contrast).
- [ ] Instructions to preview locally (`python -m http.server 8000`).

## Showing Your Decisions in a Portfolio

A portfolio *is* your portfolio piece — make your engineering thinking visible:
- Write 2–3 bullets in the README explaining why you chose vanilla HTML/CSS over a heavy framework (faster load, zero build complexity, mastering fundamentals).
- Mention one layout or accessibility problem you caught in DevTools (for example, fixing overflow on narrow screens or improving link contrast) and how you solved it.
- Replace placeholder "Lorem ipsum" copy with honest descriptions of real projects, even small ones like your Python Expense Summary script!
