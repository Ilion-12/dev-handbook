---
title: "GitHub Actions CI/CD Patterns"
description: "Minimal Node.js and Python CI workflow patterns for pull requests with caching and least-privilege permissions."
category: "Testing, Containers & CI/CD"
stage: "Learn Next"
order: 12
relatedLessons:
  - title: "3. Git & GitHub: Commits, Pulls & Pull Requests"
    href: "/start-here/git-and-github"
  - title: "6. Ship a Project: README, Previews & Launch Checks"
    href: "/start-here/ship-a-project"
keywords:
  - github actions
  - ci
  - cd
  - workflow
  - yaml
  - automation
---

# GitHub Actions CI/CD Patterns

Related lessons: [3. Git & GitHub](/start-here/git-and-github) · [6. Ship a Project](/start-here/ship-a-project)

## Minimal Node.js PR Workflow

```yaml
name: CI
on:
  pull_request:
  push:
    branches: [main]

permissions:
  contents: read

jobs:
  verify:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
        with:
          node-version: 22
          cache: npm
      - run: npm ci
      - run: npm run check
      - run: npm test
      - run: npm run build
```

## Good Practices

- Pin third-party actions to major versions or commit SHAs.
- Use least-privilege `permissions` blocks (e.g., `contents: read`).
- Cancel redundant in-progress runs on PR updates with `concurrency`.
- Keep secrets in **Repository Settings → Secrets and variables → Actions**, never hardcoded in YAML.
