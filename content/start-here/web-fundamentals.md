---
title: "5. Web Fundamentals: HTML, CSS, DevTools & Fetch"
description: "Build accessible HTML, responsive CSS layouts, inspect pages in DevTools, and fetch JSON over HTTP before touching frameworks."
order: 6
stage: "Learn Next"
track: "web"
duration: "45 min"
goal: "You will fetch JSON over HTTP into an accessible HTML page, build a responsive CSS Grid layout, and inspect requests in Browser DevTools."
prerequisites:
  - "Completed Programming Basics (JavaScript Track)"
  - "Completed Reading Errors, Debugging & Your First Test"
nextLesson:
  title: "6. Ship a Project: README, Previews & Launch Checks"
  href: "/start-here/ship-a-project"
relatedRefs:
  - title: "Free Tools: No-Key Public APIs"
    href: "/free-tools?noApiKey=1&category=Public+APIs+%26+Datasets"
  - title: "Project 2: Responsive Student Portfolio Page"
    href: "/projects/student-portfolio"
  - title: "Project 3: Browser-Based Study Planner"
    href: "/projects/study-planner"
  - title: "REST API Design Guide"
    href: "/reference/rest-api-design"
keywords:
  - html
  - accessibility
  - css
  - responsive
  - flexbox
  - grid
  - devtools
  - http
  - json
  - fetch
---

## Fetch JSON safely with `fetch()`

When a browser requests data, it sends an **HTTP request** (`GET`, `POST`, etc.) and receives an **HTTP status code** (such as `200 OK` or `404 Not Found`) plus a response body — usually **JSON** (JavaScript Object Notation, a plain-text format for structured data).

Save this sample data as `quotes.json` (the exact same file shown in the diagram above):

```json
{
  "quotes": [
    { "text": "Make it work, then make it clear." }
  ]
}
```

Then fetch and display it in JavaScript:

```javascript
async function loadQuote() {
  const statusEl = document.getElementById('status');
  try {
    const response = await fetch('./quotes.json');
    if (!response.ok) {
      throw new Error(`HTTP ${response.status}`);
    }
    const data = await response.json();
    statusEl.textContent = data.quotes[0].text;
  } catch (err) {
    statusEl.textContent = `Could not load quotes (${err.message}).`;
  }
}
```

**Expected result:** `#status` displays `Make it work, then make it clear.`, and DevTools **Network** logs `GET /quotes.json` with status `200`.

> **Important:** `fetch()` does **not** throw automatically on `404` or `500` — it only rejects on network failure. Always check `if (!response.ok)` before calling `response.json()`.

## Write accessible HTML first

**Semantic HTML** uses tags that describe meaning, not just appearance, so keyboard users and screen readers can navigate reliably:

- Use page landmarks: `<header>`, `<nav>`, `<main>`, `<section>`, `<footer>`.
- Use real `<button>` elements for actions and `<a href="...">` for links — never clickable `<div>` elements.
- Pair every `<input>` with a `<label for="...">` and give informative `<img>` tags a concise `alt` attribute.
- Keep headings in order (`<h1>` → `<h2>` → `<h3>`).

## Build a responsive CSS grid and inspect it in DevTools

Start with flexible grids rather than fixed pixel widths so cards reflow automatically from phones to desktops:

```css
.card-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(240px, 1fr));
  gap: 1rem;
}

img {
  max-width: 100%;
  height: auto;
}
```

Open **Browser DevTools** (`F12` or right-click → **Inspect**) to verify three things:

1. **Elements → Computed:** Check the Box Model (`margin`, `border`, `padding`).
2. **Device Toolbar (`Ctrl + Shift + M` / `Cmd + Shift + M`):** Test a `375px` screen and confirm zero sideways scrolling.
3. **Network:** Confirm every script and JSON request returns `200`, not `404`.

## Try a small variation

Create a folder with `index.html` and `books.json`:

1. Put 3 book objects (`title`, `topic`) inside `books.json`.
2. Add a `<main>`, heading, `<button id="load-btn">Load Books</button>`, and an empty `<ul id="book-list">` in `index.html`.
3. Fetch `./books.json` on button click and render each book as an `<li>`.
4. Serve the folder with `python -m http.server 8000` (browsers block `fetch()` on `file://` URLs due to CORS) and verify `200 OK` in DevTools **Network**.

<details>
<summary>Hint (try before peeking at the solution)</summary>

Run `python -m http.server 8000` inside your folder and visit `http://localhost:8000`. Use `document.createElement('li')` and `li.textContent = ...` instead of `innerHTML` so text is safely escaped.

</details>

<details>
<summary>Solution</summary>

`books.json`:

```json
{
  "books": [
    { "title": "Eloquent JavaScript", "topic": "JavaScript" },
    { "title": "Automate the Boring Stuff", "topic": "Python" },
    { "title": "HTML & CSS Basics", "topic": "Web" }
  ]
}
```

Script inside `index.html`:

```javascript
document.getElementById('load-btn').addEventListener('click', async () => {
  const list = document.getElementById('book-list');
  const res = await fetch('./books.json');
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  const data = await res.json();

  list.replaceChildren(
    ...data.books.map((book) => {
      const li = document.createElement('li');
      li.textContent = `${book.title} — ${book.topic}`;
      return li;
    })
  );
});
```

**Expected result:** Clicking **Load Books** renders all 3 items inside `<ul id="book-list">`, and DevTools **Network** shows `GET /books.json` returning `200`.

</details>

## Where to go deeper

- [MDN Curriculum — Core Modules (Semantic HTML, CSS Layout, Accessibility)](https://developer.mozilla.org/en-US/curriculum/core/) — Authoritative standard for accessibility and responsive CSS.
- [The Odin Project — Foundations (HTML, CSS, Flexbox)](https://www.theodinproject.com/paths/foundations/courses/foundations/) — Hands-on layout practice from scratch.
- [MDN — Using the Fetch API](https://developer.mozilla.org/en-US/docs/Web/API/Fetch_API/Using_Fetch) — Primary docs for headers, `POST`, and error handling.
