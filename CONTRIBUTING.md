# Contributing to Dev Handbook

Contributions that improve clarity, fix outdated commands, add troubleshooting phrases, or expand lessons are welcome.

## Content Locations

| Section | Directory | URL Pattern |
| :--- | :--- | :--- |
| Start Here lessons | `content/start-here/*.md` | `/start-here/<slug>` |
| Projects | `content/projects/*.md` | `/projects/<slug>` |
| I'm Stuck troubleshooting | `content/stuck/*.md` | `/stuck/<slug>` |
| AI for Developers | `content/ai/*.md` | `/ai/<slug>` |
| Free Developer Tools | `src/data/free-tools.ts` | `/free-tools` |
| Reference guides (source of truth) | `docs/*.md` | `/reference/<slug>` |

## How to Add a Start Here Lesson

1. Create a new Markdown file in `content/start-here/<your-slug>.md`.
2. Add the required frontmatter validated by `src/content.config.ts`:

```yaml
---
title: "8. Your Lesson Title"
description: "One clear sentence summarizing what the reader will build or learn."
order: 9
stage: "Learn Next" # Learn Now | Learn Next | Explore Later
track: "core"       # core | python | javascript | web
duration: "25 min"
goal: "Concrete outcome the learner achieves by the end."
prerequisites:
  - "Previous lesson or tool"
keywords:
  - topic-one
  - topic-two
---
```

3. Include one small example, a task for the reader, a collapsible `<details>` **Hint** before the **Solution**, an **Expected Result**, and links to primary docs.
4. Run verification before opening a pull request:

```bash
npm run check
npm test
npm run build
npm run verify:links
```
