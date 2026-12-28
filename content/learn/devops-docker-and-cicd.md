---
title: "DevOps: Git Workflows, Linux, Docker, GitHub Actions CI/CD & Production Deployment"
description: "Package apps reproducibly with Docker, automate tests with GitHub Actions, manage environment variables safely, and deploy to Vercel or Cloudflare with monitoring."
track: "Development Operations"
level: "Intermediate"
stage: "Explore Later"
order: 6
duration: "40 min"
prerequisites:
  - "Completed 3. Git & GitHub and 6. Ship a Project"
diagramIds:
  - "git-branching"
  - "cicd-pipeline"
  - "docker-arch"
  - "deploy-workflow"
nextLesson:
  title: "Specialized Roadmaps (Mobile, Game, Security, AI, Cloud, Architecture)"
  href: "/learn/specialized-roadmaps"
relatedRefs:
  - title: "Docker Workflow Cheatsheet"
    href: "/reference/docker-cheatsheet"
  - title: "GitHub Actions CI/CD Patterns"
    href: "/reference/github-actions-ci"
  - title: "I'm Stuck: Docker Errors"
    href: "/stuck/docker-errors"
keywords:
  - devops
  - docker
  - cicd
  - github actions
  - linux
  - vercel
  - cloudflare
  - environment variables
  - logging
  - monitoring
  - deployment
---

## What you will learn

- Understand how **Linux environments**, **Docker containers**, and **CI/CD pipelines** eliminate "works on my machine" bugs.
- Write a minimal **GitHub Actions** workflow and a multi-stage **Dockerfile**.
- Choose cleanly between **Vercel**, **Cloudflare Pages/Workers**, and container hosting, and monitor production logs safely.

## Why this matters

Shipping code once is easy; shipping updates every week without breaking live users requires repeatable builds, automated checks on every PR, separated environment variables, and fast rollbacks.

## Practical code example: Minimal CI workflow + Production Dockerfile

**GitHub Actions (`.github/workflows/ci.yml`):**

```yaml
name: CI
on:
  pull_request:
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
      - run: npm run build
      - run: npm test
```

**Containerizing a Node.js API (`Dockerfile`):**

```dockerfile
FROM node:22-alpine
WORKDIR /app
COPY package*.json ./
RUN npm ci --omit=dev
COPY . .
USER node
EXPOSE 3000
CMD ["node", "server.mjs"]
```

## Step-by-step instructions (Linux & Docker basics)

1. **Remember Linux case sensitivity:** Production CI (`ubuntu-latest`), Docker containers, and Vercel all run Linux, where `Header.astro` and `header.astro` are **two different files**.
2. **Verify your container locally** (PowerShell or Bash):
   ```bash
   docker build -t my-api:local .
   docker run --rm -p 3000:3000 --env-file .env.local my-api:local
   ```
3. **Log structured context, never secrets:** Log request path, status code, latency (`durationMs`), and error message — never log `Authorization` headers, cookies, or API keys.

## Common mistakes

- **Running `docker compose down -v` casually:** The `-v` flag wipes named volumes, deleting your local database data! Use `docker compose down` without `-v`.
- **Committing `.env` into Docker images (`COPY . .` without `.dockerignore`):** Always add `.env`, `.env.local`, `node_modules`, and `.git` to `.dockerignore`.
- **Skipping preview deployments:** Always test a branch preview URL before merging to `main`.

## Hands-on exercise

Create a `.dockerignore` file for a Node.js project so secrets, local dependencies, and Git history are never baked into a container image.

<details>
<summary>Hint</summary>

Exclude `node_modules`, `.git`, `.env`, `.env.*`, and `dist` (except `!.env.example` if desired).

</details>

<details>
<summary>Solution</summary>

```text
node_modules
.git
.env
.env.*
!.env.example
dist
coverage
```

**Expected output:** `docker build` context size shrinks dramatically and zero local secrets are copied into the image.

</details>

## Knowledge check

1. Why does `.github/workflows/ci.yml` declare `permissions: contents: read`? *(Answer: Principle of least privilege — CI only needs read access to run tests, reducing blast radius if a dependency is compromised.)*
2. Why does the Dockerfile run `USER node` before `CMD`? *(Answer: Avoids running the application process as `root` inside the container.)*
