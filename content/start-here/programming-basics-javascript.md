---
title: "2B. Programming Basics (JavaScript Track)"
description: "Learn variables, conditions, loops, functions, and problem decomposition in modern JavaScript (Node.js or browser)."
order: 3
stage: "Learn Now"
track: "javascript"
duration: "35 min"
goal: "Write a standalone JavaScript file that transforms an array of values using const/let, conditionals, loops, and functions."
prerequisites:
  - "Completed Setup, Files, Terminal & Your First Program"
  - "Node.js installed (node --version works)"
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

> **Standalone Track:** You can complete this lesson and build websites without learning Python first. Prefer general scripting or data work? Take [2A. Programming Basics (Python)](/start-here/programming-basics-python).

## 1. The Four Building Blocks in JavaScript

Before writing code, write out **Input → Steps → Output** in plain sentences. Then translate each step using:

- **Variables:** Prefer `const` by default; use `let` only when the value must be reassigned. Avoid `var` in modern JavaScript.
- **Conditions:** Use strict equality `===` and `!==` (never `==`, which silently converts types).
- **Loops:** Use `for (const item of items)` when stepping through an array.
- **Functions:** Keep each function focused on one clear calculation and `return` the result.

## 2. One Small Example

Save this as `studyHours.js` and run `node studyHours.js`:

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

## 3. Your Turn: Try This Task

Create a file named `grades.js` with a function `countPassing(scores, passingMark = 60)`:

1. Loop through an array of scores such as `[45, 72, 88, 59, 60, 91]`.
2. Count every score that is `>= passingMark`.
3. Return the string `"4 of 6 scores passed."`
4. Print the result with `console.log(...)`.

<details>
<summary>Hint (try before peeking at the solution)</summary>

Declare `let passed = 0;` before the loop. Use `for (const score of scores)` and check `if (score >= passingMark) { passed += 1; }`. Use `scores.length` for the total count.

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
```

</details>

## Expected Result

Running `node grades.js` prints:

```text
4 of 6 scores passed.
```

Change the second argument to `75` (`countPassing(sampleScores, 75)`) and verify it prints `2 of 6 scores passed.`

## Where to Go Deeper (Primary Sources)

- [The Odin Project — Foundations: JavaScript Basics](https://www.theodinproject.com/paths/foundations/courses/foundations/) — Best project-driven practice for Problem Solving, Loops, Arrays, and DOM events.
- [MDN Web Docs — JavaScript Guide](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Guide) — Best primary reference when checking exact array methods, scoping rules, or operator behavior.

## Next Step

Learn how to save checkpoints of your code and collaborate safely in [3. Git & GitHub: Commits, Pulls & Pull Requests](/start-here/git-and-github).
