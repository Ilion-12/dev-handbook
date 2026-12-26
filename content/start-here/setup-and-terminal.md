---
title: "1. Setup, Files, Terminal & Your First Program"
description: "Install a code editor, navigate files and folders from the command line, and run your first program in under 20 minutes."
order: 1
stage: "Learn Now"
track: "core"
duration: "20 min"
goal: "Set up VS Code, create a project folder from the terminal, and run a 1-file program without errors."
prerequisites:
  - "A Windows, macOS, or Linux computer"
  - "No previous coding experience required"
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

## 1. Install Your Core Tools

Start with just two tools so you do not get buried in setup:

1. **Code Editor:** Install [Visual Studio Code](https://code.visualstudio.com/). Turn on **Auto Save** (`File -> Auto Save`) so you never accidentally run an unsaved file.
2. **One Runtime (based on your goal):**
   - **General programming, scripts, data:** Install [Python 3](https://www.python.org/downloads/) (on Windows, check **"Add python.exe to PATH"** during setup).
   - **Websites and browser apps:** Install [Node.js LTS](https://nodejs.org/).

Verify your installation by opening the VS Code integrated terminal (`Ctrl + `` ` on Windows/Linux, `Cmd + `` ` on macOS):

```bash
# Works in both PowerShell and Bash
python --version
node --version
```

> If you see `command not found` or `is not recognized`, close and reopen your terminal first. If it still fails, jump directly to [I'm Stuck: "command not found"](/stuck/command-not-found).

## 2. Understand Files, Folders, and Your Current Directory

Your terminal always operates inside **one current folder** (called the *working directory*). Almost half of early beginner errors happen because a command was run from the wrong folder.

These commands work identically in **both PowerShell and Bash**:

```bash
pwd                  # Print working directory (where am I?)
ls                   # List files in the current folder
mkdir dev-practice   # Create a new folder
cd dev-practice      # Move into that folder
cd ..                # Move up one parent folder
```

### Where PowerShell and Bash Differ

Use the tab that matches the prompt shown in your terminal:

**Windows PowerShell (`PS C:\Users\you>`):**

```powershell
# Create an empty file
New-Item hello.py -ItemType File

# Inspect a file's contents
Get-Content hello.py

# Set a temporary environment variable for this terminal session
$env:APP_MODE = "practice"
```

**Bash / Zsh on macOS, Linux, or Git Bash (`user@machine:~$`):**

```bash
# Create an empty file
touch hello.py

# Inspect a file's contents
cat hello.py

# Set a temporary environment variable for this terminal session
export APP_MODE="practice"
```

## 3. One Small Example

Create a file named `greet.py` (Python) or `greet.js` (JavaScript) inside `dev-practice`:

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

Run it from inside `dev-practice`:

```bash
# Run the Python file (PowerShell or Bash)
python greet.py

# Or run the JavaScript file (PowerShell or Bash)
node greet.js
```

## 4. Your Turn: Try This Task

Inside `dev-practice`, create a subfolder called `week-1`, move into it from the terminal, create a file called `intro.py` (or `intro.js`), and print two lines:

1. Your name or nickname
2. One small project you want to build this month

<details>
<summary>Hint (try before peeking at the solution)</summary>

Run `pwd` first to confirm you are inside `dev-practice`. Use `mkdir week-1`, then `cd week-1`. Open the file in VS Code with `code intro.py` (or `code intro.js`), save it, and run it with `python intro.py` or `node intro.js`.

</details>

<details>
<summary>Solution</summary>

```bash
# PowerShell or Bash (from inside dev-practice)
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

Run with `python intro.py` or `node intro.js`.

</details>

## Expected Result

Your terminal prints both lines cleanly with zero error messages, and `ls` inside `week-1` shows your new file.

## Where to Go Deeper (Primary Sources)

- [MDN Curriculum — Getting Started: Environment Setup](https://developer.mozilla.org/en-US/curriculum/getting-started/) — Best when you want a gentle walkthrough of editors, files, and browsers for web development.
- [MIT Missing Semester (2026) — Course Overview + Introduction to the Shell](https://missing.csail.mit.edu/2026/course-shell/) — Best once you are comfortable with `cd`/`ls` and want to understand pipes, redirection, and shell power tools.

## Next Step

Choose **one** programming track next (both stand completely on their own):
- General coding, automation, or data? Continue to [2A. Programming Basics (Python)](/start-here/programming-basics-python).
- Websites and browser apps? Jump to [2B. Programming Basics (JavaScript)](/start-here/programming-basics-javascript).
