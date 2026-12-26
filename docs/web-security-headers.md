---
title: "Web Security & HTTP Headers Checklist"
description: "Core defensive HTTP headers, secure session cookie flags, and secrets hygiene before shipping any web app."
category: "Data & Backend"
stage: "Learn Next"
order: 9
relatedLessons:
  - title: "6. Ship a Project: README, Previews & Launch Checks"
    href: "/start-here/ship-a-project"
  - title: "AI for Developers: Verification & Privacy"
    href: "/ai/verification-and-tools"
keywords:
  - security
  - headers
  - csp
  - cookies
  - secrets
  - env
  - https
---

# Web Security & HTTP Headers Checklist

Related lessons: [6. Ship a Project](/start-here/ship-a-project) · [AI Verification & Privacy](/ai/verification-and-tools)

## Core Response Headers

- `Strict-Transport-Security: max-age=63072000; includeSubDomains; preload`
- `X-Content-Type-Options: nosniff`
- `Referrer-Policy: strict-origin-when-cross-origin`
- `Content-Security-Policy`: restrict script, style, and frame origins

## Session Cookies

- Set `HttpOnly` to prevent JavaScript access.
- Set `Secure` so cookies only travel over HTTPS.
- Set `SameSite=Lax` (or `Strict`) to mitigate CSRF.

## Secrets Hygiene

- Never commit `.env` files, API keys, or service-role tokens to Git.
- Rotate credentials immediately if exposed in logs, screenshots, AI chats, or Git history.
