---
title: '"the page is blank" (White Screen)'
description: "The URL loads without a browser connection error, but the screen is completely empty or missing your content."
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

## Symptom

The page opens (no `ERR_CONNECTION_REFUSED`), yet the viewport is blank white or only shows a static heading with no content underneath.

## First Check

Open **Browser DevTools** (`F12` or right-click → **Inspect**) and look at **Console** first, then **Network** (reload the page once DevTools is open).

## Likely Causes

1. **Uncaught JavaScript runtime error:** A crash like `TypeError: Cannot read properties of undefined` stops rendering mid-execution.
2. **Failed script or asset request (`404`):** `<script src="app.js">` points to the wrong path (for example `/app.js` vs `./app.js` or a typo).
3. **Opened via `file://` instead of a local server:** Browsers block ES modules (`type="module"`) and `fetch('./data.json')` on `file://` URLs due to CORS.
4. **Wrong element ID or script ran before HTML loaded:** `document.getElementById('list')` returned `null` because the `<script>` tag was placed in `<head>` without `defer` or `type="module"`.

## How to Tell Them Apart

| What You See in DevTools | Root Cause |
| :--- | :--- |
| Red `TypeError` or `ReferenceError` in **Console** | Your JS crashed — click the filename/line number on the right and inspect the variable that was `undefined`. |
| Red `CORS policy` error in **Console** + URL starts with `file:///` | Serve the folder with `python -m http.server 8000` or `npm run dev`. |
| Red `404` on your `.js` file in **Network** | Fix the `<script src="...">` path or build output directory. |
| Console is clean, **Elements** tab shows your HTML, still invisible | Check CSS (`display: none`, `opacity: 0`, white text on white background, or `height: 0`). |

> **Try it live:** Practice diagnosing a real blank-list bug step-by-step in the [Interactive Debugging Lab](/stuck/debugging-lab).

## How to Verify the Fix

Reload with **Disable cache** checked in DevTools → Network. Confirm zero red Console errors, all scripts return `200`, and your expected content renders on screen.
