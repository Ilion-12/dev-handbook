# Dev Handbook

**Live Site:** https://dev-handbook-tau.vercel.app

**Dev Handbook** is an open, static public website and Markdown knowledge base for self-taught developers, students building their first projects, and working developers looking for quick commands and checklists.

## Sections

- **Start Here (`/start-here`)** — Interactive starting-point chooser (`I've never coded`, `I can write a little code`, `I want to publish a project`) and an ordered learning path with standalone Python and JavaScript tracks.
- **Projects (`/projects`)** — Three complete, original projects with milestones, stretch tasks, README checklists, and runnable reference implementations under [`examples/`](examples/).
- **I'm Stuck (`/stuck`)** — Searchable beginner-language troubleshooting guides plus an **Interactive Debugging Exercise** with a simulated browser Console and Network panel (`/stuck/debugging-lab`).
- **Free Tools (`/free-tools`)** — Structured, verified directory of free tiers, open-source tools, no-key public APIs (including PSA PSGC), and student offers with independent URL-shareable filters ([`src/data/free-tools.ts`](src/data/free-tools.ts)).
- **Reference (`/reference`)** — Built directly from [`docs/*.md`](docs/) as the single source of truth, with copyable commands, safety warnings, and links back to related lessons.
- **AI for Developers (`/ai`)** — Copyable prompt patterns, a full worked debugging example, verification habits, and tool-selection guidance.

## Run Locally

Requires **Node.js 20+** (and Python 3 if running the Python project example).

```bash
npm install
npm run dev        # Start local Astro server (http://localhost:4321)
npm run check      # Type-check Astro & TypeScript
npm test           # Run unit tests (search index, projects, planner logic)
npm run build      # Build static site into dist/
npm run verify:links # Verify built routes, internal links, and search index
```

## Reference Guides (`docs/`)

All original Markdown paths in `docs/` are preserved as the single source of truth:

- [Git Essentials & Branching Cheatsheet](docs/git-cheatsheet.md)
- [GitHub CLI (`gh`) Daily Workflows](docs/github-cli-guide.md)
- [Windows PowerShell Developer Quick Reference](docs/powershell-reference.md)
- [GitHub-Flavored Markdown Reference](docs/markdown-reference.md)
- [TypeScript Practical Patterns](docs/typescript-patterns.md)
- [React & Next.js Engineering Checklist](docs/nextjs-checklist.md)
- [PostgreSQL & Supabase Quick Reference](docs/postgres-cheatsheet.md)
- [REST API Design Guide](docs/rest-api-design.md)
- [Web Security & HTTP Headers Checklist](docs/web-security-headers.md)
- [Docker Workflow Cheatsheet](docs/docker-cheatsheet.md)
- [Automated Testing Strategy](docs/testing-strategy.md)
- [GitHub Actions CI/CD Patterns](docs/github-actions-ci.md)
- [Conventional Commits & Semantic Versioning](docs/conventional-commits.md)
- [Pull Request & Code Review Checklist](docs/code-review-checklist.md)
- [Curriculum Notes & Source Comparison](docs/curriculum-notes.md)

## Adding a New Lesson or Guide

See [CONTRIBUTING.md](CONTRIBUTING.md) for the exact frontmatter schema and verification commands.

## License

MIT License — see [LICENSE](LICENSE).
