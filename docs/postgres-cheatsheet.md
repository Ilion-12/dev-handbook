---
title: "PostgreSQL & Supabase Quick Reference"
description: "Query plans with EXPLAIN ANALYZE, indexing essentials, Row-Level Security policies, and safe schema migration habits."
category: "Data & Backend"
stage: "Explore Later"
order: 7
relatedLessons:
  - title: "7. Explore Later: TypeScript, Frameworks, SQL & Backends"
    href: "/start-here/next-steps-stack"
keywords:
  - postgres
  - postgresql
  - sql
  - supabase
  - rls
  - index
  - explain
---

# PostgreSQL & Supabase Quick Reference

Related lesson: [7. Explore Later: TypeScript, Frameworks, SQL & Backends](/start-here/next-steps-stack)

## Query Inspection

```sql
EXPLAIN (ANALYZE, BUFFERS)
SELECT id, created_at
FROM orders
WHERE user_id = $1
ORDER BY created_at DESC
LIMIT 20;
```

> **Caution (`EXPLAIN ANALYZE` on writes):** `EXPLAIN ANALYZE` **actually executes** the query! Never run `EXPLAIN ANALYZE` on an `UPDATE` or `DELETE` in production unless wrapped inside `BEGIN; ... ROLLBACK;`.

## Indexing Essentials

- Add B-tree indexes on frequently filtered foreign keys and sort columns.
- Use partial indexes when queries consistently target a small subset of rows (e.g. `WHERE archived_at IS NULL`).

## Row-Level Security (RLS)

```sql
ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can read own profile"
ON profiles FOR SELECT
USING (auth.uid() = id);
```

> **Warning (Destructive SQL):** Commands like `DROP TABLE`, `TRUNCATE`, or `DELETE` without a `WHERE` clause permanently delete data. Always test migrations on a local or staging database first and back up production before schema changes.
