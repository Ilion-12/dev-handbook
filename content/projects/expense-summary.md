---
title: "Project 1: Python Expense-Summary Script"
description: "Build a command-line Python tool that reads a CSV of expenses, validates rows, totals spending by category, and outputs a clean report."
order: 1
stage: "Learn Now"
stack: "Python 3 (Standard Library)"
duration: "2–3 hours"
difficulty: "Beginner"
examplePath: "examples/expense-summary"
keywords:
  - python
  - project
  - csv
  - cli
  - expense
  - budget
  - unittest
  - portfolio
---

## Overview

Build a zero-dependency Python CLI tool that reads a CSV file of daily expenses, skips or flags malformed rows safely, groups totals by category, highlights the highest spending category, and prints a formatted summary table.

You only need Python 3's built-in modules (`csv`, `collections`, `decimal`, `pathlib`, `argparse`, `unittest`) — no packages or API keys required.

## Starter Instructions

1. Create a new folder `expense-summary` and initialize Git (`git init -b main`).
2. Create a sample `expenses.csv` file:

```csv
date,category,description,amount
2026-10-01,Food,Campus lunch,6.50
2026-10-02,Transit,Bus pass refill,15.00
2026-10-03,Food,Groceries,24.75
2026-10-04,Books,Algorithms textbook,32.00
2026-10-05,Food,Coffee and pastry,4.25
```

3. Create `expense_summary.py` and `test_expense_summary.py`.
4. Run your script from the terminal as you build each milestone:

```bash
python expense_summary.py expenses.csv
```

## Milestones

### Milestone 1 — Parse & Validate Rows
- Open the CSV using `csv.DictReader` inside a `with open(..., encoding="utf-8") as f:` block.
- Normalize category names (`.strip().title()`) so `"food"` and `"Food "` combine cleanly.
- Parse `amount` using `Decimal` instead of `float` to avoid binary rounding drift (like `$0.10 + $0.20 = $0.30000000000000004`).
- Collect malformed or negative rows into a `warnings` list instead of crashing silently.

### Milestone 2 — Aggregate & Format the Report
- Compute total spending, category subtotals, item counts, and percentage of total per category.
- Sort categories from highest spend to lowest spend.
- Print a clean, aligned plain-text table showing Grand Total, Top Category, and any skipped-row warnings.

### Milestone 3 — CLI Arguments & Automated Tests
- Accept the CSV file path as a positional CLI argument with `argparse` (plus an optional `--category` filter flag).
- Write at least 3 unit tests with `python -m unittest`:
  1. Valid CSV rows total accurately with `Decimal`.
  2. Mixed-case / whitespace category names normalize properly.
  3. Bad amount rows are skipped with a clear warning instead of crashing.

## Definition of Done

- [ ] `python expense_summary.py expenses.csv` runs cleanly and prints totals sorted highest-to-lowest.
- [ ] Passing a missing file prints a friendly error message and exits with non-zero status (`sys.exit(1)`).
- [ ] `python -m unittest -v` passes with zero failures.
- [ ] Code uses pure helper functions (`summarize_expenses(...)`) separate from CLI printing so logic stays testable.

## Independent Stretch Task

Add a `--monthly` flag that groups expenses by `YYYY-MM` (using the `date` column) **or** a `--export report.json` flag that writes the structured summary to a JSON file so another tool can chart it.

## README Checklist

- [ ] One-sentence description of what problem the script solves.
- [ ] Prerequisites (`Python 3.10+`, zero external dependencies).
- [ ] Exact sample command and copy-pasted terminal output.
- [ ] Expected CSV column format and how invalid rows are handled.
- [ ] Test command (`python -m unittest -v`).

## Showing Your Decisions in a Portfolio

Do not just link to a script — add a **"Design Decisions & Improvements"** section to your README:
- Explain **why** you used `Decimal` instead of `float` for currency.
- Document **one edge case** you thought of yourself (e.g., blank CSV, negative refund rows, or extra spaces in categories) and show the test that proves it works.
- Note what you added in your stretch task and why it would help a real student tracking a monthly budget.
