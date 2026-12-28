---
title: 'Dependency Conflicts (npm ERESOLVE / pip ResolutionImpossible)'
description: "Package installation fails because two libraries require incompatible peer versions or your Node/Python version is out of range."
order: 9
category: "Dependencies & Imports"
errorPhrases:
  - "ERESOLVE unable to resolve dependency tree"
  - "Could not resolve dependency"
  - "ResolutionImpossible"
  - "peer dependency"
  - "ERR_PNPM_OUTDATED_LOCKFILE"
  - "npm install failed"
keywords:
  - npm
  - pip
  - dependency
  - peer dependency
  - lockfile
  - eresolve
  - version conflict
---

## Exact error & what it means

```text
npm error code ERESOLVE
npm error ERESOLVE unable to resolve dependency tree
npm error Found: react@19.0.0 ... Could not resolve dependency: peer react@"^18.0.0"
```

Two packages in `package.json` (or `requirements.txt`) disagree about which major version of a shared library (like `react` or `pydantic`) should be installed.

## First thing to check

Read the **two conflicting package names and version ranges** right under `Found:` and `Could not resolve dependency:` — plus check `node --version` / `python --version` against what the framework supports.

## Match what you see to what to check next

| What you see | What to check next |
| :--- | :--- |
| One plugin requires `react@^18` while your app uses `react@19` | Upgrade that plugin to its latest version supporting React 19 (or replace an unmaintained package). |
| `ERR_PNPM_OUTDATED_LOCKFILE` or `npm ci` lockfile mismatch in CI/Vercel | Run `npm install` (or `pnpm install`) locally and commit the updated lockfile. |
| Python `ResolutionImpossible` after installing globally | Create a clean virtual environment (`python -m venv .venv`) so unrelated global packages stop colliding. |
| Corrupted local `node_modules` after switching branches | Delete `node_modules` cleanly and run `npm ci` (or `npm install`). |

## Safe fix commands

**Node.js (clean reinstall without `--force`):**

```bash
# PowerShell or Bash
npm ls <conflicting-package>
npm install <outdated-plugin>@latest
```

**Python (isolated virtual environment):**

```powershell
# Windows PowerShell
python -m venv .venv
.\.venv\Scripts\Activate.ps1
python -m pip install -r requirements.txt
```

```bash
# macOS / Linux Bash
python3 -m venv .venv
source .venv/bin/activate
python -m pip install -r requirements.txt
```

> Avoid blindly passing `--force` — it silences the warning while leaving broken runtime mismatches in `node_modules`.

## Verify the fix

Run `npm ci && npm run build` (or `python -m pip check` for Python) and confirm zero unresolved peer or version conflicts.

## Related problems

- ["module not found"](/stuck/module-not-found) · ["works locally but fails on Vercel"](/stuck/works-locally-fails-on-vercel)
