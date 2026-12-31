---
title: "1. Setup, Files, Terminal & Your First Program"
description: "Install a code editor, navigate files and folders from the command line, and run your first program in under 20 minutes."
order: 1
stage: "Learn Now"
track: "core"
duration: "20 min"
goal: "You will set up VS Code, navigate folders in the terminal, and run your first Python or JavaScript program."
prerequisites:
  - "A Windows, macOS, or Linux computer — no prior coding experience needed"
nextLesson:
  title: "2A. Programming Basics (Python Track)"
  href: "/start-here/programming-basics-python"
relatedRefs:
  - title: "Windows PowerShell Quick Reference"
    href: "/reference/powershell-reference"
  - title: "I'm Stuck: command not found"
    href: "/stuck/command-not-found"
keywords:
  - setup
  - editor
  - vs code
  - terminal
  - powershell
  - bash
  - files
  - folders
  - first program
  - python
  - node
---

## Run your first program

Save this 2-line file as `greet.py` (Python) or `greet.js` (JavaScript) inside a new `dev-practice` folder:

```python
# greet.py (Python)
name = "Ada"
print(f"Welcome to coding, {name}!")
```

```javascript
// greet.js (JavaScript with Node.js)
const name = "Ada";
console.log(`Welcome to coding, ${name}!`);
```

Run it from inside `dev-practice` (shared command — works identically in PowerShell and Bash):

```bash
python greet.py   # or: node greet.js
```

**Expected output:**

```text
Welcome to coding, Ada!
```

> If your terminal says `command not found` or `is not recognized`, finish the 2-minute install below or check [I'm Stuck: "command not found"](/stuck/command-not-found).

## Install your editor and one runtime

Start with just two tools so you stay focused:

1. **Code editor:** Install [Visual Studio Code](https://code.visualstudio.com/). Turn on **Auto Save** (`File -> Auto Save`) so you never accidentally run an unsaved file.
2. **One runtime** (the program that executes your code):
   - **Python track (scripts, automation, data):** Install [Python 3](https://www.python.org/downloads/). On Windows, check **"Add python.exe to PATH"** on the first installer screen.
   - **JavaScript track (websites and browser apps):** Install [Node.js LTS](https://nodejs.org/).

Open the VS Code terminal (`Ctrl + `` ` on Windows/Linux, `Cmd + `` ` on macOS) and check which executables your shell finds on `PATH`:

<div class="shell-block" data-shell-block>
  <div class="shell-block-head">
    <div class="shell-block-meta">
      <strong data-shell-active-label>Windows PowerShell</strong>
      <span>Check installed runtimes on PATH</span>
    </div>
    <button type="button" class="shell-copy-btn" data-shell-copy aria-label="Copy shell command">Copy</button>
  </div>
  <pre data-shell-pane="powershell"><code>Get-Command python, py, node -ErrorAction SilentlyContinue
python --version
node --version</code></pre>
  <pre data-shell-pane="bash" hidden><code>which python3 node
python3 --version
node --version</code></pre>
</div>

**Expected output:** A path to your runtime plus version numbers such as `Python 3.13.x` or `v22.x`.

## Move between folders in the terminal

Your terminal always runs inside one **working directory** (the current folder shown in your prompt). Almost half of early errors happen because a command was run from the wrong folder.

These five commands work identically in **both PowerShell and Bash**:

| Command | What it does |
| :--- | :--- |
| `pwd` | **Print working directory** — shows the exact folder you are in right now. |
| `ls` | Lists the files and subfolders in your current folder. |
| `mkdir dev-practice` | Creates a new folder named `dev-practice`. |
| `cd dev-practice` | Moves into (`change directory`) the `dev-practice` folder. |
| `cd ..` | Moves up one parent folder. |

### Create, inspect, and set temporary variables in your chosen shell

Use the **Terminal shell** switch near the top of this page to toggle these commands between PowerShell and Bash:

<div class="shell-block" data-shell-block>
  <div class="shell-block-head">
    <div class="shell-block-meta">
      <strong data-shell-active-label>Windows PowerShell</strong>
      <span>Create an empty file, inspect it, and set a temporary variable</span>
    </div>
    <button type="button" class="shell-copy-btn" data-shell-copy aria-label="Copy shell command">Copy</button>
  </div>
  <pre data-shell-pane="powershell"><code>New-Item hello.txt -ItemType File -Force
Set-Content -Path hello.txt -Value "Hello from PowerShell"
Get-Content hello.txt
$env:APP_MODE = "practice"
Write-Output $env:APP_MODE</code></pre>
  <pre data-shell-pane="bash" hidden><code>touch hello.txt
printf "Hello from Bash\n" > hello.txt
cat hello.txt
export APP_MODE="practice"
echo "$APP_MODE"</code></pre>
</div>

**Expected output:** Prints your file line (`Hello from PowerShell` or `Hello from Bash`) followed by `practice`.

<div class="shell-block" data-shell-block data-shell-only="powershell">
  <div class="shell-block-head">
    <div class="shell-block-meta">
      <strong>Windows PowerShell</strong>
      <span class="shell-only-tag">PowerShell only</span>
      <span>Check script execution policy if Windows blocks Activate.ps1</span>
    </div>
    <button type="button" class="shell-copy-btn" data-shell-copy aria-label="Copy PowerShell-only command">Copy</button>
  </div>
  <pre data-shell-pane="powershell"><code>Get-ExecutionPolicy -List</code></pre>
</div>

## Common mistake: running a file from the wrong folder

If you run `python greet.py` from your home folder instead of `dev-practice`, your terminal prints:

```text
python: can't open file 'C:\Users\you\greet.py': [Errno 2] No such file or directory
```

**Fix in 5 seconds:** Run `pwd` to see where you are, run `ls` to check whether `greet.py` is listed, and run `cd dev-practice` before re-running `python greet.py`.

## Try a small variation

Inside `dev-practice`, create a subfolder called `week-1`, move into it, create `intro.py` (or `intro.js`), and print two lines:

1. Your name or nickname
2. One small project you want to build this month

<details>
<summary>Hint (try before peeking at the solution)</summary>

Run `pwd` first to confirm you are inside `dev-practice`. Run `mkdir week-1` then `cd week-1`. Open the file with `code intro.py` (or `code intro.js`), save it, and run `python intro.py` or `node intro.js`.

</details>

<details>
<summary>Solution</summary>

```bash
# Shared command (works in PowerShell and Bash from inside dev-practice)
mkdir week-1
cd week-1
```

Python (`intro.py`):

```python
print("Name: Alex")
print("Goal: Build a budget tracker script")
```

JavaScript (`intro.js`):

```javascript
console.log("Name: Alex");
console.log("Goal: Build a personal portfolio page");
```

**Expected result:** Both lines print with zero errors, and `ls` inside `week-1` lists your new file.

</details>

## Where to go deeper

- [MDN Curriculum — Getting Started: Environment Setup](https://developer.mozilla.org/en-US/curriculum/getting-started/) — Best gentle walkthrough of editors, files, and browsers.
- [MIT Missing Semester (2026) — Course Overview + Shell](https://missing.csail.mit.edu/2026/course-shell/) — Best next read once `cd`/`ls` feel routine.
- **Pick your language track next:** Continue to [2A. Programming Basics (Python)](/start-here/programming-basics-python) or jump straight to [2B. Programming Basics (JavaScript)](/start-here/programming-basics-javascript).
