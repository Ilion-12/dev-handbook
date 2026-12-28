---
title: "Project 7: Full-Stack CRUD Inventory Manager"
description: "Build a multi-table inventory tracker with PostgreSQL foreign keys, atomic stock-adjustment transactions, search/filter UI, and low-stock alerts."
order: 7
stage: "Learn Next"
level: "Intermediate"
stack: "Next.js / Express + PostgreSQL (or Supabase Free) + TypeScript"
duration: "6–8 hours"
difficulty: "Intermediate"
diagramId: "sql-joins"
keywords:
  - crud
  - inventory
  - postgres
  - sql
  - transactions
  - full-stack
  - intermediate project
---

## Prerequisites & What This Teaches

- **Prerequisites:** [Databases & SQL](/learn/databases-sql-and-rls), [Backend APIs & Auth](/learn/backend-apis-and-auth).
- **What you learn:** Relational foreign keys (`categories` ↔ `products` ↔ `stock_movements`), atomic SQL transactions so stock never goes negative under concurrent edits, optimistic UI feedback, and migration files.

## Database Schema

```sql
CREATE TABLE categories (
  id serial PRIMARY KEY,
  name text NOT NULL UNIQUE
);

CREATE TABLE products (
  id serial PRIMARY KEY,
  sku text NOT NULL UNIQUE,
  name text NOT NULL,
  category_id integer NOT NULL REFERENCES categories(id),
  quantity integer NOT NULL DEFAULT 0 CHECK (quantity >= 0),
  reorder_level integer NOT NULL DEFAULT 5,
  unit_price_cents integer NOT NULL CHECK (unit_price_cents >= 0)
);

CREATE TABLE stock_movements (
  id bigserial PRIMARY KEY,
  product_id integer NOT NULL REFERENCES products(id) ON DELETE CASCADE,
  delta integer NOT NULL,
  reason text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);
```

## Starter Structure

```text
inventory-app/
├── migrations/001_init.sql
├── src/
│   ├── db/inventory.ts   # Parameterized queries + adjustStock() transaction
│   ├── api/products.ts   # CRUD + stock movement endpoints
│   └── ui/               # Searchable table, low-stock badge, adjust modal
├── tests/inventory.test.ts
└── .env.example
```

## Milestones

1. **Milestone 1 — Schema & Seed Data:** Run `001_init.sql` locally (Postgres or PGlite) and seed 3 categories + 10 sample items.
2. **Milestone 2 — Atomic Stock Adjustments:** Wrap `UPDATE products SET quantity = quantity + $1` and `INSERT INTO stock_movements` inside `BEGIN ... COMMIT` so a `CHECK (quantity >= 0)` failure rolls back both cleanly.
3. **Milestone 3 — Searchable Dashboard:** Render items with category `JOIN`, highlight items where `quantity <= reorder_level`, and show movement history per item.

## Common Problems & Testing Checklist

- **Common problems:** Computing new quantity in JavaScript (`read -> subtract -> write`) instead of an atomic SQL `UPDATE ... SET quantity = quantity - $1 WHERE id = $2 AND quantity >= $1`; forgetting indexes on `product_id`.
- **Testing checklist:**
  - [ ] Attempting to remove more stock than available fails cleanly (`400`) and leaves `quantity` unchanged.
  - [ ] Every stock change creates a matching audit row in `stock_movements`.

## Deployment & Stretch Goals

Deploy frontend/API to Vercel + database to Supabase Free or Neon Free. Stretch goals: CSV export of low-stock items, barcode/SKU quick-search shortcut, and role-based write permissions.
