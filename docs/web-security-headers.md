# Web Security & HTTP Headers Checklist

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

- Never commit `.env` files, API keys, or service-role tokens.
- Rotate credentials immediately if exposed in logs or version history.
