# Git Essentials & Branching Cheatsheet

## Everyday Workflow

```bash
git status -sb
git switch -c feat/my-feature
git add -p
git commit -m "feat: add feature"
git push -u origin HEAD
```

## Syncing with Main

```bash
git fetch origin
git rebase origin/main
```

## Undoing Safely

- Unstage a file: `git restore --staged <file>`
- Discard working tree changes: `git restore <file>`
- Amend the last commit message: `git commit --amend`
- Revert a pushed commit cleanly: `git revert <commit-sha>`

## Useful Log Inspection

```bash
git log --oneline --graph --decorate -n 20
git shortlog -sn
```
