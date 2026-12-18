# GitHub Actions CI/CD Patterns

## Minimal Node.js PR Workflow

```yaml
name: CI
on:
  pull_request:
  push:
    branches: [main]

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
      - run: npm run lint
      - run: npm test
```

## Good Practices

- Pin third-party actions to major versions or commit SHAs.
- Use least-privilege `permissions` blocks (e.g., `contents: read`).
- Cancel redundant in-progress runs on PR updates with `concurrency`.
