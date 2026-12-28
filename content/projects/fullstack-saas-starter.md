---
title: "Project 12: Production Full-Stack SaaS Workspace Starter"
description: "Combine auth, multi-tenant PostgreSQL with Row Level Security, versioned SQL migrations, CI/CD checks, preview deploys, and observability into one clean architecture."
order: 12
stage: "Explore Later"
level: "Advanced"
stack: "Next.js / Astro + TypeScript + PostgreSQL/Supabase + GitHub Actions + Vercel"
duration: "12–20 hours"
difficulty: "Advanced"
diagramId: "supabase-arch"
keywords:
  - full-stack
  - saas
  - supabase
  - rls
  - postgres
  - cicd
  - vercel
  - observability
  - advanced project
---

## Prerequisites & What This Teaches

- **Prerequisites:** [Databases & RLS](/learn/databases-sql-and-rls), [DevOps & CI/CD](/learn/devops-docker-and-cicd), [Auth System](/projects/auth-system).
- **What you learn:** End-to-end production discipline — multi-tenant data isolation with PostgreSQL RLS, versioned migrations, automated PR checks, preview deployments, structured error logging, and rollback safety.

## Database Schema (Multi-Tenant with RLS)

```sql
CREATE TABLE workspaces (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  owner_id uuid NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE workspace_items (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  workspace_id uuid NOT NULL REFERENCES workspaces(id) ON DELETE CASCADE,
  title text NOT NULL,
  status text NOT NULL DEFAULT 'open',
  created_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE workspaces ENABLE ROW LEVEL SECURITY;
ALTER TABLE workspace_items ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Owner manages workspace"
ON workspaces FOR ALL
USING ((SELECT auth.uid()) = owner_id)
WITH CHECK ((SELECT auth.uid()) = owner_id);
```

## Starter Structure

```text
saas-starter/
├── .github/workflows/ci.yml   # Typecheck, unit tests, build on every PR
├── supabase/migrations/       # Versioned SQL migrations + RLS tests
├── src/
│   ├── domain/                # Pure business rules (100% unit-tested)
│   ├── server/                # Auth guard, DB queries, structured logger
│   └── app/                   # Accessible responsive pages + error boundaries
├── .env.example
└── README.md
```

## Milestones

1. **Milestone 1 — Migrations & RLS Verification:** Apply schema migrations locally and write an explicit test proving User A receives `0 rows` when querying User B's workspace.
2. **Milestone 2 — CI Pipeline & Preview Deploys:** Connect GitHub Actions (`check`, `test`, `build`) + Vercel Preview Deployments on every pull request.
3. **Milestone 3 — Observability & Launch Audit:** Add structured server error logging, custom `404`/`500` error pages, security headers (`CSP`, `HSTS`, `X-Content-Type-Options`), and run a Lighthouse accessibility & Core Web Vitals pass.

## Common Problems & Testing Checklist

- **Common problems:** Forgetting RLS `WITH CHECK` on `INSERT`/`UPDATE` policies; skipping index on `workspace_id` foreign keys; deploying schema changes without testing rollback.
- **Testing checklist:**
  - [ ] Cross-tenant access attempt returns `0 rows` / `403`.
  - [ ] CI blocks merging when any typecheck or unit test fails.
  - [ ] `.env.example` documents every required variable with placeholders only.

## Deployment & Stretch Goals

Deploy Preview first, verify auth + DB + headers on the preview URL, then promote to Production. Stretch goals: add background job queues for async emails/exports and audit logs for sensitive actions.
