---
title: "2A. Programming Basics (Python Track)"
description: "Learn variables, conditions, loops, functions, and breaking a problem into small steps using Python 3."
order: 2
stage: "Learn Now"
track: "python"
duration: "35 min"
goal: "Write a standalone Python script that processes a list of numbers using variables, conditionals, loops, and a reusable function."
prerequisites:
  - "Completed Setup, Files, Terminal & Your First Program"
  - "Python 3 installed (python --version works)"
nextLesson:
  title: "3. Git & GitHub: Commits, Pulls & Pull Requests"
  href: "/start-here/git-and-github"
relatedRefs:
  - title: "Project 1: Python Expense-Summary Script"
    href: "/projects/expense-summary"
  - title: "I'm Stuck: module not found"
    href: "/stuck/module-not-found"
keywords:
  - python
  - variables
  - conditionals
  - loops
  - functions
  - problem solving
  - beginner
---

> **Standalone Track:** You can complete this lesson and the entire handbook using Python alone. If your goal is building websites first, you can switch to [2B. Programming Basics (JavaScript)](/start-here/programming-basics-javascript) instead.

## 1. Break a Problem Into Steps Before Typing Code

Good programmers do not memorize whole programs. They write plain-English steps first:

1. **Input:** What data starts the program?
2. **Transform:** What rules or calculations change that data?
3. **Output:** What should the user see or get back?

Every small program is built from four building blocks:
- **Variables** store values (`total = 0`, `budget = 500`).
- **Conditions** choose a path (`if`, `elif`, `else`).
- **Loops** repeat work over every item (`for item in items:`).
- **Functions** give a named, reusable home to one job (`def summarize(...):`).

## 2. One Small Example

Save this as `study_hours.py` and run `python study_hours.py`:

```python
def evaluate_week(hours_per_day: list[float], target: float) -> str:
    total = 0.0
    for hours in hours_per_day:
        total += hours

    if total >= target:
        return f"Goal reached! You studied {total:.1f} hours (target: {target:.1f})."
    remaining = target - total
    return f"Keep going: {total:.1f} hours logged, {remaining:.1f} hours left."


daily_log = [1.5, 2.0, 0.5, 2.5, 1.5]
message = evaluate_week(daily_log, target=7.0)
print(message)
```

Notice how each line has one job: `evaluate_week` accepts inputs and **returns** a string instead of printing inside the calculation. Returning values makes your code dramatically easier to test later.

## 3. Your Turn: Try This Task

Write a function `count_passing(scores, passing_mark=60)` in a file called `grades.py`:

1. Loop through a list of numeric scores, such as `[45, 72, 88, 59, 60, 91]`.
2. Count how many scores are **greater than or equal to** `passing_mark`.
3. Return a summary string like: `"4 of 6 scores passed."`
4. Call the function and print its return value.

<details>
<summary>Hint (try before peeking at the solution)</summary>

Start a counter variable at `passed = 0` before your `for score in scores:` loop. Inside the loop, check `if score >= passing_mark:` and add `1` to `passed`. Use `len(scores)` to get the total number of scores.

</details>

<details>
<summary>Solution</summary>

```python
def count_passing(scores: list[int], passing_mark: int = 60) -> str:
    passed = 0
    for score in scores:
        if score >= passing_mark:
            passed += 1
    return f"{passed} of {len(scores)} scores passed."


sample_scores = [45, 72, 88, 59, 60, 91]
print(count_passing(sample_scores))
```

</details>

## Expected Result

Running `python grades.py` prints:

```text
4 of 6 scores passed.
```

Change `passing_mark=75` in your function call and verify it prints `2 of 6 scores passed.`

## Where to Go Deeper (Primary Sources)

- [Harvard CS50P — Weeks 0–2 (Functions, Conditionals, Loops)](https://cs50.harvard.edu/python/) — Best structured lecture + problem-set practice for mastering Python fundamentals and edge cases.
- [Official Python Tutorial — Control Flow](https://docs.python.org/3/tutorial/controlflow.html) — Best primary documentation when you want to verify exact syntax for `for`, `match`, or default arguments.

## Next Step

Ready to save your work safely and share code cleanly? Continue to [3. Git & GitHub: Commits, Pulls & Pull Requests](/start-here/git-and-github), or practice right away with [Project 1: Python Expense-Summary Script](/projects/expense-summary).
