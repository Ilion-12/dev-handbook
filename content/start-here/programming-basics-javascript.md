---
title: "2B. Programming Basics (JavaScript Track)"
description: "Learn variables, conditions, loops, functions, and problem decomposition in modern JavaScript (Node.js or browser)."
order: 3
stage: "Learn Now"
track: "javascript"
duration: "35 min"
goal: "You will write a JavaScript file that totals study hours with a loop, checks a weekly target, and returns a result from a reusable function."
prerequisites:
  - "Completed Setup, Files, Terminal & Your First Program"
  - "Node.js installed (node --version prints v20+ or v22+)"
nextLesson:
  title: "3. Git & GitHub: Commits, Pulls & Pull Requests"
  href: "/start-here/git-and-github"
relatedRefs:
  - title: "Project 3: Browser-Based Study Planner"
    href: "/projects/study-planner"
  - title: "TypeScript Practical Patterns"
    href: "/reference/typescript-patterns"
keywords:
  - javascript
  - node
  - const
  - let
  - conditionals
  - loops
  - functions
  - arrays
  - web
---

## Run your first JavaScript file

Save these 6 lines as `studyHours.js` and run `node studyHours.js`:

```javascript
const dailyHours = [1.5, 2.0, 0.5, 2.5, 1.5];
let total = 0;
for (const hours of dailyHours) {
  total += hours;
}
console.log(`Total study hours: ${total.toFixed(1)}`);
```

**Expected output:** `Total study hours: 8.0`

### Trace the loop step by step

| Pass | `hours` | `total` before | `total += hours` |
| :--- | :--- | :--- | :--- |
| 1 | `1.5` | `0` | `1.5` |
| 2 | `2.0` | `1.5` | `3.5` |
| 3 | `0.5` | `3.5` | `4.0` |
| 4 | `2.5` | `4.0` | `6.5` |
| 5 | `1.5` | `6.5` | **`8.0`** |

## Walk through the four building blocks

Every line above uses one of JavaScript's four core building blocks:

| Block | Syntax in this example | Rule of thumb |
| :--- | :--- | :--- |
| **Variables** | `const dailyHours = ...` / `let total = 0` | Use `const` (cannot be reassigned) by default; use `let` only when the value changes. Skip `var`. |
| **Loops** | `for (const hours of dailyHours)` | Repeats once per item in an **array** (an ordered list of values). |
| **Conditions** | `if (total >= target)` | Use strict equality `===` / `!==` instead of `==` so types are never silently coerced. |
| **Functions** | `function evaluateWeek(...)` | Wrap one clear calculation and `return` the answer so you can reuse and test it. |

> **Standalone track:** You can finish this handbook and build web projects using JavaScript without learning Python first. Prefer general scripting or data work? Take [2A. Programming Basics (Python)](/start-here/programming-basics-python).

## Turn the script into a reusable function

Update `studyHours.js` to check whether the running total meets a target, then run `node studyHours.js`:

```javascript
function evaluateWeek(hoursPerDay, target) {
  let total = 0;

  for (const hours of hoursPerDay) {
    total += hours;
  }

  if (total >= target) {
    return `Goal reached! You studied ${total.toFixed(1)} hours (target: ${target.toFixed(1)}).`;
  }

  const remaining = target - total;
  return `Keep going: ${total.toFixed(1)} hours logged, ${remaining.toFixed(1)} hours left.`;
}

const dailyLog = [1.5, 2.0, 0.5, 2.5, 1.5];
console.log(evaluateWeek(dailyLog, 7));
```

**Expected output:** `Goal reached! You studied 8.0 hours (target: 7.0).`

## Common mistakes in JavaScript (and what they look like)

| Mistake | What Node / Browser prints | Quick fix |
| :--- | :--- | :--- |
| Reassigning a `const` loop total (`const total = 0; total += hours;`) | `TypeError: Assignment to constant variable.` | Use `let total = 0;` for variables that change; keep `const` for values that never change. |
| Forgetting `return` inside a function | `undefined` when calling `console.log(evaluateWeek(...))` | Return the computed value explicitly (`return ...`). |
| Using `==` instead of `===` (`"5" == 5` is `true`) | Subtle logic bugs when comparing form input strings to numbers | Always use strict equality `===` / `!==` and convert strings with `Number(value)`. |

## Try a small variation

Create `grades.js` with a function `countPassing(scores, passingMark = 60)`:

1. Loop through `[45, 72, 88, 59, 60, 91]`.
2. Count every score that is `>= passingMark`.
3. Return `"4 of 6 scores passed."` and print it with `console.log(...)`.
4. Call `countPassing(sampleScores, 75)` and verify it prints `"2 of 6 scores passed."`

<details>
<summary>Hint (try before peeking at the solution)</summary>

Start `let passed = 0;` before the loop. Use `for (const score of scores)` and check `if (score >= passingMark) { passed += 1; }`. Use `scores.length` for the total count.

</details>

<details>
<summary>Solution</summary>

```javascript
function countPassing(scores, passingMark = 60) {
  let passed = 0;

  for (const score of scores) {
    if (score >= passingMark) {
      passed += 1;
    }
  }

  return `${passed} of ${scores.length} scores passed.`;
}

const sampleScores = [45, 72, 88, 59, 60, 91];
console.log(countPassing(sampleScores));
console.log(countPassing(sampleScores, 75));
```

**Expected output:**

```text
4 of 6 scores passed.
2 of 6 scores passed.
```

</details>

## Where to go deeper

- [The Odin Project — Foundations: JavaScript Basics](https://www.theodinproject.com/paths/foundations/courses/foundations/) — Best project-driven practice for loops, arrays, and DOM events.
- [MDN Web Docs — JavaScript Guide](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Guide) — Best primary docs for array methods, scope, and operators.
