---
title: "Project 8: Real-Time Chat Room Application"
description: "Build a multi-room real-time chat app with WebSockets or Supabase Realtime, message persistence, typing/online presence, and basic rate limiting."
order: 8
stage: "Explore Later"
level: "Intermediate"
stack: "TypeScript + WebSockets (or Supabase Realtime) + PostgreSQL"
duration: "6–10 hours"
difficulty: "Intermediate"
diagramId: "client-server"
keywords:
  - realtime
  - chat
  - websockets
  - supabase realtime
  - presence
  - intermediate project
---

## Prerequisites & What This Teaches

- **Prerequisites:** [Backend APIs & Auth](/learn/backend-apis-and-auth), [Databases & SQL](/learn/databases-sql-and-rls).
- **What you learn:** Persistent bidirectional connections (WebSockets vs HTTP polling), message ordering with timestamps/IDs, reconnection handling, XSS-safe message rendering, and per-user rate limiting.

## Database Schema

```sql
CREATE TABLE rooms (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  slug text NOT NULL UNIQUE,
  name text NOT NULL
);

CREATE TABLE messages (
  id bigserial PRIMARY KEY,
  room_id uuid NOT NULL REFERENCES rooms(id) ON DELETE CASCADE,
  sender_name text NOT NULL,
  body text NOT NULL CHECK (char_length(body) BETWEEN 1 AND 1000),
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX idx_messages_room_created ON messages (room_id, created_at DESC);
```

## Starter Structure

```text
realtime-chat/
├── server/
│   ├── ws-server.ts     # WebSocket rooms, broadcast, rate limiter
│   └── messages-repo.ts # Load last 50 messages + insert new message
├── client/
│   ├── chat-client.ts   # Auto-reconnect backoff + connection status badge
│   └── ui.ts            # XSS-safe textContent message list + auto-scroll
└── .env.example
```

## Milestones

1. **Milestone 1 — History + Live Broadcast:** Load the latest 50 messages via `GET /api/rooms/:slug/messages`, then subscribe over WebSocket/Realtime for new arrivals.
2. **Milestone 2 — Resilience & Safety:** Render all messages with `textContent` (never raw `innerHTML`), show an `"Offline — reconnecting..."` banner when the socket drops, and cap users at 5 messages per 10 seconds.
3. **Milestone 3 — Rooms & Presence:** Support switching rooms cleanly (unsubscribing from old room events so messages never leak across rooms).

## Common Problems & Testing Checklist

- **Common problems:** Duplicate messages when the sender appends optimistically AND receives their own broadcast (deduplicate by message `id` or client `tempId`); memory leaks from uncleaned socket listeners on room change.
- **Testing checklist:**
  - [ ] Two open browser tabs in the same room see messages within 1 second.
  - [ ] Sending `<img src=x onerror=alert(1)>` renders strictly as plain text.
  - [ ] Refreshing the page restores persisted chat history.

## Deployment & Stretch Goals

Note that standard serverless functions have short timeouts — deploy WebSocket servers on a persistent Node/container host or use **Supabase Realtime** with a static/Vercel frontend. Stretch goals: unread counter per room and message search.
