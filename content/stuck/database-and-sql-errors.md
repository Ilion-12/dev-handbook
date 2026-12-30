---
title: 'Database & SQL Errors (ECONNREFUSED, relation does not exist, SSL)'
description: "Fix PostgreSQL/MySQL connection refused errors, missing tables after migrations, SSL rejections, and SQL syntax or GROUP BY errors."
order: 10
category: "Databases & SQL"
errorPhrases:
  - "ECONNREFUSED 127.0.0.1:5432"
  - "relation does not exist"
  - "password authentication failed"
  - "no pg_hba.conf entry"
  - "SSL connection is required"
  - "must appear in the GROUP BY clause"
  - "violates foreign key constraint"
keywords:
  - postgres
  - postgresql
  - mysql
  - sql
  - database
  - connection refused
  - ssl
  - migration
  - group by
---

## Exact error & what it means

```text
error: relation "expenses" does not exist
# or: Error: connect ECONNREFUSED 127.0.0.1:5432
```

Your app either cannot reach the database server (wrong host/port/SSL or server stopped), or it connected to a database where your schema migrations have not been applied yet.

## First thing to check

Verify two things before editing code:
1. Is `DATABASE_URL` actually loaded (print **only** the host/port/db name, NEVER the password)?
2. Is the database service running (`docker ps` or Supabase dashboard status)?

## Match what you see to what to check next

| What you see | What to check next |
| :--- | :--- |
| `ECONNREFUSED 127.0.0.1:5432` | Local Postgres/Docker container is not running, or `DATABASE_URL` defaulted to `localhost` because `.env` wasn't loaded. |
| `relation "tasks" does not exist` | You connected to the wrong database/schema, forgot to run migrations, or quoted uppercase table names (`"Tasks"` vs `tasks`). |
| `SSL connection is required` / `no pg_hba.conf entry` | Hosted Postgres (Neon, Supabase, RDS) requires TLS — append `?sslmode=require` to `DATABASE_URL`. |
| `column "u.email" must appear in the GROUP BY clause` | Every non-aggregated column in `SELECT` must be listed in `GROUP BY`. |
| `violates foreign key constraint` | You inserted a child row pointing to a parent `id` that does not exist yet (or tried deleting a parent still referenced by children). |

## Step-by-step diagnosis

```bash
# Check which tables actually exist in your Postgres database
psql "$DATABASE_URL" -c "\dt"
```

In Node/Python apps, validate `DATABASE_URL` at startup so missing env vars fail fast with a clear error instead of falling back silently to `127.0.0.1:5432`.

## Verify the fix

Run your schema migration, execute a simple `SELECT 1;` connectivity check, and run an integration test that inserts and reads back one test row.

## Related problems

- [Interactive Lab: SQL — Why Did My Query Drop Rows?](/stuck/debugging-lab?lab=sql-left-join-dropped-rows) · [Supabase Errors (RLS, Empty Results, Paused DB)](/stuck/supabase-errors) · [Databases & SQL Guide](/learn/databases-sql-and-rls)
