---
title: "Algorithms & Problem-Solving Patterns"
description: "Break unfamiliar coding problems into clean steps, choose the right data structure (list vs hash map/set), and reason about Big-O time complexity."
track: "Foundations"
level: "Intermediate"
stage: "Learn Next"
order: 1
duration: "35 min"
prerequisites:
  - "Completed either Python Basics or JavaScript Basics"
  - "Comfortable writing loops and functions"
diagramIds: []
nextLesson:
  title: "Programming Languages Decision Guide"
  href: "/learn/programming-languages-guide"
relatedRefs:
  - title: "2A. Python Basics"
    href: "/start-here/programming-basics-python"
  - title: "2B. JavaScript Basics"
    href: "/start-here/programming-basics-javascript"
  - title: "4. Debugging & Testing"
    href: "/start-here/debugging-and-testing"
keywords:
  - algorithms
  - big-o
  - hash map
  - dictionary
  - two pointers
  - problem solving
  - data structures
---

## What you will learn

- Turn a plain-English problem into a step-by-step plan before writing code.
- Recognize when a **hash map / dictionary** turns a slow nested loop (`O(n^2)`) into a single fast pass (`O(n)`).
- Test edge cases (empty list, duplicate values, single item) systematically.

## Why this matters

Real software slows down when a feature checks every item against every other item (`10,000 × 10,000 = 100,000,000` checks). Choosing the right data structure makes features instant and keeps code simpler to read.

## Concept in simple language

An **algorithm** is just a repeatable recipe. Before coding, always ask:

1. **What are the inputs and expected output?** (Write 2 normal examples + 1 empty/edge example.)
2. **What is the brute-force approach?** (Usually a simple loop or nested loop.)
3. **What work am I repeating unnecessarily?** (Lookups inside a loop are the #1 place a `set` or `dict`/`Map` gives an instant speedup.)

| Pattern | When to reach for it | Typical Complexity |
| :--- | :--- | :--- |
| **Hash Map (`dict` / `Map`)** | Counting frequencies, deduplicating, finding pairs that sum to a target. | `O(n)` time, `O(n)` space |
| **Two Pointers** | Checking palindromes, merging sorted lists, finding pairs in sorted arrays. | `O(n)` time, `O(1)` space |
| **Sliding Window** | Finding the best subarray/substring of length `k` or matching a condition. | `O(n)` time, `O(1)` space |

## Practical code example: Find two numbers that add up to a target

Save as `two_sum.py` and run `python two_sum.py` (PowerShell or Bash):

```python
def find_pair(nums: list[int], target: int) -> tuple[int, int] | None:
    seen: dict[int, int] = {}
    for index, value in enumerate(nums):
        needed = target - value
        if needed in seen:
            return (seen[needed], index)
        seen[value] = index
    return None


print(find_pair([4, 7, 11, 2], target=9))
print(find_pair([1, 2, 3], target=99))
```

**Expected output:**

```text
(1, 3)
None
```

## Step-by-step instructions

1. **Create a folder and file** in your terminal:
   - **Windows PowerShell:** `mkdir algo-lab; cd algo-lab; New-Item two_sum.py -ItemType File`
   - **macOS / Linux Bash:** `mkdir -p algo-lab && cd algo-lab && touch two_sum.py`
2. Paste `two_sum.py` above and run `python two_sum.py`.
3. Trace `seen` by hand on `[4, 7, 11, 2]` (`target = 9`):
   - `index=0, value=4` → needs `5` (not in `seen`) → `seen = {4: 0}`
   - `index=1, value=7` → needs `2` (not in `seen`) → `seen = {4: 0, 7: 1}`
   - `index=2, value=11` → needs `-2` (not in `seen`) → `seen = {4: 0, 7: 1, 11: 2}`
   - `index=3, value=2` → needs `7` (**found at index 1!**) → returns `(1, 3)`.

## Common mistakes

- **Putting the current item into `seen` before checking `needed`:** If `target = 8` and `value = 4`, inserting `4` first makes the code falsely pair index `i` with itself!
- **Forgetting edge cases:** Always test empty input (`[]`) and no-match input.

## Hands-on exercise

Write `first_unique_char(text: str) -> str | None` that returns the **first character that appears exactly once** in `text` (or `None` if every character repeats). Example: `first_unique_char("swiss")` → `"w"`.

<details>
<summary>Hint</summary>

Do two fast `O(n)` passes: Pass 1 counts every character in a dictionary (`counts[ch] = counts.get(ch, 0) + 1`). Pass 2 loops through `text` in order and returns the first `ch` where `counts[ch] == 1`.

</details>

<details>
<summary>Solution</summary>

```python
def first_unique_char(text: str) -> str | None:
    counts: dict[str, int] = {}
    for ch in text:
        counts[ch] = counts.get(ch, 0) + 1
    for ch in text:
        if counts[ch] == 1:
            return ch
    return None

print(first_unique_char("swiss"))   # w
print(first_unique_char("aabb"))    # None
```

</details>

## Knowledge check

1. Why is `needed in seen` on a Python `dict` faster than `needed in nums` on a `list`? *(Answer: dictionary lookup averages `O(1)` hash lookup, whereas scanning a list checks items one by one in `O(n)`.)*
2. What happens in `find_pair([], 10)`? *(Answer: the loop runs 0 times and cleanly returns `None`.)*
