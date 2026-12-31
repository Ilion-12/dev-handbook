---
title: "1. Write a Clear Prompt (Goal, Context, Constraints & Success Check)"
description: "Turn vague requests like 'fix my login' or 'add checkout' into clear, verifiable prompts using four simple parts."
order: 1
stage: "Learn Now"
track: "Prompting"
duration: "10 min"
outcome: "You will rewrite a vague request using Goal, Context, Constraints, and a Success Check so an AI assistant gives accurate, focused help on the first reply."
nextLesson:
  title: "2. Use AI to Learn, Debug, and Review Code"
  href: "/ai/learn-debug-and-review-with-ai"
keywords:
  - prompting
  - clear prompt
  - goal
  - context
  - constraints
  - success check
  - prompt coach
---

## Prompting vs. AI Engineering

- **Prompting** (Lessons 1–2) teaches you how to ask an AI assistant clearly, stay in control of your code, and verify every answer yourself.
- **AI Engineering** (Lessons 3–6) teaches you how to build, validate, and test a software feature in your own app that calls a model.

Start with clear prompting — it is the fastest skill to apply on day one.

## The 4-part prompt structure

| Part | Question it answers | Example |
| :--- | :--- | :--- |
| **1. Goal** | What exact outcome do you want? | "Add a category filter dropdown above the task list." |
| **2. Context** | What stack, files, or data already exist? | "Vanilla JS (`index.html` and `app.js`), tasks stored in `localStorage`." |
| **3. Constraints** | What must stay untouched or avoided? | "No external libraries; must fit 390px mobile screens." |
| **4. Success check** | How will you verify the result works? | "Selecting `Math` shows only Math tasks; selecting `All` restores all tasks." |

> **Before pasting anything:** Always remove passwords, API keys, `.env` values, and personal user data.

## Worked example: from vague to clear

**Vague prompt (forces the AI to guess):**

```text
add checkout
```

**Clear 4-part prompt (zero guesswork):**

```text
Goal: Add a simple order-summary checkout preview modal to my fictional BookShelf app.
Context: Plain HTML, CSS, and JavaScript (cart.js holds an array of { title, priceCents } items).
Constraints: Mock-only (no real payment gateway or backend yet). Keep existing cart.js functions unchanged.
Success check: Clicking "Preview Checkout" shows each item, formats the total in dollars, and disables the confirm button when the cart is empty.
```

**Why this works:** Instead of inventing Stripe webhooks or a React rewrite, the assistant gives you a tiny, testable change that matches your real files.

## Practice task (5 minutes)

Take this vague prompt and rewrite it using all four parts, then test both versions in the [Prompt Coach](/ai/prompt-coach):

```text
fix my login
```

<details>
<summary>Hint (try before peeking)</summary>

Pick the **Debug an issue** goal in [Prompt Coach](/ai/prompt-coach) and fill in: what should happen when login works, the exact error/status code you see, the 10–25 sanitized lines in your auth file, and one constraint (such as "give me one hint first").

</details>

<details>
<summary>Expected result (example improved prompt)</summary>

```text
Goal: Help me find why login fails in my Express demo app without rewriting the whole route.
Context: Node.js + Express (src/routes/login.js, lines 12-30).
Expected: Valid email/password returns HTTP 200 with a session cookie.
Observed: Returns HTTP 500 with TypeError: Cannot read properties of undefined (reading 'email').
Constraints: Give me one hint on what line to inspect first and wait for my attempt.
Success check: POST /api/login returns HTTP 200 for the sample test user and HTTP 401 for a wrong password.
```

When you paste that into [Prompt Coach](/ai/prompt-coach), it reports **"Already clear"** with zero missing debug gaps.

</details>
