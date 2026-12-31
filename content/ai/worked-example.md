---
title: "Worked Example: Vague Request → Useful Answer → Verification"
description: "See a real debugging conversation transformed from 'fix my code' into a targeted hint, a clean fix, and an automated test."
order: 7
stage: "Learn Now"
track: "Guides"
keywords:
  - worked example
  - prompt
  - hint
  - debugging
  - verification
  - git diff
  - ai
---

## The Scenario

You are building the **Python Expense-Summary Script**. When you run `python expense_summary.py expenses.csv`, the total prints `0.00` even though `expenses.csv` has 6 rows with prices.

---

## Step 1: The Vague Request (What Doesn't Help You Learn)

> **Weak prompt:** *"My Python expense script prints 0.00. Fix it for me."*

Why this fails:
- The AI has to guess what your CSV headers and code look like.
- Even if it rewrites the whole file, you will not know *why* it broke or how to catch the bug next time.

---

## Step 2: The Better Request (Using the One-Hint Pattern)

First, remove any private file paths or personal financial entries and replace them with 2 sample rows. Then send:

```text
Give me one hint. Tell me what file or line to inspect and what I should observe. Wait for my attempt before showing a fix.

Context:
- Goal: Sum the "amount" column from expenses.csv.
- Actual result: Grand total prints 0.00 with no error.
- Sample CSV header: date,category,description, amount
- Relevant code (expense_summary.py lines 18-24):
  for row in reader:
      raw_amount = row.get("amount", "")
      if not raw_amount:
          continue
      total += Decimal(raw_amount)
```

---

## Step 3: A Useful Answer (One Hint, Not a Rewrite)

> **AI response:**
> Inspect the keys inside `row` on line 19 by printing `list(row.keys())` on the first iteration. Pay close attention to leading spaces around `"amount"` in your CSV header.

You add a temporary `print(list(row.keys()))` and run the script. Your terminal prints:

```text
['date', 'category', 'description', ' amount']
```

Aha! There is a leading space before `amount` (`' amount'`), so `row.get("amount", "")` always returned `""` and skipped every row!

---

## Step 4: Fix, Review Diff, Test, and Explain

1. **Fix both the data and the defensive parsing:** Trim header whitespace (or clean `expenses.csv`) and add a warning when a row has no `"amount"` key.
2. **Review your diff:** Run `git diff` to verify only the intended lines changed and your temporary `print(...)` is removed.
3. **Run tests:** Add a unit test with a messy row/header and run `python -m unittest -v`.
4. **Explain the fix in your own words:**
   > *"Because `csv.DictReader` keeps spaces in header names, `' amount'` did not match `row.get('amount')`, so every row was skipped silently. Stripping whitespace from field names and warning on missing columns fixed the bug and prevents silent `0.00` totals."*

If you can write that two-sentence explanation without reading the chat history, you truly own the fix.
