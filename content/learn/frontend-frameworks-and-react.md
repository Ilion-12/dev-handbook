---
title: "Frontend Frameworks (React, Next.js, Vue, Angular), Accessibility & Testing"
description: "Know when to move from vanilla DOM to a component framework, compare React/Next.js vs Vue vs Angular, and ship accessible, tested UI."
track: "Frontend Development"
level: "Intermediate"
stage: "Learn Next"
order: 3
duration: "40 min"
prerequisites:
  - "Completed 5. Web Fundamentals (HTML, CSS, DevTools & Fetch)"
  - "Comfortable with JavaScript arrays, objects, and async/await"
diagramIds:
  - "three-tier"
nextLesson:
  title: "Backend APIs, Auth & Security"
  href: "/learn/backend-apis-and-auth"
relatedRefs:
  - title: "5. Web Fundamentals"
    href: "/start-here/web-fundamentals"
  - title: "React & Next.js Engineering Checklist"
    href: "/reference/nextjs-checklist"
  - title: "Project 3: Browser Study Planner"
    href: "/projects/study-planner"
keywords:
  - frontend
  - react
  - nextjs
  - vue
  - angular
  - accessibility
  - a11y
  - dom
  - frontend testing
  - components
---

## What you will learn

- Understand the exact pain point that **component frameworks** solve (keeping UI synchronized with changing state).
- Compare **React / Next.js**, **Vue**, and **Angular** as alternatives and pick one cleanly.
- Apply non-negotiable **accessibility (a11y)** habits and write a fast frontend behavior test.

## Why this matters

In a 3-button static page, vanilla HTML + JS is faster and simpler. Once an app has filters, modals, forms, and live totals sharing the same data, manually updating 8 DOM nodes by hand creates stale UI bugs. Frameworks turn UI into a pure function of state: `UI = render(state)`.

## Choosing ONE framework (they are alternatives)

| Framework | Core Mental Model | Best Fit |
| :--- | :--- | :--- |
| **React + Next.js** | Components are JS functions returning JSX; Next.js adds routing, server rendering, and API routes. | Broadest job market, huge ecosystem, strong full-stack web apps. |
| **Vue + Nuxt** | Single-file `.vue` components with approachable HTML templates and built-in reactivity. | Fast learning curve, clean separation of template/script/style. |
| **Angular** | Full batteries-included TypeScript framework (DI, router, forms, RxJS). | Large enterprise teams that want strict conventions out of the box. |
| **Astro** *(used by this site!)* | Ships zero JS by default; hydrates interactive islands only where needed. | Content sites, handbooks, blogs, marketing pages, documentation. |

## Practical code example: Declarative state in React (vs manual DOM updates)

```tsx
import { useState } from 'react';

interface Task {
  id: number;
  title: string;
  done: boolean;
}

export function TaskCounter({ initialTasks }: { initialTasks: Task[] }) {
  const [tasks, setTasks] = useState(initialTasks);

  function toggleTask(id: number) {
    setTasks((prev) =>
      prev.map((t) => (t.id === id ? { ...t, done: !t.done } : t))
    );
  }

  const remaining = tasks.filter((t) => !t.done).length;

  return (
    <section aria-labelledby="tasks-heading">
      <h2 id="tasks-heading">Tasks ({remaining} left)</h2>
      <ul>
        {tasks.map((task) => (
          <li key={task.id}>
            <button
              type="button"
              aria-pressed={task.done}
              onClick={() => toggleTask(task.id)}
            >
              {task.done ? '✓' : '○'} {task.title}
            </button>
          </li>
        ))}
      </ul>
    </section>
  );
}
```

## Step-by-step instructions (accessibility & frontend testing)

1. **Test keyboard-only navigation first:** Unplug your mouse for 60 seconds and press `Tab`, `Shift+Tab`, `Enter`, `Space`, and `Escape` across every interactive control.
2. **Keep pure state logic separate from UI components:** Put filtering, validation, and totals in plain `.ts` / `.mjs` modules so unit tests run in milliseconds with `node --test` or Vitest.
3. **Run local dev and production builds** in your terminal (PowerShell or Bash):
   ```bash
   npm install
   npm run dev
   npm run build
   ```

## Common mistakes

- **Mutating state directly (`tasks[0].done = true`):** React will not re-render because the array reference did not change. Always return a new array via `.map()` / `.filter()`.
- **Using `<div onClick={...}>` instead of `<button type="button">`:** Divs are not keyboard-focusable and break screen readers.
- **Using array index as `key={idx}` on reorderable/filterable lists:** Always use a stable unique `task.id`.

## Hands-on exercise

Add a filter state (`'all' | 'active' | 'completed'`) to `TaskCounter` above so clicking a filter button shows only matching tasks while keeping the heading count accurate.

<details>
<summary>Hint</summary>

Store `const [filter, setFilter] = useState<'all' | 'active' | 'completed'>('all');`. Compute `visibleTasks` during render without duplicating `tasks` into a second state array.

</details>

<details>
<summary>Solution</summary>

```tsx
const [filter, setFilter] = useState<'all' | 'active' | 'completed'>('all');
const visibleTasks = tasks.filter((t) =>
  filter === 'all' ? true : filter === 'completed' ? t.done : !t.done
);
```

**Expected output:** Clicking `Active` displays only unfinished tasks while `Tasks (N left)` stays synchronized automatically.

</details>

## Knowledge check

1. Why shouldn't you store `visibleTasks` in a second `useState` hook? *(Answer: derived state goes out of sync when `tasks` updates — compute it directly during render.)*
2. What HTML attribute tells screen readers whether a toggle button is currently active? *(Answer: `aria-pressed="true"` / `"false"`.)*
