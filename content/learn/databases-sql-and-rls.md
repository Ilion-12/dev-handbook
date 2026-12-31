---
title: "Databases: SQL, Postgres vs MySQL vs MongoDB, Joins, Indexes, Transactions & RLS"
description: "Model relational tables with foreign keys, write safe parameterized SQL, speed up queries with indexes, wrap atomic writes in transactions, and enforce Supabase Row Level Security."
track: "Databases"
level: "Intermediate"
stage: "Learn Next"
order: 5
duration: "45 min"
prerequisites:
  - "Basic backend & JSON knowledge"
diagramIds:
  - "sql-joins"
  - "supabase-arch"
nextLesson:
  title: "DevOps: Linux, Docker, GitHub Actions CI/CD & Production Deployments"
  href: "/learn/devops-docker-and-cicd"
relatedRefs:
  - title: "PostgreSQL & Supabase Quick Reference"
    href: "/reference/postgres-cheatsheet"
  - title: "Interactive Lab: SQL LEFT JOIN Dropped Rows"
    href: "/stuck/debugging-lab?lab=sql-left-join-dropped-rows"
  - title: "I'm Stuck: Database & SQL Errors"
    href: "/stuck/database-and-sql-errors"
  - title: "I'm Stuck: Supabase Errors"
    href: "/stuck/supabase-errors"
keywords:
  - sql
  - postgresql
  - mysql
  - mongodb
  - supabase
  - joins
  - indexing
  - transactions
  - rls
  - row level security
  - migrations
---

## What you will learn

- Choose cleanly between **PostgreSQL**, **MySQL**, **SQLite**, and **MongoDB**.
- Design tables with **primary keys**, **foreign keys**, and **indexes**.
- Write `JOIN` queries, atomic **transactions**, **schema migrations**, and **Row Level Security (RLS)** policies.

## Why this matters

Application bugs are annoying; corrupted or leaked database rows can permanently break a product. Putting constraints, indexes, transactions, and RLS inside the database turns your database into a reliable safety net.

## Run a tiny SQL join in 15 seconds (zero server setup)

Before setting up PostgreSQL, save these 10 lines as `sql_demo.py` and run `python sql_demo.py` (works identically in PowerShell and Bash using Python's built-in `sqlite3`):

```python
import sqlite3

db = sqlite3.connect(":memory:")
db.executescript("""
  CREATE TABLE users (id INT, name TEXT);
  CREATE TABLE expenses (user_id INT, amount INT);
  INSERT INTO users VALUES (1, 'Maya'), (2, 'Liam');
  INSERT INTO expenses VALUES (1, 650), (1, 400);
""")
rows = db.execute("""
  SELECT u.name, COUNT(e.amount)
  FROM users u
  LEFT JOIN expenses e ON e.user_id = u.id
  GROUP BY u.id, u.name
  ORDER BY u.id
""").fetchall()
print(rows)
```

**Expected output:**

```text
[('Maya', 2), ('Liam', 0)]
```

| `u.name` | `COUNT(e.amount)` | Why |
| :--- | :--- | :--- |
| Maya | `2` | Matched 2 expense rows (`650`, `400`). |
| Liam | `0` | `LEFT JOIN` kept Liam even with zero expenses; `COUNT(e.amount)` ignores `NULL`. |

## Database choices compared

| Database | Model | Best Fit |
| :--- | :--- | :--- |
| **PostgreSQL** *(recommended default)* | Relational SQL + JSONB | Almost any web app, SaaS, analytics, and Supabase projects. |
| **SQLite / PGlite** | Local embedded SQL | CLI tools, prototypes, local testing with zero server setup. |
| **MySQL** | Relational SQL | Legacy LAMP/PHP stacks and high-read web workloads. |
| **MongoDB** | Document (JSON/BSON) | Flexible, rapidly changing nested document schemas where joins are rare. |

## Practical code example: Relational schema, index, migration, transaction & RLS

```sql
-- Migration 001: Users + Expenses with foreign key & index
CREATE TABLE users (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  email text NOT NULL UNIQUE,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE expenses (
  id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  user_id uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  category text NOT NULL,
  amount_cents integer NOT NULL CHECK (amount_cents > 0),
  created_at timestamptz NOT NULL DEFAULT now()
);

-- Speeds up "show my latest expenses" queries
CREATE INDEX idx_expenses_user_created ON expenses (user_id, created_at DESC);

-- Atomic transfer / batch write using a Transaction
BEGIN;
INSERT INTO expenses (user_id, category, amount_cents)
VALUES ($1, 'Food', 650);
COMMIT;

-- Row Level Security (Supabase / Postgres multi-tenant protection)
ALTER TABLE expenses ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users read only their own expenses"
ON expenses FOR SELECT
USING ((SELECT auth.uid()) = user_id);
```

## Step-by-step instructions (practice locally with zero account)

1. Run SQLite directly from Python (already installed on your computer — works in PowerShell and Bash):
   ```bash
   python -c "import sqlite3; db=sqlite3.connect(':memory:'); db.execute('CREATE TABLE items(id INT, name TEXT)'); db.execute('INSERT INTO items VALUES (1, \"SQLite works!\")'); print(db.execute('SELECT * FROM items').fetchall())"
   ```
2. **Expected output:** `[(1, 'SQLite works!')]`
3. When you want full PostgreSQL syntax locally with zero install, try **PGlite** from our [Free Tools Directory](/free-tools#pglite).

## Common mistakes

- **Building SQL with string concatenation (`"SELECT * FROM users WHERE email = '" + email + "'"`):** Opens catastrophic **SQL Injection** vulnerabilities! Always use parameterized placeholders (`$1`, `?`).
- **Storing money as `FLOAT`:** Use integer cents (`amount_cents`) or `NUMERIC(10, 2)` so rounding errors never creep in.
- **Enabling RLS on a Supabase table without creating any policy:** Default-deny means every query returns `0 rows` silently until you add a `SELECT` / `INSERT` policy!
- **Filtering a `LEFT JOIN` right-side column inside `WHERE`:** Writing `WHERE sub.status = 'graded'` turns your `LEFT JOIN` into an `INNER JOIN` and drops unmatched rows! Put that filter inside the `ON` clause instead — practice this in the [SQL LEFT JOIN Debugging Lab](/stuck/debugging-lab?lab=sql-left-join-dropped-rows).

## Hands-on exercise

Write a `LEFT JOIN` query that lists every user's `email` alongside their `COUNT(expenses.id)` as `expense_count`, including users who have **zero** expenses so far.

> **Interactive Practice:** Also try the 8-minute [Debugging Lab — SQL: Why Did My Query Drop Rows?](/stuck/debugging-lab?lab=sql-left-join-dropped-rows) to inspect a broken `LEFT JOIN` + `WHERE` query and compare the fixed output live.

<details>
<summary>Hint</summary>

Start from `users u LEFT JOIN expenses e ON e.user_id = u.id` and group by `u.id, u.email`. Count `e.id` (not `*`), because `COUNT(*)` counts the `NULL` row as `1`!

</details>

<details>
<summary>Solution</summary>

```sql
SELECT
  u.email,
  COUNT(e.id) AS expense_count
FROM users u
LEFT JOIN expenses e ON e.user_id = u.id
GROUP BY u.id, u.email
ORDER BY expense_count DESC;
```

**Expected output:** Every user appears in the result; users with no expenses show `expense_count = 0`.

</details>

## Knowledge check

1. Why do we use `COUNT(e.id)` instead of `COUNT(*)` in a `LEFT JOIN`? *(Answer: `COUNT(e.id)` ignores `NULL` values on unmatched right-hand rows, returning `0` instead of `1`.)*
2. What does a database **transaction** (`BEGIN ... COMMIT / ROLLBACK`) guarantee? *(Answer: Atomicity — either every statement in the transaction succeeds together, or all changes roll back cleanly if any step fails.)*
