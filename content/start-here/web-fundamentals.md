---
title: "5. Web Fundamentals: HTML, CSS, DevTools & Fetch"
description: "Build accessible HTML, responsive CSS layouts, inspect pages in DevTools, and fetch JSON over HTTP before touching frameworks."
order: 6
stage: "Learn Next"
track: "web"
duration: "45 min"
goal: "Build a responsive, keyboard-accessible card layout and fetch JSON data in the browser while inspecting requests in DevTools."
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

## 1. Accessible HTML First

HTML gives a page meaning before CSS adds style. Screen readers, keyboard users, and search engines rely on semantic elements:

- Use **landmarks**: `<header>`, `<nav>`, `<main>`, `<section>`, `<footer>`.
- Use real `<button>` elements for actions and `<a href="...">` for navigation — never clickable `<div>` elements.
- Pair every `<input>` with a `<label for="...">` and give every informative `<img>` a meaningful `alt` attribute.
- Keep heading levels in order (`<h1>` → `<h2>` → `<h3>`).

## 2. Responsive CSS & Browser DevTools

Modern responsive design starts with **flexible grids and relative units** rather than fixed pixel widths:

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

Open **Browser DevTools** (`F12` or right-click → **Inspect**) to:
1. Check **Elements** → **Computed** to see the Box Model (`margin`, `border`, `padding`).
2. Toggle the **Device Toolbar** (`Ctrl + Shift + M` / `Cmd + Shift + M`) to test a `375px` phone screen and check for horizontal scrolling.
3. Open **Network** to see every HTTP status code (`200`, `404`, `500`) and inspect raw JSON responses.

## 3. HTTP, JSON, and `fetch()` — One Small Example

When a browser requests data from a server or local JSON file, it sends an **HTTP request** (`GET`, `POST`, etc.) and receives a **status code** plus a response body (often **JSON**):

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

> **Important:** `fetch()` only rejects on network failures — it does **not** throw automatically on `404` or `500`. Always check `if (!response.ok)` before calling `response.json()`.

## 4. Your Turn: Try This Task

Create a small folder with `index.html` and `books.json`:

1. Put 3 book objects (`title`, `topic`) inside `books.json`.
2. In `index.html`, add a `<main>`, a heading, a `<button id="load-btn">Load Books</button>`, and an empty `<ul id="book-list">`.
3. Write a script that fetches `./books.json` when the button is clicked and renders each book as an `<li>`.
4. Serve the folder with `python -m http.server 8000` (opening `file://` directly blocks `fetch` in browsers due to CORS) and verify the request in the DevTools **Network** tab.

<details>
<summary>Hint (try before peeking at the solution)</summary>

Run `python -m http.server 8000` inside your folder, then visit `http://localhost:8000`. Use `document.createElement('li')` and `li.textContent = ...` instead of `innerHTML` when inserting data so text is safely escaped.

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

</details>

## Expected Result

Clicking **Load Books** renders all 3 books in `<ul id="book-list">`, and the DevTools **Network** tab shows `GET /books.json` with status `200`.

## Where to Go Deeper (Primary Sources)

- [MDN Curriculum — Core Modules (Semantic HTML, CSS Layout, Accessibility)](https://developer.mozilla.org/en-US/curriculum/core/) — Best authoritative standard for accessibility, semantic tags, and modern responsive CSS.
- [The Odin Project — Foundations (HTML, CSS, Flexbox)](https://www.theodinproject.com/paths/foundations/courses/foundations/) — Best hands-on practice building full page layouts from scratch.
- [MDN — Using the Fetch API](https://developer.mozilla.org/en-US/docs/Web/API/Fetch_API/Using_Fetch) — Best primary reference for headers, `POST` requests, and error handling.

## Next Step

Learn how to package, document, and publish your work safely in [6. Ship a Project: README, Previews & Launch Checks](/start-here/ship-a-project), or build [Project 2: Responsive Student Portfolio Page](/projects/student-portfolio).
