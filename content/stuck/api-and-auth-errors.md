---
title: 'API & Authentication Errors (401, 403, 422, 500 & Expired JWT)'
description: "Diagnose HTTP 401 vs 403 auth failures, missing Bearer headers or cookies, 422 validation errors, and 500 server crashes quickly."
order: 11
category: "APIs & Networking"
errorPhrases:
  - "401 Unauthorized"
  - "403 Forbidden"
  - "422 Unprocessable Entity"
  - "500 Internal Server Error"
  - "jwt expired"
  - "invalid signature"
  - "Unexpected token < in JSON"
keywords:
  - api
  - http
  - "401"
  - "403"
  - "422"
  - "500"
  - jwt
  - auth
  - cookies
  - json
---

## Exact error & what it means

```text
HTTP 401 Unauthorized   # Missing, malformed, or expired credentials
HTTP 403 Forbidden      # Authenticated, but lacking permission for this resource
SyntaxError: Unexpected token '<', "<!doctype "... is not valid JSON
```

HTTP status codes tell you **which side** failed: `4xx` means the client sent a bad, unauthenticated, or unauthorized request; `5xx` means your server code crashed while handling it.

## First thing to check

Open DevTools → **Network**, click the failing request, and inspect three tabs in order: **Headers** (exact URL, method, `Authorization` / `Cookie`, `Content-Type`), **Payload** (what you sent), and **Response** (what the server actually returned).

## Match what you see to what to check next

| What you see | What to check next |
| :--- | :--- |
| `401 Unauthorized` or `jwt expired` | Check whether `Authorization: Bearer <token>` is present (mind the space after `Bearer`), or decode the JWT locally in [Dev Toolbox → JWT Decoder](/tools#jwt-decoder) to check `exp`. |
| `403 Forbidden` | You are logged in, but the server's role/ownership check (or RLS policy) rejected your user ID. |
| `422` / `400 Bad Request` | Compare your JSON Payload keys and types (`"30"` string vs `30` number) against what the API validator expects, and verify `Content-Type: application/json` is set. |
| `Unexpected token '<' ... is not valid JSON` | Your `fetch()` hit an HTML `404` or `500` page instead of JSON! Always check `if (!res.ok)` before calling `res.json()`. |
| `500 Internal Server Error` | Never guess from the browser — read the **server terminal logs** (or Vercel runtime logs) to find the real stack trace. |

## Verify the fix

Re-send the request from the app or `curl` / PowerShell `Invoke-RestMethod`, confirm the expected `2xx` status code in DevTools **Network**, and verify an unauthorized test user still receives `401` or `403`.

## Related problems

- [CORS Blocked](/stuck/cors-blocked) · [Backend APIs & Auth](/learn/backend-apis-and-auth) · [HTTP Status Reference](/tools#http-status)
