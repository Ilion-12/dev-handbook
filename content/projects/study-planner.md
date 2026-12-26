---
title: "Project 3: Browser-Based Study Planner"
description: "Build an interactive study session planner in vanilla JavaScript that filters tasks, tracks progress, and saves data locally to the browser."
order: 3
stage: "Learn Next"
stack: "HTML, CSS, Vanilla JavaScript & localStorage"
duration: "3–5 hours"
difficulty: "Intermediate Beginner"
examplePath: "examples/study-planner"
keywords:
  - javascript
  - study planner
  - localstorage
  - dom
  - events
  - state
  - project
  - frontend
---

## Overview

Build a browser-based Study Planner that lets a student add study tasks with a subject and estimated minutes, filter by status (`All`, `Active`, `Completed`), mark sessions complete, and persist everything in `localStorage` so tasks survive a page reload — with no database, login, or backend required.

## Starter Instructions

1. Create a folder `study-planner` with `index.html`, `styles.css`, `planner-core.mjs`, and `app.js`.
2. Notice the split: put pure data functions (adding, toggling, filtering, calculating total study minutes) in `planner-core.mjs` so you can test them directly with `node --test`, and keep DOM rendering + `localStorage` in `app.js`.
3. Serve locally with `python -m http.server 8000` (ES modules require an HTTP server rather than `file://`).

## Milestones

### Milestone 1 — Pure State & Unit Tests
- Define a clean task object shape: `{ id, title, subject, minutes, done, createdAt }`.
- Write pure functions in `planner-core.mjs`: `addTask`, `toggleTask`, `deleteTask`, `filterTasks`, and `summarizeMinutes`.
- Write unit tests in `planner.test.mjs` and run `node --test planner.test.mjs`.

### Milestone 2 — Accessible Form, List Rendering & Filtering
- Build a `<form>` with labeled inputs for Task Title, Subject, and Minutes (validate non-empty title and positive minutes).
- Render tasks using `document.createElement` and `textContent` (never raw `innerHTML` with user input, preventing XSS bugs).
- Add filter buttons (`All`, `Active`, `Completed`) with `aria-pressed` state and a live summary banner (`"2 of 5 sessions completed · 75 min planned"`).

### Milestone 3 — Persistent `localStorage` & Empty/Error States
- Save the task array under a versioned key (`study-planner:v1`).
- Wrap `JSON.parse` and `localStorage` calls in `try / catch` so corrupted storage never crashes the page.
- Show a helpful empty state message when no tasks match the current filter.

## Definition of Done

- [ ] Adding, completing, filtering, and deleting tasks all work without page reloads.
- [ ] Refreshing the browser (`F5`) restores every saved task and completion state.
- [ ] Submitting an empty title shows a clear inline validation message instead of adding a blank row.
- [ ] `node --test planner.test.mjs` passes all core logic tests.
- [ ] Works cleanly on a `375px` mobile screen and via keyboard alone.

## Independent Stretch Task

Add a **"Export JSON / Import JSON"** backup button so a student can move their study plan to another device, **or** add a Pomodoro countdown timer linked to the currently selected task.

## README Checklist

- [ ] Live demo link (deployed to Vercel or GitHub Pages).
- [ ] List of features and explicit note that data stays private in the user's browser (`localStorage`).
- [ ] Local run command (`python -m http.server 8000`) and test command (`node --test`).
- [ ] Architecture note explaining why pure state helpers are separated from DOM code.

## Showing Your Decisions in a Portfolio

This project is a goldmine for interviews and portfolio reviews if you highlight your engineering choices:
- Explain **why** you separated `planner-core.mjs` from `app.js` (pure functions can be tested in milliseconds with `node --test` without mocking the browser).
- Explain **why** you used `textContent` instead of `innerHTML` (prevents accidental HTML injection if a task title contains `<script>` or `<b>`).
- Explain **why** you versioned your `localStorage` key (`study-planner:v1`) and guarded `JSON.parse` with `try/catch`.
