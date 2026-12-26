---
title: "Conventional Commits & Semantic Versioning"
description: "Clear commit prefixes and Semantic Versioning rules so your repository history stays readable."
category: "Documentation & Workflow"
stage: "Learn Next"
order: 13
relatedLessons:
  - title: "3. Git & GitHub: Commits, Pulls & Pull Requests"
    href: "/start-here/git-and-github"
keywords:
  - conventional commits
  - semver
  - commit message
  - versioning
  - git
---

# Conventional Commits & Semantic Versioning

Related lesson: [3. Git & GitHub](/start-here/git-and-github)

## Format

```text
<type>(optional-scope): <short imperative summary>
```

## Common Types

- `feat`: new user-facing capability (minor version bump)
- `fix`: bug fix (patch version bump)
- `docs`: documentation-only changes
- `refactor`: code restructuring with no behavior change
- `test`: adding or updating tests
- `chore`: tooling, dependencies, or maintenance tasks

## Breaking Changes

Add `!` after the type/scope (e.g., `feat!: drop Node 18 support`) or include a `BREAKING CHANGE:` footer to signal a major version bump.
