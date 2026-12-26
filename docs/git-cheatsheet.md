---
title: "Git Essentials & Branching Cheatsheet"
description: "Copyable Git commands for daily branching, syncing with main, inspecting history, and undoing mistakes safely."
category: "CLI & Version Control"
stage: "Learn Now"
order: 1
relatedLessons:
  - title: "3. Git & GitHub: Commits, Pulls & Pull Requests"
    href: "/start-here/git-and-github"
  - title: "I'm Stuck: Git push rejected"
    href: "/stuck/git-push-rejected"
keywords:
  - git
  - branch
  - commit
  - rebase
  - restore
  - revert
  - log
---

# Git Essentials & Branching Cheatsheet

Related lessons: [3. Git & GitHub](/start-here/git-and-github) · [I'm Stuck: Git push rejected](/stuck/git-push-rejected)

## Most Common Commands (Start Here)

| Command | What it does |
| :--- | :--- |
| `git status -sb` | Shows your current branch and changed/untracked files at a glance. |
| `git switch -c feat/my-feature` | Creates and switches to a new feature branch from your current commit. |
| `git add <file>` | Stages a specific file for your next commit (`git add -p` stages chunk by chunk). |
| `git commit -m "feat: add feature"` | Records staged changes as a local commit snapshot. |
| `git push -u origin HEAD` | Pushes your current branch to GitHub and sets up upstream tracking. |

Copyable everyday loop:

```bash
git status -sb
git switch -c feat/my-feature
git add README.md
git commit -m "docs: update setup steps"
git push -u origin HEAD
```

## Syncing with Main

```bash
git switch main
git pull origin main
```

Optional variant for updating a personal feature branch on top of the latest `main`:

```bash
git fetch origin
git rebase origin/main
```

> **Caution (`git rebase`):** Rebasing rewrites commit history on your current branch. Only rebase local or personal feature branches that nobody else has pulled — never rebase shared `main`.

## Undoing Safely

- **Unstage a file (safe — keeps your file edits):** `git restore --staged <file>`
- **Revert a pushed commit cleanly (safe — creates a new inverse commit):** `git revert <commit-sha>`

> **Warning — Commands That Discard or Rewrite Work:**
> - `git restore <file>` **permanently discards** uncommitted local changes in that file. Run `git diff <file>` first to be sure you do not need those edits.
> - `git commit --amend` rewrites your latest commit SHA. Only amend commits you have **not** already pushed to a shared branch.
> - `git reset --hard <ref>` destroys uncommitted working-tree and staged changes. Prefer `git stash push -m "backup"` before resetting.

## Optional History & Log Variants

```bash
git log --oneline --graph --decorate -n 20
git shortlog -sn
```
