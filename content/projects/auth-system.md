---
title: "Project 6: Authentication & Authorization System"
description: "Implement secure signup, password hashing, HttpOnly session cookies or short-lived JWTs, protected routes, and role-based access control."
order: 6
stage: "Learn Next"
level: "Intermediate"
stack: "Node.js / TypeScript (or Python) + PostgreSQL + Argon2/bcrypt"
duration: "5–8 hours"
difficulty: "Intermediate"
diagramId: "auth-compare"
keywords:
  - authentication
  - authorization
  - sessions
  - jwt
  - bcrypt
  - argon2
  - rbac
  - security
  - intermediate project
---

## Prerequisites & What This Teaches

- **Prerequisites:** [Backend APIs & Auth](/learn/backend-apis-and-auth), [Databases & SQL](/learn/databases-sql-and-rls).
- **What you learn:** Salted password hashing (never plaintext!), `HttpOnly; Secure; SameSite=Lax` cookies, session revocation, ownership checks (`403` vs `401`), and login rate limiting.

## Database Schema

```sql
CREATE TABLE users (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  email text NOT NULL UNIQUE,
  password_hash text NOT NULL,
  role text NOT NULL DEFAULT 'member' CHECK (role IN ('member', 'admin')),
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE sessions (
  id text PRIMARY KEY,
  user_id uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  expires_at timestamptz NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX idx_sessions_user ON sessions (user_id);
```

## Starter Structure

```text
auth-service/
├── src/
│   ├── password.ts      # Argon2/scrypt hash & constant-time verify
│   ├── sessions.ts      # Create, verify, revoke session tokens
│   ├── middleware.ts    # requireAuth() and requireRole('admin')
│   └── routes/auth.ts   # /signup, /login, /logout, /me
├── tests/auth.test.ts
└── .env.example
```

## Milestones

1. **Milestone 1 — Signup & Login:** Normalize email (`.trim().toLowerCase()`), hash passwords with Argon2id or `crypto.scrypt`, and return generic `"Invalid email or password"` on login failure (prevents account enumeration).
2. **Milestone 2 — Sessions & Logout:** Generate 32-byte random tokens (`crypto.randomBytes(32)`), store a SHA-256 hash of the token in `sessions`, set an `HttpOnly` cookie, and delete the row on `/logout`.
3. **Milestone 3 — Authorization Middleware:** Protect `/api/me` (`401` when logged out) and `/api/admin/*` (`403` when logged in as `'member'`).

## Common Problems & Testing Checklist

- **Common problems:** Storing raw JWTs/sessions in `localStorage` where XSS can read them; leaking `password_hash` in JSON responses; omitting `SameSite` cookie attributes.
- **Testing checklist:**
  - [ ] Password hash in DB never equals plaintext input.
  - [ ] Expired or revoked session returns `401 Unauthorized`.
  - [ ] Non-admin hitting `/api/admin` receives `403 Forbidden`.
  - [ ] `GET /api/me` never includes `password_hash`.

## Deployment & Stretch Goals

Require HTTPS (`Secure` cookies), rotate signing secrets via environment variables, and add **email verification tokens** or **GitHub OAuth** as a stretch goal.
