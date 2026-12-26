---
title: '"command not found" or "is not recognized"'
description: "Your terminal cannot find python, node, git, npm, or gh — fix PATH, restart issues, or missing installs."
order: 1
category: "Terminal & Setup"
errorPhrases:
  - "command not found"
  - "is not recognized as the name of a cmdlet"
  - "not recognized as an internal or external command"
  - "python not found"
  - "node not found"
  - "gh not found"
keywords:
  - path
  - powershell
  - bash
  - terminal
  - install
  - python
  - node
  - git
  - gh
---

## Symptom

You type a command such as `python --version`, `node -v`, `git status`, or `gh auth status` and see:

- **PowerShell:** `The term 'node' is not recognized as the name of a cmdlet, function, script file, or operable program.`
- **Bash / Zsh:** `bash: node: command not found`

## First Check (Takes 15 Seconds)

**Close and reopen your terminal (and VS Code).** Installers update your system `PATH`, but terminal windows opened *before* installation still hold the old `PATH` in memory.

## Likely Causes

1. **Old terminal session:** You installed the tool while the terminal was already open.
2. **Tool is installed, but not on `PATH`:** Common on Windows when installing Python without checking *"Add python.exe to PATH"*, or installing global npm/pip CLI tools.
3. **Different command name on your OS:** On macOS/Linux, Python is often `python3` instead of `python`; on Windows, the launcher `py` may work when `python` does not.
4. **Typo or tool not installed yet:** e.g., typing `nodejs` instead of `node`, or forgetting to install the GitHub CLI (`gh`).

## How to Tell Them Apart

Run the lookup command for your terminal:

**Windows PowerShell:**

```powershell
Get-Command python, py, node, git -ErrorAction SilentlyContinue
$env:Path -split ';' | Select-String -Pattern "Python|nodejs|Git"
```

**Bash / Zsh (macOS / Linux / Git Bash):**

```bash
which python3 node git
echo "$PATH" | tr ':' '\n'
```

- If `Get-Command` / `which` prints a path for `py` or `python3`, it is a **command-name difference** — use that command (or alias it).
- If the folder exists on disk (e.g., `C:\Program Files\nodejs\`) but does **not** appear in `$env:Path` / `$PATH`, it is a **PATH configuration** issue.
- If the folder does not exist anywhere on disk, the tool is **not installed yet**.

## How to Verify the Fix

Open a **brand-new** terminal window and run:

```bash
# PowerShell or Bash
node --version
python --version   # or python3 --version on macOS/Linux
```

When it prints a real version number (such as `v22.x` or `Python 3.13.x`) without errors, the fix is verified.
