---
title: '"the page is blank" (White Screen)'
description: "The URL loads without a connection error, yet the screen is blank or missing your dynamic content."
order: 4
category: "Browser & Frontend"
errorPhrases:
  - "the page is blank"
  - "white screen"
  - "page is empty"
  - "nothing renders"
  - "Cannot read properties of undefined"
keywords:
  - blank page
  - devtools
  - console
  - network
  - script
  - html
  - react
  - javascript
---

## Match what you see to what to check next

| What you see | What to check next |
| :--- | :--- |
| Red `TypeError` or `ReferenceError` in **Console** | Click the filename/line link on the right (like `app.js:18`) and inspect which variable was `undefined` or `null`. |
| Red `CORS policy` error in **Console** + URL starts with `file:///` | Serve the folder over HTTP (`python -m http.server 8000` or `npm run dev`) instead of double-clicking `index.html`. |
| Red `404` on your `.js` or `.json` file in **Network** | Fix the `<script src="...">` or `fetch(...)` path (check `./` vs `/`, typos, and uppercase/lowercase letters). |
| Console is clean, **Elements** shows your HTML, page is still invisible | Check CSS rules (`display: none`, `opacity: 0`, `height: 0`, or text matching the background color). |
| `document.getElementById(...)` returns `null` | Add `defer` or `type="module"` to `<script>` in `<head>`, or move `<script>` before `</body>`. |

## Common causes in plain English

1. **Uncaught JavaScript crash:** A runtime error stops your script mid-execution before it renders the page.
2. **Missing script or data file (`404`):** The browser requested the wrong relative path or filename.
3. **Opened via `file://`:** Browsers block ES modules and `fetch('./data.json')` on local file URLs.
4. **Script ran before HTML existed:** Your script queried an element ID before the browser finished parsing the HTML.

## Verify the fix

In DevTools → **Network**, check **Disable cache**, then reload (`Ctrl+R` / `Cmd+R`). Confirm zero red Console errors, HTTP `200` on every script and JSON file, and visible content on screen.
