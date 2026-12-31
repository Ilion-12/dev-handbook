---
title: "2A. Programming Basics (Python Track)"
description: "Learn variables, conditions, loops, functions, and breaking a problem into small steps using Python 3."
order: 2
stage: "Learn Now"
track: "python"
duration: "35 min"
goal: "You will write a Python script that totals daily study hours with a loop, checks a weekly goal, and wraps the logic in a reusable function."
prerequisites:
  - "Completed Setup, Files, Terminal & Your First Program"
  - "Python 3 installed (python --version prints Python 3.x)"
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
  - trace table
  - beginner
---

## Walk through the starter script

In the 5-line script above, every line uses one core building block:

1. **`daily_hours = [1.5, 2.0, 0.5, 2.5, 1.5]`** — creates a **variable** (a named box for a value) holding a **list** of five numbers.
2. **`total = 0.0`** — starts a running-total variable at zero before the loop begins.
3. **`for hours in daily_hours:`** — starts a **loop** (code that repeats once for each item in a list). On each pass, `hours` holds the next number.
4. **`total += hours`** — adds the current `hours` value into `total` (short for `total = total + hours`).
5. **`print(f"Total study hours: {total:.1f}")`** — prints the result using an **f-string** (a string that inserts `{total}` formatted to 1 decimal place).

> **Standalone track:** You can finish the entire handbook using Python alone. Prefer building websites first? Switch to [2B. Programming Basics (JavaScript)](/start-here/programming-basics-javascript).

## Plan a problem in three steps

Before adding more logic, outline **Input → Transform → Output** in plain English:

| Step | Question to answer | In our study tracker |
| :--- | :--- | :--- |
| **Input** | What data starts the program? | A list of daily hours + a weekly `target` (`7.0`). |
| **Transform** | What calculation or decision runs? | Sum the hours in a loop, then check `if total >= target`. |
| **Output** | What should the program return? | A clear message saying whether the goal was met. |

## Turn the script into a reusable function

A **function** (`def ...:`) gives a reusable name to one job, and a **condition** (`if` / `else`) chooses between two paths. Update `study_hours.py` and run `python study_hours.py`:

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

**Expected output:** `Goal reached! You studied 8.0 hours (target: 7.0).`

Notice that `evaluate_week` **returns** a string instead of calling `print()` inside the calculation. Returning values makes functions easy to test automatically later.

## Common mistakes in Python (and what they look like)

| Mistake | What Python prints | Quick fix |
| :--- | :--- | :--- |
| Calling `print(...)` inside a function instead of `return` | `None` when you print the returned value | Use `return result` inside the function and `print(my_fn())` outside. |
| Mixing numbers and text with `+` (`"Total: " + 8`) | `TypeError: can only concatenate str (not "int") to str` | Use an f-string: `f"Total: {total}"`. |
| Inconsistent spaces inside `for` or `if` | `IndentationError: unexpected indent` | Indent every block with 4 spaces consistently (VS Code does this automatically). |

## Try a small variation

Write a function `count_passing(scores, passing_mark=60)` in a new file `grades.py`:

1. Loop through `[45, 72, 88, 59, 60, 91]`.
2. Count how many scores are greater than or equal to (`>=`) `passing_mark`.
3. Return a string like `"4 of 6 scores passed."` and print it.
4. Change `passing_mark=75` and verify it prints `"2 of 6 scores passed."`

<details>
<summary>Hint (try before peeking at the solution)</summary>

Start a counter at `passed = 0` before `for score in scores:`. Inside the loop, write `if score >= passing_mark:` and increment `passed += 1`. Use `len(scores)` for the total count.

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
print(count_passing(sample_scores, passing_mark=75))
```

**Expected output:**

```text
4 of 6 scores passed.
2 of 6 scores passed.
```

</details>

## Where to go deeper

- [Harvard CS50P — Weeks 0–2 (Functions, Conditionals, Loops)](https://cs50.harvard.edu/python/) — Best structured lecture and problem-set practice for Python fundamentals.
- [Official Python Tutorial — Control Flow](https://docs.python.org/3/tutorial/controlflow.html) — Best primary docs for checking exact syntax.
- Want to apply this right away? Try [Project 1: Python Expense-Summary Script](/projects/expense-summary).
