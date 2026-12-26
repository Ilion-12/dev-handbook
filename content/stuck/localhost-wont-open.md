---
title: '"localhost won''t open" or "This site can''t be reached"'
description: "Your browser refuses to connect to localhost:3000, localhost:4321, or localhost:8000."
order: 3
category: "Local Server & Ports"
errorPhrases:
  - "localhost won't open"
  - "This site can't be reached"
  - "ERR_CONNECTION_REFUSED"
  - "EADDRINUSE"
  - "port already in use"
keywords:
  - localhost
  - port
  - dev server
  - "3000"
  - "4321"
  - "5173"
  - "8000"
  - connection refused
---

## First check: verify the server is still running and check its port

Look at the terminal where you started the dev server. If you closed the terminal or pressed `Ctrl + C`, the server stopped. Otherwise, copy the **exact `http://localhost:<port>` URL** printed by the server.

## Match what you see to what to check next

| What you see | What to check next |
| :--- | :--- |
| Terminal shows no running server (or an error right after `npm run dev`) | Fix the startup error printed in the terminal and start the server again. |
| Server started, but on a different port (`3001`, `4322`, `5173`, `8000`) | Open the exact port printed in your terminal (Vite uses `5173`, Astro `4321`, Next.js `3000`, Python `http.server` `8000`). |
| Terminal prints `EADDRINUSE` (port already in use) | Check which process holds that port (commands below), stop the old dev server, or start on another port (`npm run dev -- --port 4322`). |
| Address bar starts with `https://localhost:...` | Change `https://` to plain `http://` — local dev servers rarely serve HTTPS by default. |

## Inspect what is using a port

**Windows PowerShell:**

```powershell
Get-NetTCPConnection -LocalPort 3000 -ErrorAction SilentlyContinue | Select-Object LocalAddress, LocalPort, State, OwningProcess
```

**macOS / Linux (Bash):**

```bash
lsof -i :3000
```

## Verify the fix

Open the exact `http://localhost:<port>` URL printed by your server and confirm HTTP `200 OK` in DevTools → **Network**.
