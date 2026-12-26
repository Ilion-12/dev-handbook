---
title: '"Git push rejected" (non-fast-forward / authentication)'
description: "GitHub rejects your git push because remote commits exist, branch protection blocks main, or credentials expired."
order: 5
category: "Git & GitHub"
errorPhrases:
  - "Git push rejected"
  - "non-fast-forward"
  - "failed to push some refs"
  - "Updates were rejected because the remote contains work"
  - "Permission denied"
  - "403"
keywords:
  - git
  - push
  - pull
  - rebase
  - conflict
  - authentication
  - github
---

## Symptom

You run `git push` and GitHub refuses it with an error like:

- `! [rejected] main -> main (fetch first)` / `(non-fast-forward)`
- `remote: Permission to user/repo.git denied` / `HTTP 403`
- `remote: error: GH006: Protected branch update failed`

## First Check

**Do not run `git push --force` to make the error disappear** — force-pushing overwrites commits on GitHub. Read the exact reason inside parentheses at the end of the `! [rejected]` line first.

## Likely Causes

1. **Remote is ahead (`fetch first` / `non-fast-forward`):** Someone (or you via the GitHub web editor or a merged PR) added commits on GitHub that your local computer does not have yet.
2. **Wrong remote or expired login (`403` / `Permission denied`):** You cloned someone else's repo instead of your fork, or your GitHub credentials expired.
3. **Protected `main` branch (`GH006`):** The repository requires a pull request instead of direct pushes to `main`.

## How to Tell Them Apart & Fix Safely

### Case A: `(fetch first)` or `(non-fast-forward)`

Pull the remote changes cleanly onto your branch, resolve any conflict if prompted, then push again:

```bash
git pull --rebase origin main
git push origin main
```

### Case B: `Permission denied` or `403`

Check where `origin` points and verify your GitHub CLI login:

```bash
git remote -v
gh auth status
gh auth setup-git
```

### Case C: Protected branch (`main` requires a PR)

Move your commit onto a feature branch and open a pull request instead:

```bash
git switch -c feat/my-update
git push -u origin feat/my-update
gh pr create --fill
```

## How to Verify the Fix

Run `git status -sb` — it should show `## main...origin/main` (or your branch tracking `origin/<branch>`) with **no** `ahead` count remaining, and your latest commit appears on GitHub.
