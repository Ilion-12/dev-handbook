---
title: '"blocked by CORS policy" (No Access-Control-Allow-Origin)'
description: "Browser blocks your fetch() call because the server does not allow requests from your page's origin, or you opened index.html via file://."
order: 8
category: "APIs & Networking"
errorPhrases:
  - "blocked by CORS policy"
  - "No Access-Control-Allow-Origin"
  - "Access-Control-Allow-Origin header is present"
  - "preflight request doesn't pass access control check"
  - "CORS error"
  - "file:// cors"
keywords:
  - cors
  - fetch
  - preflight
  - options
  - origin
  - api
  - headers
---

## Exact error & what it means

```text
Access to fetch at 'https://api.example.com/items' from origin 'http://localhost:5173'
has been blocked by CORS policy: No 'Access-Control-Allow-Origin' header is present on the requested resource.
```

**CORS** (Cross-Origin Resource Sharing) is a **browser security rule** (not a server crash). When page `Origin A` (`scheme + host + port`) calls `Origin B`, the browser blocks JavaScript from reading the response unless `Origin B`'s server explicitly opts in with response headers.

## First thing to check

Look at your browser address bar AND the DevTools **Network** tab:
1. Does your address bar start with `file:///`? Start a local HTTP server (`python -m http.server 8000` or `npm run dev`).
2. Are you calling a third-party API that requires a **secret API key** directly from browser JavaScript? Move that call to a backend route/proxy instead — third-party APIs intentionally block browser CORS to stop key leaks!

## Match what you see to what to check next

| What you see | What to check next |
| :--- | :--- |
| URL starts with `file:///` | Run `python -m http.server 8000` and open `http://localhost:8000`. |
| Calling your own Express/FastAPI backend (`localhost:3001` from `localhost:5173`) | Configure explicit `Access-Control-Allow-Origin: http://localhost:5173` on the backend (and allow `OPTIONS` preflight). |
| Using cookies (`credentials: 'include'`) and browser complains about wildcard `*` | When sending cookies, `Access-Control-Allow-Origin` **cannot** be `*` — it must be the exact origin plus `Access-Control-Allow-Credentials: true`. |
| Calling OpenAI / Gemini / Stripe directly from browser | Move the call to a server route (`/api/...`) so the browser calls your own origin and your API key stays secret. |

## Correct solution (your own Express backend)

```javascript
import cors from 'cors';

app.use(
  cors({
    origin: ['http://localhost:5173', 'https://your-site.vercel.app'],
    credentials: true,
  })
);
```

## Verify the fix

In DevTools → **Network**, reload and click the request. Confirm the `OPTIONS` preflight (if any) returns `204`/`200`, the response headers include `Access-Control-Allow-Origin: http://localhost:5173`, and zero red CORS errors appear in **Console**.

## Related problems

- ["the page is blank"](/stuck/page-is-blank) · [API & Auth Errors (401/403/500)](/stuck/api-and-auth-errors)
