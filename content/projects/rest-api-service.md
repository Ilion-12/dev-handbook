---
title: "Project 5: REST API Service (Tasks & Notes Backend)"
description: "Build a clean, validated REST API using Node.js/Express or Python FastAPI with pagination, structured errors, automated endpoint tests, and OpenAPI docs."
order: 5
stage: "Learn Next"
level: "Intermediate"
stack: "Node.js + Express (or Python FastAPI) + SQLite/PostgreSQL"
duration: "4–6 hours"
difficulty: "Intermediate"
diagramId: "rest-workflow"
keywords:
  - rest api
  - express
  - fastapi
  - backend
  - validation
  - pagination
  - intermediate project
---

## Prerequisites & What This Teaches

- **Prerequisites:** [Backend APIs & Auth](/learn/backend-apis-and-auth), [REST API Design Guide](/reference/rest-api-design).
- **What you learn:** Resource routing, strict request body validation, proper HTTP status codes (`200`, `201`, `204`, `400`, `404`), cursor/offset pagination, and integration testing HTTP routes.

## Database Schema

```sql
CREATE TABLE notes (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  title TEXT NOT NULL,
  body TEXT NOT NULL,
  tag TEXT NOT NULL DEFAULT 'general',
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);
```

## Starter Structure

```text
notes-api/
├── src/
│   ├── server.mjs      # HTTP server bootstrap & error middleware
│   ├── routes/notes.mjs # GET, POST, PATCH, DELETE handlers
│   ├── validators.mjs  # Pure input validation functions
│   └── db.mjs          # Parameterized SQL queries
├── tests/notes.test.mjs
└── .env.example
```

## Milestones

1. **Milestone 1 — Health & Read Endpoints:** Implement `GET /health` (`200`) and `GET /api/v1/notes?tag=sql&limit=20`.
2. **Milestone 2 — Validated Writes:** Implement `POST`, `PATCH /:id`, and `DELETE /:id` rejecting invalid fields with `400` and missing records with `404`.
3. **Milestone 3 — Automated Tests & Docs:** Write automated tests covering happy path + invalid payload + 404, and add a `README.md` with copyable `curl` and PowerShell `Invoke-RestMethod` examples.

## Common Problems & Testing Checklist

- **Common problems:** Returning `200 OK` on errors instead of `400`/`404`; forgetting `express.json()` middleware (`req.body` is `undefined`); interpolating SQL strings instead of parameterized queries.
- **Testing checklist:**
  - [ ] `POST` with empty title returns `400` and does not insert a row.
  - [ ] `GET /api/v1/notes/9999` returns `404` JSON error.
  - [ ] Central error handler hides stack traces when `NODE_ENV=production`.

## Deployment & Stretch Goals

Deploy to a container host or serverless functions, configure `DATABASE_URL` via environment variables (never hardcoded), and add **rate limiting** + **cursor pagination** (`?cursor=<id>`) as stretch goals.
