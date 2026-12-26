---
title: "GitHub-Flavored Markdown Reference"
description: "Quick syntax reference for GFM task lists, tables, callout alerts, fenced code blocks, and Mermaid diagrams."
category: "Documentation & Workflow"
stage: "Learn Now"
order: 4
relatedLessons:
  - title: "6. Ship a Project: README, Previews & Launch Checks"
    href: "/start-here/ship-a-project"
keywords:
  - markdown
  - gfm
  - readme
  - mermaid
  - alerts
  - tables
---

# GitHub-Flavored Markdown Reference

Related lesson: [6. Ship a Project: README & Launch Checks](/start-here/ship-a-project)

## Task Lists

```markdown
- [x] Initialize project
- [ ] Add automated tests
- [ ] Tag v1.0.0 release
```

## Callout Alerts

```markdown
> [!NOTE]
> Useful context that helps readers understand a decision.

> [!WARNING]
> Important caveat or breaking behavior to watch out for.
```

## Mermaid Flowcharts

```mermaid
flowchart LR
    A[Feature Branch] --> B[Pull Request]
    B --> C[CI Checks]
    C --> D[Merge to main]
```
