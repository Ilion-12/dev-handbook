---
title: "3. Git & GitHub: Commits, Pulls & Pull Requests"
description: "Track changes locally with Git, sync updates from GitHub, and propose edits cleanly with a pull request."
order: 4
stage: "Learn Now"
track: "core"
duration: "25 min"
goal: "You will create a local branch, record a commit, push your branch to GitHub, and open a pull request."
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

## Branch, commit, and push your change

Run these commands inside a cloned repository to safely edit `README.md` without risking `main`:

```bash
# 1. Start from the latest main (Local + GitHub)
git switch main
git pull origin main

# 2. Create a side branch on your computer (Local)
git switch -c docs/add-setup-note

# 3. Stage and record your edit as a snapshot (Local)
git status -sb
git add README.md
git commit -m "docs: add local setup instructions"

# 4. Push your branch to GitHub (Local -> GitHub)
git push -u origin docs/add-setup-note
```

**Expected result:** Git prints `* [new branch] docs/add-setup-note -> docs/add-setup-note` and gives you a direct link to open a pull request.

## Push your branch to GitHub and open a pull request

Once your branch is on GitHub, propose merging it into `main` using either the GitHub website (**Compare & pull request**) or the GitHub CLI:

```bash
gh pr create --fill
```

Here is what each term means and where it happens:

| Term | Where it runs | Plain-English meaning |
| :--- | :--- | :--- |
| **Commit** | Local Git | A named snapshot of your staged files (`git commit`). |
| **Branch** | Local Git | An isolated timeline (like `docs/add-setup-note`) so `main` stays clean while you experiment. |
| **Push / Pull** | Local ↔ GitHub | Uploads your local commits (`git push`) or downloads updates from GitHub (`git pull`). |
| **Pull Request (PR)** | On GitHub | A review page proposing to merge your feature branch into `main`. |

<details>
<summary>First time using Git on this computer? Set your name and email once</summary>

```bash
# Works in both PowerShell and Bash
git config --global user.name "Your Name"
git config --global user.email "you@example.com"
```

</details>

> Hit `rejected — non-fast-forward` when pushing? Never force-push `main` — follow [I'm Stuck: Git push rejected](/stuck/git-push-rejected).

## Try a small variation

In a fresh practice folder (not an important project), initialize Git on `main`, record one commit, create a branch `docs/add-goals`, edit `README.md`, commit it, and verify both commits appear in `git log`.

<details>
<summary>Hint (try before peeking at the solution)</summary>

Run `git init -b main` to initialize the repo with `main`. Remember that `git add README.md` only **stages** the file — you still need `git commit -m "..."` to save the snapshot. Check history with `git log --oneline --decorate`.

</details>

<details>
<summary>Solution</summary>

```bash
# PowerShell or Bash
mkdir git-practice
cd git-practice
git init -b main
```

Create `README.md` with `# My Practice Repo`, save it, then run:

```bash
git add README.md
git commit -m "chore: initialize practice repository"

git switch -c docs/add-goals
# Add a second line to README.md and save it
git add README.md
git commit -m "docs: add learning goals to README"

git log --oneline --decorate
```

**Expected output:** `git log --oneline --decorate` shows two commits with `HEAD -> docs/add-goals` one commit ahead of `main`, and `git status -sb` shows a clean working tree.

</details>

## Where to go deeper

- [GitHub Skills — Introduction to GitHub](https://skills.github.com/) — Best interactive sandbox for practicing branches, PRs, and merges.
- [MIT Missing Semester (2026) — Version Control and Git](https://missing.csail.mit.edu/2026/version-control/) — Best explanation of Git's commit graph under the hood.
- [Reference: Git Essentials & Branching Cheatsheet](/reference/git-cheatsheet) — Keep handy for daily commands and safe undo steps.
