# PostgreSQL & Supabase Quick Reference

## Query Inspection

```sql
EXPLAIN (ANALYZE, BUFFERS)
SELECT id, created_at
FROM orders
WHERE user_id = $1
ORDER BY created_at DESC
LIMIT 20;
```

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
