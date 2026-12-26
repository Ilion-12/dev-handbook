---
title: "4. Reading Errors, Debugging & Your First Test"
description: "Read a traceback or browser error line by line, reproduce a bug, isolate its cause, and lock the fix in place with a small test."
order: 5
stage: "Learn Now"
track: "core"
duration: "30 min"
goal: "Read a real traceback, isolate the faulty assumption, fix the bug, and write one passing automated test."
prerequisites:
  - "Completed either the Python or JavaScript basics lesson"
nextLesson:
  title: "5. Web Fundamentals: HTML, CSS, DevTools & Fetch"
  href: "/start-here/web-fundamentals"
relatedRefs:
  - title: "Interactive Debugging Exercise (Console + Network)"
    href: "/stuck/debugging-lab"
  - title: "Automated Testing Strategy"
    href: "/reference/testing-strategy"
  - title: "I'm Stuck: Asking for Help Effectively"
    href: "/stuck/asking-for-help"
keywords:
  - traceback
  - error
  - debugging
  - bug
  - isolate
  - reproduce
  - unit test
  - unittest
  - node test
---

## 1. How to Read an Error Message Without Panicking

Every traceback or JavaScript console error gives you **three critical facts**:

1. **Error type** — what category failed (`KeyError`, `TypeError`, `SyntaxError`, `ModuleNotFoundError`).
2. **Error message** — the exact detail (`'price'`, `Cannot read properties of undefined`).
3. **Location** — the exact file name and line number in *your* code (in Python read from the **bottom** up; in JavaScript read from the **top** down until you see your own filename).

## 2. One Small Example (Bug → Isolation → Test)

Suppose a function is supposed to apply a percentage discount, so `apply_discount(100, 20)` returns `80.0`:

```python
# pricing.py (contains a subtle bug!)
def apply_discount(price: float, percent: float) -> float:
    return price - percent  # Bug: subtracts 20 instead of 20% of price!
```

When `price` is `100`, `100 - 20` happens to be `80`, hiding the bug! When `price` is `50`, `apply_discount(50, 20)` returns `30` instead of `40`.

Write a tiny automated test **before** changing the formula so you prove the bug exists and confirm the fix:

```python
# test_pricing.py (run with: python -m unittest)
import unittest
from pricing import apply_discount

class TestPricing(unittest.TestCase):
    def test_twenty_percent_off_fifty(self):
        self.assertAlmostEqual(apply_discount(50, 20), 40.0)

if __name__ == "__main__":
    unittest.main()
```

Or the same test using Node.js's built-in test runner (`node --test`):

```javascript
// pricing.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';

function applyDiscount(price, percent) {
  return price * (1 - percent / 100);
}

test('20% off 50 returns 40', () => {
  assert.equal(applyDiscount(50, 20), 40);
});
```

## 3. Your Turn: Try This Task

Look at this buggy function that calculates the average of a list of numbers:

```python
def average(numbers: list[float]) -> float:
    return sum(numbers) / len(numbers)
```

1. Call `average([])` (an empty list) and read the exact traceback Python prints.
2. Update `average` so an empty list returns `0.0` instead of crashing.
3. Write a small test (using `python -m unittest` or `node --test` if you are on the JavaScript track) that checks **both** `average([10, 20, 30]) == 20.0` and `average([]) == 0.0`.

<details>
<summary>Hint (try before peeking at the solution)</summary>

When `numbers` is empty, `len(numbers)` is `0`, which raises `ZeroDivisionError: division by zero`. Add an early guard at the top of the function: `if not numbers: return 0.0` (or `if (numbers.length === 0) return 0;` in JavaScript).

</details>

<details>
<summary>Solution</summary>

Python (`stats.py` + `test_stats.py`):

```python
# stats.py
def average(numbers: list[float]) -> float:
    if not numbers:
        return 0.0
    return sum(numbers) / len(numbers)
```

```python
# test_stats.py
import unittest
from stats import average

class TestAverage(unittest.TestCase):
    def test_normal_list(self):
        self.assertAlmostEqual(average([10, 20, 30]), 20.0)

    def test_empty_list(self):
        self.assertEqual(average([]), 0.0)

if __name__ == "__main__":
    unittest.main()
```

Run with `python -m unittest -v`.

</details>

## Expected Result

Your test runner reports **2 tests passed** (`OK`), and calling `average([])` no longer throws `ZeroDivisionError`.

> Want hands-on practice inspecting a browser stack trace and JSON response right now? Try the [Interactive Debugging Exercise](/stuck/debugging-lab).

## Where to Go Deeper (Primary Sources)

- [Harvard CS50P — Week 3 (Exceptions) & Week 5 (Unit Tests)](https://cs50.harvard.edu/python/) — Best guided lessons on handling runtime errors cleanly and writing unit tests.
- [MIT Missing Semester (2026) — Debugging and Profiling](https://missing.csail.mit.edu/2026/debugging-profiling/) — Best deep dive into interactive debuggers, print debugging limits, and systematic bug isolation.
- [The Odin Project — Foundations: Understanding Errors](https://www.theodinproject.com/paths/foundations/courses/foundations/) — Best beginner guide specifically focused on reading JavaScript error types.

## Next Step

- Building for the web? Continue to [5. Web Fundamentals: HTML, CSS, DevTools & Fetch](/start-here/web-fundamentals).
- Staying on Python CLI projects? Jump straight to [Project 1: Python Expense-Summary Script](/projects/expense-summary) or [6. Ship a Project](/start-here/ship-a-project).
