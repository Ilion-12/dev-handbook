---
title: "Docker Workflow Cheatsheet"
description: "Build images, manage Docker Compose stacks, inspect running containers, and clean up safely without deleting needed volumes."
category: "Testing, Containers & CI/CD"
stage: "Explore Later"
order: 10
relatedLessons:
  - title: "6. Ship a Project: README, Previews & Launch Checks"
    href: "/start-here/ship-a-project"
keywords:
  - docker
  - container
  - compose
  - image
  - volume
---

# Docker Workflow Cheatsheet

Related lesson: [6. Ship a Project](/start-here/ship-a-project)

## Most Common Commands (Start Here)

| Command | What it does |
| :--- | :--- |
| `docker compose up -d --build` | Builds and starts your multi-service stack in the background. |
| `docker compose logs -f` | Follows live logs from all running Compose services. |
| `docker compose down` | Stops and removes containers while **keeping** database volumes intact. |
| `docker ps` | Lists currently running containers and their mapped ports. |

```bash
docker compose up -d --build
docker compose logs -f
docker compose down
```

## Single-Container Build & Run

```bash
docker build -t my-app:local .
docker run --rm -p 3000:3000 --env-file .env my-app:local
```

> **Warning — Destructive Docker Commands:**
> - `docker compose down -v` **deletes named volumes** (including local database data inside Docker). Use `docker compose down` without `-v` when you want to keep your local database.
> - `docker system prune -f` deletes all stopped containers, unused networks, and dangling images immediately without confirmation.

## Optional Variants: Debugging & Cleanup

```bash
docker ps -a
docker exec -it <container> sh
docker system prune -f
```
