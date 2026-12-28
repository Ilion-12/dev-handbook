---
title: "Backend Development: Node/Express, Python FastAPI, REST APIs, Auth & Security"
description: "Build reliable HTTP APIs, validate untrusted input, compare Sessions vs JWT authentication, and defend against common API vulnerabilities."
track: "Backend Development"
level: "Intermediate"
stage: "Learn Next"
order: 4
duration: "45 min"
prerequisites:
  - "Comfortable with JavaScript or Python functions and async code"
  - "Understands HTTP methods (GET/POST) and JSON"
diagramIds:
  - "client-server"
  - "http-cycle"
  - "rest-workflow"
  - "auth-compare"
  - "jwt-lifecycle"
nextLesson:
  title: "Databases: SQL Fundamentals, Joins, Indexing, Transactions & RLS"
  href: "/learn/databases-sql-and-rls"
relatedRefs:
  - title: "REST API Design Guide"
    href: "/reference/rest-api-design"
  - title: "Web Security & HTTP Headers Checklist"
    href: "/reference/web-security-headers"
  - title: "I'm Stuck: CORS & API Errors"
    href: "/stuck/cors-blocked"
keywords:
  - backend
  - nodejs
  - express
  - fastapi
  - python backend
  - rest api
  - authentication
  - authorization
  - sessions
  - jwt
  - validation
  - security
---

## What you will learn

- Design clean **REST API** endpoints with consistent status codes and JSON error envelopes.
- Validate untrusted client payloads on the server before touching a database.
- Distinguish **Authentication** (who are you?) from **Authorization** (are you allowed to access this record?), and choose between **HttpOnly sessions** and **JWTs**.

## Why this matters

Frontend validation is only for user convenience — anyone can send a raw `curl` or `fetch` request straight to your API. Your backend is the single security boundary that protects user data, database integrity, and secret API keys.

## Choosing a backend stack (pick ONE first)

- **JavaScript / TypeScript track:** **Node.js + Express** (or Fastify / Next.js Route Handlers) — share types between frontend and backend.
- **Python track:** **FastAPI** (or Django) — built-in Pydantic validation, automatic OpenAPI docs, great for AI/data backends.

## Practical code example: Validated REST endpoint with consistent error handling

**Node.js / Express (`server.mjs`):**

```javascript
import express from 'express';

const app = express();
app.use(express.json({ limit: '100kb' }));

const tasks = [];

app.post('/api/v1/tasks', (req, res) => {
  const title = typeof req.body?.title === 'string' ? req.body.title.trim() : '';
  const minutes = Number(req.body?.minutes);

  if (!title || title.length > 120) {
    return res.status(400).json({ error: 'title must be 1–120 characters.' });
  }
  if (!Number.isInteger(minutes) || minutes < 5 || minutes > 480) {
    return res.status(400).json({ error: 'minutes must be an integer between 5 and 480.' });
  }

  const created = { id: tasks.length + 1, title, minutes, done: false };
  tasks.push(created);
  return res.status(201).json(created);
});

app.use((err, _req, res, _next) => {
  console.error(err);
  res.status(500).json({ error: 'Internal server error' });
});

app.listen(3001, () => console.log('API listening on http://localhost:3001'));
```

**Python / FastAPI equivalent (`main.py`):**

```python
from fastapi import FastAPI
from pydantic import BaseModel, Field

app = FastAPI()

class TaskCreate(BaseModel):
    title: str = Field(min_length=1, max_length=120)
    minutes: int = Field(ge=5, le=480)

@app.post("/api/v1/tasks", status_code=201)
def create_task(payload: TaskCreate):
    return {"id": 1, "title": payload.title.strip(), "minutes": payload.minutes, "done": False}
```

## Step-by-step instructions to test your API locally

1. Start the server (`node server.mjs` or `uvicorn main:app --reload`).
2. Send a valid `POST` request from a second terminal:
   - **Windows PowerShell:**
     ```powershell
     Invoke-RestMethod -Method Post -Uri "http://localhost:3001/api/v1/tasks" `
       -ContentType "application/json" `
       -Body '{"title":"Practice REST APIs","minutes":30}'
     ```
   - **macOS / Linux Bash:**
     ```bash
     curl -i -X POST http://localhost:3001/api/v1/tasks \
       -H "Content-Type: application/json" \
       -d '{"title":"Practice REST APIs","minutes":30}'
     ```
3. Send an **invalid** payload (`{"title":"","minutes":-5}`) and confirm the server returns **`400 Bad Request`** (Express) or **`422 Unprocessable Entity`** (FastAPI) with a clear error message.

## Common mistakes

- **Skipping ownership checks (IDOR vulnerability):** Checking only "is the user logged in?" without checking `WHERE id = $1 AND user_id = $2` lets User A read or delete User B's records!
- **Leaking stack traces to clients in production:** Log full errors on the server, return a clean generic message (`500 Internal server error`) to the client.
- **Trusting a decoded JWT without verifying its signature:** Always verify signature, `exp`, and `iss`/`aud` with a battle-tested auth library on the server.

## Hands-on exercise

Add a `PATCH /api/v1/tasks/:id` endpoint that toggles `done`, returning `404 Not Found` if no task with that ID exists and `400 Bad Request` if `:id` is not a positive integer.

<details>
<summary>Hint</summary>

Parse `const id = Number(req.params.id);` and check `if (!Number.isInteger(id) || id <= 0) return res.status(400).json(...)`. Then search `tasks.find((t) => t.id === id)`.

</details>

<details>
<summary>Solution</summary>

```javascript
app.patch('/api/v1/tasks/:id', (req, res) => {
  const id = Number(req.params.id);
  if (!Number.isInteger(id) || id <= 0) {
    return res.status(400).json({ error: 'Invalid task id' });
  }
  const task = tasks.find((t) => t.id === id);
  if (!task) {
    return res.status(404).json({ error: 'Task not found' });
  }
  task.done = !task.done;
  return res.status(200).json(task);
});
```

**Expected output:** `200 OK` with `"done": true` on an existing task; `404 Not Found` on `/api/v1/tasks/999`.

</details>

## Knowledge check

1. What is the difference between `401 Unauthorized` and `403 Forbidden`? *(Answer: `401` means you are not authenticated / missing or expired credentials; `403` means the server knows who you are, but you do not have permission for this action.)*
2. Why should cookies holding session IDs set `HttpOnly` and `Secure`? *(Answer: `HttpOnly` blocks client-side JS from stealing the cookie during an XSS attack; `Secure` ensures it is only sent over HTTPS.)*
