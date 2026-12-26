---
title: "GitHub CLI (gh) Daily Workflows"
description: "Authenticate GitHub CLI, create and merge pull requests, manage issues, and watch GitHub Actions from your terminal."
category: "CLI & Version Control"
stage: "Learn Now"
order: 2
relatedLessons:
  - title: "3. Git & GitHub: Commits, Pulls & Pull Requests"
    href: "/start-here/git-and-github"
  - title: "6. Ship a Project"
    href: "/start-here/ship-a-project"
keywords:
  - gh
  - github cli
  - pull request
  - pr
  - issue
  - actions
---

# GitHub CLI (`gh`) Daily Workflows

Related lessons: [3. Git & GitHub](/start-here/git-and-github) · [6. Ship a Project](/start-here/ship-a-project)

## Most Common Commands (Start Here)

| Command | What it does |
| :--- | :--- |
| `gh pr create --fill` | Opens a pull request from your current branch using your commit messages. |
| `gh pr list` | Lists open pull requests in the current repository. |
| `gh pr view --web` | Opens the current branch's pull request in your browser. |
| `gh auth status` | Checks which GitHub account and permissions `gh` is currently using. |

Copyable everyday PR command:

```bash
gh pr create --fill
gh pr view --web
```

## First-Time Authentication

```bash
gh auth login
gh auth setup-git
```

## Reviewing & Merging Pull Requests

```bash
gh pr checkout <number>
gh pr diff <number>
gh pr checks <number>
gh pr merge <number> --squash --delete-branch
```

> **Caution (`gh pr merge --delete-branch`):** Merging updates the target branch on GitHub immediately and deletes the remote feature branch. Check `gh pr diff <number>` and verify CI checks pass (`gh pr checks <number>`) before merging.

## Optional Variants: Issues & Actions

```bash
gh issue create --title "Bug: ..." --body "Steps to reproduce..."
gh issue list --state open
gh run list
gh run watch
```
