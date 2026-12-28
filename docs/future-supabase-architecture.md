---
title: "Future Backend & Supabase Synchronization Architecture"
description: "How Dev Handbook's browser-first LearningStorageAdapter is designed to plug into optional Supabase auth and Row Level Security without rewriting UI components."
category: "About & Maintainer Notes"
stage: "Explore Later"
order: 98
relatedLessons:
  - title: "Databases, SQL & Row Level Security"
    href: "/learn/databases-sql-and-rls"
  - title: "Project 12: Full-Stack SaaS Workspace Starter"
    href: "/projects/fullstack-saas-starter"
keywords:
  - supabase
  - architecture
  - rls
  - sync
  - bookmarks
  - learning store
  - backend readiness
---

# Future Backend & Supabase Synchronization Architecture

Dev Handbook is intentionally **100% static and zero-account by default**: all lesson progress, project completion, bookmarks, recently viewed items, and search history run locally via `BrowserLearningAdapter` (`src/lib/learning-store.ts`).

When you are ready to add optional user accounts and cross-device synchronization, follow this clean, secure architecture.

## 1. Storage Abstraction (`src/lib/learning-store.ts`)

Every page reads and writes through the unified `LearningState` shape (`completed`, `bookmarks`, `recentlyViewed`, `searchHistory`). Adding cloud sync only requires implementing a second `LearningStorageAdapter` that merges local state with a signed-in user's database row on login.

## 2. Environment Variables (`.env.example`)

Use Astro's public vs. server-only variable split (never commit real `.env` files):

```text
PUBLIC_SUPABASE_URL=https://your-project-ref.supabase.co
PUBLIC_SUPABASE_PUBLISHABLE_KEY=your-publishable-key
SUPABASE_SECRET_KEY=server-only-secret-key
```

## 3. Recommended Migration & Row Level Security (RLS)

```sql
CREATE TABLE user_learning_state (
  user_id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  completed_ids text[] NOT NULL DEFAULT '{}',
  bookmarks jsonb NOT NULL DEFAULT '[]'::jsonb,
  recently_viewed jsonb NOT NULL DEFAULT '[]'::jsonb,
  updated_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE user_learning_state ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users manage own learning state"
ON user_learning_state
FOR ALL
USING ((SELECT auth.uid()) = user_id)
WITH CHECK ((SELECT auth.uid()) = user_id);
```

## 4. Security Rules Before Enabling Accounts

- Never enable public registration without verifying RLS policies with a cross-user test (User A must receive `0 rows` when querying User B).
- Keep community submissions or tips behind explicit moderation queues (`status IN ('pending', 'approved', 'rejected')`) and strict server-side rate limiting.
- Keep anonymous browsing and local browser progress working even when a visitor chooses not to sign in.
