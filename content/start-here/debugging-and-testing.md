---
title: "4. Reading Errors, Debugging & Your First Test"
description: "Read a traceback or browser error line by line, reproduce a bug, isolate its cause, and lock the fix in place with a small test."
order: 5
stage: "Learn Now"
track: "core"
duration: "30 min"
goal: "You will read an error traceback, reproduce a hidden bug, fix it, and lock the fix in place with one passing automated test."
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

## Reproduce a bug and catch it with a test

Look at this discount function — `apply_discount(100, 20)` returns `80.0` by coincidence, hiding a bug when the price is `50`:

```python
# pricing.py (bug: subtracts 20 instead of 20% of price!)
def apply_discount(price: float, percent: float) -> float:
    return price - percent
```

Write a **unit test** (a small script that checks one function automatically) *before* editing the formula:

```python
# test_pricing.py — run with: python -m unittest -v
import unittest
from pricing import apply_discount

class TestPricing(unittest.TestCase):
    def test_twenty_percent_off_fifty(self):
        self.assertAlmostEqual(apply_discount(50, 20), 40.0)

if __name__ == "__main__":
    unittest.main()
```

**Expected output before the fix:** `AssertionError: 30 != 40.0`. Change line 3 to `return price * (1 - percent / 100)` and re-run `python -m unittest -v` → **`Ran 1 test ... OK`**.

<details>
<summary>Using JavaScript? Run the exact same test with <code>node --test</code></summary>

```javascript
// pricing.test.mjs — run with: node --test pricing.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';

function applyDiscount(price, percent) {
  return price * (1 - percent / 100);
}

test('20% off 50 returns 40', () => {
  assert.equal(applyDiscount(50, 20), 40);
});
```

</details>

## Read any traceback in three seconds

A **traceback** (Python) or **stack trace** (JavaScript) is the call history printed when code crashes. Pull out three facts in order:

| Fact to read | Example | Where to look |
| :--- | :--- | :--- |
| **1. Error type** | `KeyError`, `TypeError`, `ZeroDivisionError` | Last line in Python; first line in JavaScript. |
| **2. Exact message** | `division by zero` or `Cannot read properties of undefined` | Right after the error type. |
| **3. Your file & line** | `stats.py, line 2` or `app.js:18` | Read bottom-up in Python; top-down in JavaScript until you see *your* filename. |

## Try a small variation

This function crashes when given an empty list:

```python
def average(numbers: list[float]) -> float:
    return sum(numbers) / len(numbers)
```

1. Call `average([])` and read the exact error type and line number Python prints.
2. Update `average` so an empty list returns `0.0` safely.
3. Write a test (`python -m unittest` or `node --test`) checking both `average([10, 20, 30]) == 20.0` and `average([]) == 0.0`.

<details>
<summary>Hint (try before peeking at the solution)</summary>

When `numbers` is empty, `len(numbers)` is `0`, raising `ZeroDivisionError`. Add an early guard at the top: `if not numbers: return 0.0` (or `if (numbers.length === 0) return 0;` in JavaScript).

</details>

<details>
<summary>Solution</summary>

```python
# stats.py
def average(numbers: list[float]) -> float:
    if not numbers:
        return 0.0
    return sum(numbers) / len(numbers)
```

```python
# test_stats.py — run with: python -m unittest -v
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

**Expected output:** `Ran 2 tests ... OK`.

</details>

> Want hands-on practice reading a browser Console stack trace and Network JSON payload? Try the [10-minute Interactive Debugging Lab](/stuck/debugging-lab).

## Where to go deeper

- [Harvard CS50P — Week 3 (Exceptions) & Week 5 (Unit Tests)](https://cs50.harvard.edu/python/) — Best guided practice on exceptions and unit tests.
- [MIT Missing Semester (2026) — Debugging and Profiling](https://missing.csail.mit.edu/2026/debugging-profiling/) — Best deep dive into interactive debuggers and systematic isolation.
- [The Odin Project — Foundations: Understanding Errors](https://www.theodinproject.com/paths/foundations/courses/foundations/) — Focused guide on reading JavaScript error types.
