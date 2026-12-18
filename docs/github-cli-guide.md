# GitHub CLI (`gh`) Daily Workflows

## Authentication & Setup

```bash
gh auth login
gh auth status
gh auth setup-git
```

## Pull Requests

```bash
gh pr create --fill
gh pr list
gh pr checkout <number>
gh pr view --web
gh pr merge <number> --squash --delete-branch
```

## Issues & Actions

```bash
gh issue create --title "Bug: ..." --body "Steps to reproduce..."
gh issue list --state open
gh run list
gh run watch
```
