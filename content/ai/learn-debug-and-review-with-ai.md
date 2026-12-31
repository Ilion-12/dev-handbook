---
title: "2. Use AI to Learn, Debug, and Review Code"
description: "Practice asking for one hint at a time, reviewing a real git diff, and verifying every AI claim against tests and official documentation."
order: 2
stage: "Learn Now"
track: "Prompting"
duration: "15 min"
outcome: "You will use AI as a debugging coach and code reviewer while verifying every change with tests, git diff, and official docs."
nextLesson:
  title: "3. Understand What an AI Feature Needs"
  href: "/ai/anatomy-of-an-ai-feature"
keywords:
  - one hint
  - debugging with ai
  - code review
  - git diff
  - verification
  - prompt coach
---

## Three habits that keep you learning

1. **Ask for one hint first:** When you let an AI immediately rewrite your file, you skip the debugging muscle that makes you independent.
2. **Review your own `git diff` with AI:** Feed a small, sanitized diff and ask for *Must Fix* bugs vs *Optional* polish.
3. **Verify against code and official docs:** Run your unit tests and check primary docs (MDN, Python docs, Postgres docs) — AI models sometimes invent outdated flags or API names.

## Worked example: reviewing a tiny diff before committing

Suppose you wrote a fictional discount helper and run `git diff`:

```diff
+export function applyDiscount(priceCents, percentOff) {
+  const discount = priceCents * (percentOff / 100);
+  return priceCents - discount;
+}
```

**Prompt sent (Review code goal):**

```text
Review this sanitized git diff for bugs, edge cases, and rounding issues.
Group feedback into "Must Fix" vs "Optional" and suggest one unit test I should run.
Do not rewrite unrelated code.
```

**Useful review findings you verify yourself:**
- **Must Fix — Input bounds:** `percentOff` could be negative or `> 100`, creating a higher or negative price.
- **Must Fix — Floating-point cents:** `1999 * (15 / 100)` yields `299.85`, so `priceCents - discount` returns `1699.15` instead of an integer cent value (`Math.round`).

Run Node locally to verify the bug yourself (zero API key needed):

```bash
node -e "console.log(1999 - 1999 * (15 / 100))"
```

**Expected output:** `1699.15` — proving the rounding bug is real before you change a single line!

## Practice task (5 minutes)

1. Open [Prompt Coach](/ai/prompt-coach) and select the **Review code** goal.
2. Paste `review my code` and inspect the three gaps Prompt Coach highlights.
3. Update the suggested draft for a real or sample function, copy it, and list **two concrete tests** (one normal case, one boundary case like `percentOff = 150`) you would run to verify the review.

<details>
<summary>Expected result</summary>

- Prompt Coach identifies three missing pieces: the sanitized diff/snippet, a specific review focus (bugs/security/readability), and grouping into *Must Fix* vs *Optional*.
- Your verification check catches both `applyDiscount(1999, 15) === 1699` (rounded integer) and rejecting `percentOff < 0 || percentOff > 100`.

</details>

Want to see a full end-to-end debugging walkthrough? Read the [Full Worked Example](/ai/worked-example) next, or move into **AI Engineering** in Lesson 3.
