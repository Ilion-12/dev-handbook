---
title: "Pull Request & Code Review Checklist"
description: "Structured checklist for authors and reviewers — works equally well for human PRs and AI-assisted diffs."
category: "Documentation & Workflow"
stage: "Learn Next"
order: 14
relatedLessons:
  - title: "3. Git & GitHub: Commits, Pulls & Pull Requests"
    href: "/start-here/git-and-github"
  - title: "AI for Developers: Verification & Tools"
    href: "/ai/verification-and-tools"
keywords:
  - code review
  - pull request
  - pr
  - checklist
  - diff
  - ai review
---

# Pull Request & Code Review Checklist

Related lessons: [3. Git & GitHub](/start-here/git-and-github) · [AI Verification & Tools](/ai/verification-and-tools)

## Before Opening a PR

- Keep changes focused on a single concern.
- Run local type-checks, unit tests, and the production build.
- Write a clear summary explaining *why* the change is needed and how you verified it.

## During Review (Human or AI-Assisted Diffs)

- **Correctness:** Are edge cases, empty inputs, and error paths handled?
- **Security:** Is untrusted input validated, secrets kept out of commits, and authorization enforced?
- **Readability:** Are names clear and abstractions justified?
- **Tests:** Do tests cover the new behavior and potential regressions?
