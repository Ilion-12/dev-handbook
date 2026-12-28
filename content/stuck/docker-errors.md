---
title: 'Docker Errors (Daemon Not Running, Port Allocated & Container Localhost)'
description: "Fix Docker daemon startup issues, port binding conflicts, container-to-container localhost mistakes, and lost database volumes."
order: 14
category: "DevOps & Containers"
errorPhrases:
  - "Cannot connect to the Docker daemon"
  - "port is already allocated"
  - "Bind for 0.0.0.0:5432 failed"
  - "ECONNREFUSED inside docker container"
  - "docker compose failed"
keywords:
  - docker
  - container
  - compose
  - daemon
  - port
  - volume
  - localhost
---

## Exact error & what it means

```text
Cannot connect to the Docker daemon at unix:///var/run/docker.sock. Is the docker daemon running?
# or: Bind for 0.0.0.0:3000 failed: port is already allocated
```

Docker containers run in isolated network namespaces — `localhost` inside Container A refers to **Container A itself**, not your laptop or Container B!

## First thing to check

Run `docker info` (or `docker ps`) in your terminal to confirm Docker Desktop / the Docker engine is actually running.

## Match what you see to what to check next

| What you see | What to check next |
| :--- | :--- |
| `Cannot connect to the Docker daemon` | Start **Docker Desktop** (Windows/macOS) or `sudo systemctl start docker` (Linux), wait until the engine icon says Running, then retry. |
| `port is already allocated` (`3000` or `5432`) | Another local server or container already holds that port. Check `docker ps` or map a different host port (`-p 5433:5432`). |
| App container cannot reach Postgres at `localhost:5432` | Inside Docker Compose, replace `localhost` with the **Compose service name** (e.g., `postgres://user:pass@db:5432/app`). |
| App inside container is running, but browser gets connection refused | Ensure your server binds to `0.0.0.0` (not `127.0.0.1`) inside the container, and publish the port with `-p 3000:3000`. |
| Local database became empty after restarting Compose | Never pass `-v` (`docker compose down -v`) unless you intentionally want to wipe persistent volumes. |

## Verify the fix

Run `docker compose up -d --build`, confirm containers show `Up` in `docker compose ps`, inspect startup logs via `docker compose logs --tail 30`, and test your endpoint from the host browser.

## Related problems

- ["localhost won't open"](/stuck/localhost-wont-open) · [Docker Workflow Cheatsheet](/reference/docker-cheatsheet) · [DevOps & Docker Lesson](/learn/devops-docker-and-cicd)
