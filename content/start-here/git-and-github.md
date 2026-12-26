---
title: "3. Git & GitHub: Commits, Pulls & Pull Requests"
description: "Track changes locally with Git, sync updates from GitHub, and propose edits cleanly with a pull request."
order: 4
stage: "Learn Now"
track: "core"
duration: "25 min"
goal: "Create a branch, make a small commit, pull updates from main, push your branch, and open a pull request on GitHub."
prerequisites:
  - "Completed Setup, Files, Terminal & Your First Program"
  - "Git installed (git --version) and a free GitHub account"
nextLesson:
  title: "4. Reading Errors, Debugging & Your First Test"
  href: "/start-here/debugging-and-testing"
relatedRefs:
  - title: "Git Essentials & Branching Cheatsheet"
    href: "/reference/git-cheatsheet"
  - title: "GitHub CLI (gh) Daily Workflows"
    href: "/reference/github-cli-guide"
  - title: "I'm Stuck: Git push rejected"
    href: "/stuck/git-push-rejected"
keywords:
  - git
  - github
  - commit
  - branch
  - pull request
  - pull
  - push
  - version control
---

## 1. What Git and GitHub Actually Do

- **Git** runs locally on your computer. It takes named snapshots (**commits**) of your project folder so you can experiment without losing working code.
- **GitHub** hosts a remote copy of that repository online so you can back up work, open **pull requests** (proposed changes you can review before merging), and connect deployments.

One-time identity setup (works in PowerShell and Bash):

```bash
git config --global user.name "Your Name"
git config --global user.email "you@example.com"
```

## 2. One Small Example: The Everyday Branch-and-PR Loop

Suppose you already cloned a repository and want to add a small update to `README.md` without risking `main`:

```bash
# 1. Start from an up-to-date main branch
git switch main
git pull origin main

# 2. Create a new branch for this specific change
git switch -c docs/add-setup-note

# 3. Check what changed, stage it, and commit
git status -sb
git add README.md
git commit -m "docs: add local setup instructions"

# 4. Push your branch to GitHub
git push -u origin docs/add-setup-note
```

Then open a pull request either on GitHub (click **Compare & pull request**) or using the GitHub CLI:

```bash
gh pr create --fill
```

## 3. Your Turn: Try This Task

In a practice folder (not an important production repo), initialize Git, create a first commit on `main`, switch to a feature branch `docs/add-goals`, edit `README.md`, commit the change, and inspect your commit history.

<details>
<summary>Hint (try before peeking at the solution)</summary>

Run `git init -b main` to start a new repository with `main` as the default branch. Remember that `git add <file>` only **stages** changes — you must run `git commit -m "..."` to record the snapshot. Use `git log --oneline` to verify both commits exist.

</details>

<details>
<summary>Solution</summary>

```bash
# PowerShell or Bash
mkdir git-practice
cd git-practice
git init -b main
```

Create `README.md` with one line (e.g., `# My Practice Repo`), then run:

```bash
git add README.md
git commit -m "chore: initialize practice repository"

git switch -c docs/add-goals
# Add a second line to README.md in VS Code and save it
git add README.md
git commit -m "docs: add learning goals to README"

git log --oneline --decorate
```

If you have pushed to GitHub (`origin`), run `git push -u origin docs/add-goals` and open a pull request on GitHub or via `gh pr create`.

</details>

## Expected Result

`git log --oneline --decorate` displays two distinct commits, with `HEAD -> docs/add-goals` one commit ahead of `main`, and `git status -sb` reports a clean working tree.

> Hit a push error like `rejected — non-fast-forward`? Follow [I'm Stuck: Git push rejected](/stuck/git-push-rejected) instead of force-pushing.

## Where to Go Deeper (Primary Sources)

- [GitHub Skills — Introduction to GitHub](https://skills.github.com/) — Best interactive, browser-based drill for branches, commits, pull requests, and merging inside a live sandbox repo.
- [MIT Missing Semester (2026) — Version Control and Git](https://missing.csail.mit.edu/2026/version-control/) — Best conceptual explanation of how Git's commit graph works under the hood once basics feel routine.
- [Reference: Git Essentials & Branching Cheatsheet](/reference/git-cheatsheet) — Keep open whenever you need a quick command or need to undo a change safely.

## Next Step

Now that your code is safely versioned, learn how to diagnose bugs systematically in [4. Reading Errors, Debugging & Your First Test](/start-here/debugging-and-testing).
