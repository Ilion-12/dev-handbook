# Docker Workflow Cheatsheet

## Build & Run

```bash
docker build -t my-app:local .
docker run --rm -p 3000:3000 --env-file .env my-app:local
```

## Docker Compose

```bash
docker compose up -d --build
docker compose logs -f
docker compose down -v
```

## Inspection & Cleanup

```bash
docker ps -a
docker exec -it <container> sh
docker system prune -f
```
