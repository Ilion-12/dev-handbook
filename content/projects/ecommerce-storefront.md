---
title: "Project 9: E-Commerce Storefront & Order Workflow"
description: "Architect a responsive storefront with product catalog, persistent cart, server-verified pricing, idempotent order creation, and webhook-driven payment status."
order: 9
stage: "Explore Later"
level: "Advanced"
stack: "Next.js / TypeScript + PostgreSQL + Stripe Test Mode"
duration: "10–15 hours"
difficulty: "Advanced"
diagramId: "three-tier"
keywords:
  - ecommerce
  - storefront
  - cart
  - checkout
  - webhooks
  - idempotency
  - advanced project
---

## Prerequisites & What This Teaches

- **Prerequisites:** [Inventory CRUD](/projects/inventory-crud-app), [Auth System](/projects/auth-system), [DevOps & CI/CD](/learn/devops-docker-and-cicd).
- **What you learn:** Never trusting client-sent prices, server-side total calculation in integer cents, idempotency keys to prevent double-charging, and verifying payment webhooks cryptographically.

## Database Schema

```sql
CREATE TABLE orders (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid,
  status text NOT NULL CHECK (status IN ('pending', 'paid', 'cancelled', 'refunded')),
  total_cents integer NOT NULL CHECK (total_cents >= 0),
  idempotency_key text UNIQUE,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE order_items (
  id bigserial PRIMARY KEY,
  order_id uuid NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
  product_id integer NOT NULL,
  quantity integer NOT NULL CHECK (quantity > 0),
  unit_price_cents integer NOT NULL
);
```

## Starter Structure

```text
storefront/
├── src/
│   ├── domain/cart.ts        # Pure subtotal, tax & discount calculations
│   ├── api/checkout.ts       # Looks up real DB prices; creates pending order
│   ├── api/webhooks.ts       # Verifies webhook signature; marks order 'paid'
│   └── components/           # Accessible catalog, cart drawer, checkout status
├── tests/cart.test.ts
└── .env.example
```

## Milestones

1. **Milestone 1 — Catalog & Cart:** Build filterable product grid, URL-shareable category filters, and cart drawer persisted locally.
2. **Milestone 2 — Server-Verified Checkout:** Client submits only `[{ productId, quantity }]` + `idempotencyKey`; server reads official `unit_price_cents` from PostgreSQL (never trusting prices from the browser!).
3. **Milestone 3 — Webhook Fulfillment:** Use payment sandbox/test mode, verify the raw request body signature, and update `orders.status = 'paid'` idempotently.

## Common Problems & Testing Checklist

- **Common problems:** Marking orders paid on client redirect (`/success`) instead of verified server webhook; floating-point rounding bugs (`19.99 * 3`); missing idempotency check when a user double-clicks Pay.
- **Testing checklist:**
  - [ ] Tampering with cart prices in browser DevTools does NOT change the server order total.
  - [ ] Replaying the same webhook event twice does not decrement inventory twice.

## Deployment & Stretch Goals

Deploy with separate **Test** keys on Preview and **Live** keys only on Production (stored strictly in server-side env vars). Stretch goals: promo code engine and order confirmation email via Mailpit locally.
