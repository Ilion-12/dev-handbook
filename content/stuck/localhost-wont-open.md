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

## Symptom

You visit `http://localhost:3000` (or `4321`, `5173`, `8000`) and the browser shows **`ERR_CONNECTION_REFUSED`** / **"This site can't be reached"**, or the page loads forever.

## First Check

Look at the terminal where you started the dev server: **is the server still running, and what exact port did it print?** If you closed the terminal or hit `Ctrl + C`, the server stopped.

## Likely Causes

1. **The dev server is not running (or crashed on startup):** Look for an error right after `npm run dev` or `python -m http.server`.
2. **Wrong port number:** Vite uses `5173`, Astro uses `4321`, Next.js uses `3000`, Python `http.server` uses `8000` — and if a port is busy, dev servers often switch automatically to `3001` or `4322`.
3. **Port already in use (`EADDRINUSE`):** An old terminal still has a server holding that port.
4. **Using `https://` instead of `http://`:** Local dev servers usually serve plain `http://localhost:<port>`.

## How to Tell Them Apart

Check what is currently listening on the port:

**Windows PowerShell:**

```powershell
Get-NetTCPConnection -LocalPort 3000 -ErrorAction SilentlyContinue | Select-Object LocalAddress, LocalPort, State, OwningProcess
```

**macOS / Linux (Bash):**

```bash
lsof -i :3000
```

- **Nothing printed?** No server is listening on that port — start your server and copy the exact `http://localhost:...` URL it prints.
- **A process ID (PID) is printed and your new server says `EADDRINUSE`?** Another server is already using that port. Stop the old terminal or start your server on another port (e.g., `npm run dev -- --port 4322`).

## How to Verify the Fix

Copy the exact URL printed in the terminal (using `http://`) into your browser and confirm HTTP `200 OK` in the DevTools Network tab.
