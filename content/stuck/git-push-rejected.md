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

## First check: read the reason in parentheses — do not force-push

**Do not run `git push --force` to silence the error** — force-pushing overwrites commits on GitHub. Look at the exact message at the end of the `! [rejected]` line first.

## Match what you see to what to check next

| What you see | What to check next |
| :--- | :--- |
| `(fetch first)` or `(non-fast-forward)` | GitHub has commits your computer does not have yet. Pull first with `git pull --rebase origin main`, then push. |
| `Permission denied` or `HTTP 403` | Check `git remote -v` (confirm you own the repo or fork) and refresh login with `gh auth status` / `gh auth setup-git`. |
| `GH006: Protected branch update failed` | `main` requires a pull request. Move your commit onto a feature branch and open a PR instead. |

## Safe fix commands

**Case A — Remote is ahead (`fetch first` / `non-fast-forward`):**

```bash
git pull --rebase origin main
git push origin main
```

**Case B — Authentication or wrong remote (`403` / `Permission denied`):**

```bash
git remote -v
gh auth status
gh auth setup-git
```

**Case C — Protected `main` branch (`GH006`):**

```bash
git switch -c feat/my-update
git push -u origin feat/my-update
gh pr create --fill
```

## Verify the fix

Run `git status -sb`. Confirm it shows `## main...origin/main` (or your branch tracking `origin/<branch>`) with **no** `ahead` count remaining, and check your commit on GitHub.
