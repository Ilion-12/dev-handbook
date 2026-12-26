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

## First check (15 seconds): reopen your terminal

**Close and reopen your terminal (and VS Code).** Installers update your system `PATH` (the list of folders your terminal searches for commands), but terminals opened *before* installation still hold the old list.

If the command still fails, run the lookup for your terminal:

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

## Match what you see to what to check next

| What you see | What to check next |
| :--- | :--- |
| `py` works on Windows, or `python3` works on macOS/Linux | Use that command name (it is an OS naming difference, not a broken install). |
| The program folder exists on disk (e.g. `C:\Program Files\nodejs\`) but is missing from `PATH` | Re-run the installer with **"Add to PATH"** checked, or add that folder to your system `PATH` and open a new terminal. |
| Neither the command nor the program folder exists on disk | Install the runtime first ([Setup & Terminal](/start-here/setup-and-terminal)). |
| You typed `nodejs` instead of `node`, or `git-hub` instead of `gh` | Re-run with the exact executable name (`node`, `python`, `git`, `gh`). |

## Verify the fix

Open a **brand-new** terminal window and run:

```bash
# PowerShell or Bash
node --version
python --version   # or python3 --version on macOS/Linux
```

When a version number prints (such as `v22.x` or `Python 3.13.x`) with zero errors, the fix is confirmed.
