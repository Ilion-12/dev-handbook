---
title: 'Supabase Errors (RLS Policy Violation, Empty Array [] & Paused DB)'
description: "Fix Row Level Security violations, silent empty SELECT results when RLS has no policy, invalid publishable/secret keys, and paused free projects."
order: 13
category: "Databases & SQL"
errorPhrases:
  - "new row violates row-level security policy"
  - "supabase returns empty array"
  - "Invalid API key"
  - "JWT expired"
  - "project is paused"
  - "permission denied for table"
keywords:
  - supabase
  - rls
  - row level security
  - postgres
  - auth
  - paused project
  - api key
---

## Exact error & what it means

```text
PostgrestError: new row violates row-level security policy for table "expenses"
# or: data is [] with error: null even though rows exist in Table Editor!
```

When **Row Level Security (RLS)** is enabled on a PostgreSQL table, Supabase switches to **default-deny**: every `SELECT`, `INSERT`, `UPDATE`, and `DELETE` is blocked unless an explicit policy matches the current `auth.uid()`.

## First thing to check

1. Check the **Supabase Dashboard** — free-tier projects pause automatically after **7 days of inactivity** (click **Restore project** if paused).
2. Confirm whether `auth.getUser()` actually has a logged-in session before running the query!

## Match what you see to what to check next

| What you see | What to check next |
| :--- | :--- |
| `SELECT` returns `[]` (`error: null`) even though rows exist | RLS is enabled without a matching `FOR SELECT` policy, OR `auth.uid()` is `NULL` because the user is not signed in. |
| `new row violates row-level security policy` on `INSERT` | Add a `FOR INSERT` policy with `WITH CHECK ((SELECT auth.uid()) = user_id)` AND make sure your inserted row sets `user_id` to the logged-in user's ID. |
| `Invalid API key` or `401` | Confirm `PUBLIC_SUPABASE_URL` and `PUBLIC_SUPABASE_PUBLISHABLE_KEY` match the same project (and never put the secret/service-role key in browser code!). |
| Works in SQL Editor, fails in app | The Supabase SQL Editor runs as `postgres` (bypasses RLS). Test with a real signed-in user JWT to verify policies accurately. |

## Correct RLS policy pattern

```sql
ALTER TABLE expenses ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users read own expenses"
ON expenses FOR SELECT
USING ((SELECT auth.uid()) = user_id);

CREATE POLICY "Users insert own expenses"
ON expenses FOR INSERT
WITH CHECK ((SELECT auth.uid()) = user_id);
```

## Verify the fix

Sign in as **User A**, insert a row, and confirm User A reads it back (`1 row`). Sign in as **User B** in a private window and verify User B reads `0 rows` for User A's data.

## Related problems

- [Database & SQL Errors](/stuck/database-and-sql-errors) · [Databases & RLS Guide](/learn/databases-sql-and-rls)
