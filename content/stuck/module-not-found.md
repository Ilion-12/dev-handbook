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

## First check: confirm your current folder

Run `pwd` and `ls` in your terminal to confirm you are inside the **project root** (where `package.json` or your `.py` files live). Running commands from a parent folder breaks both local imports and dependency lookups.

## Match what you see to what to check next

| What you see | What to check next |
| :--- | :--- |
| Missing name starts with `./` or `../` (your own file) | Check spelling, folder depth, file extension (Node ESM requires `./utils.js`, not `./utils`), and exact uppercase/lowercase letters. |
| Node.js error for a package like `astro` or `express` | Check whether `node_modules/` exists; run `npm install` from the folder containing `package.json`. |
| Python `ModuleNotFoundError` after you already ran `pip install` | You installed into a different Python interpreter or virtual environment (`venv`). Run `python -m pip install <package>` using the exact same `python` command. |
| Works on Windows/macOS, fails as `module not found` on Linux/Vercel | Fix capitalization mismatches (`./Card.js` vs `card.js`) — Linux filenames are case-sensitive. |

## Install into the exact Python you run

```bash
# Guarantees pip targets the same Python executable you run your script with
python -m pip list
python -m pip install <package-name>
```

## Verify the fix

Re-run the exact command that failed (`python main.py`, `node app.js`, or `npm run build`) and confirm the import succeeds cleanly.
