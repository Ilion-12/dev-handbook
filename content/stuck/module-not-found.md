---
title: '"module not found" or "Cannot find module"'
description: "Python or Node.js cannot locate a package or local file you imported."
order: 2
category: "Dependencies & Imports"
errorPhrases:
  - "module not found"
  - "ModuleNotFoundError: No module named"
  - "Cannot find module"
  - "ERR_MODULE_NOT_FOUND"
  - "package not installed"
keywords:
  - import
  - npm install
  - pip
  - venv
  - node_modules
  - relative path
  - case sensitive
---

## Symptom

You run your script or start your app and see:

- **Python:** `ModuleNotFoundError: No module named 'requests'` or `No module named 'utils'`
- **Node.js / JS:** `Error: Cannot find module 'express'` or `ERR_MODULE_NOT_FOUND`

## First Check

Check **which folder your terminal is currently in** (`pwd` and `ls`). Running `node app.js` or `python main.py` from the parent folder instead of the project root causes both local imports and dependency lookups to fail.

## Likely Causes

1. **Dependencies were never installed** (e.g., after `git clone`, `node_modules/` does not exist until you run `npm install`).
2. **Wrong Python virtual environment (`venv`) active:** You ran `pip install` in one Python interpreter, then ran your script with a different one.
3. **Wrong relative path or missing file extension:** In Node ESM (`"type": "module"`), local imports require `./utils.js` (not `./utils`).
4. **Capitalization mismatch:** `import './Card.js'` works on Windows/macOS but fails as `module not found` on Linux/Vercel if the file is named `card.js`.

## How to Tell Them Apart

- **Does the missing name start with `./` or `../`?** It is **your own file** — check the exact spelling, folder depth, file extension, and uppercase/lowercase letters.
- **No `./` prefix (third-party package like `astro`, `requests`, `react`)?**
  - In **Node.js**, check if `node_modules/` exists and the package is listed in `package.json`. Run `npm install`.
  - In **Python**, compare which Python runs pip vs your script:

```bash
# Run pip using the EXACT Python executable you run your script with
python -m pip list
python -m pip install <package-name>
```

## How to Verify the Fix

Re-run the exact command that failed (`python main.py`, `node app.js`, or `npm run build`). Confirm the import succeeds and no missing-module error appears.
