---
title: "Windows PowerShell Developer Quick Reference"
description: "Everyday Windows PowerShell commands for files, searching text, inspecting local ports, stopping stuck processes, and reading PATH."
category: "CLI & Version Control"
stage: "Learn Now"
order: 3
relatedLessons:
  - title: "1. Setup, Files, Terminal & Your First Program"
    href: "/start-here/setup-and-terminal"
  - title: "I'm Stuck: command not found"
    href: "/stuck/command-not-found"
  - title: "I'm Stuck: localhost won't open"
    href: "/stuck/localhost-wont-open"
keywords:
  - powershell
  - windows
  - terminal
  - port
  - process
  - path
  - env
---

# Windows PowerShell Developer Quick Reference

Related lessons: [1. Setup & Terminal](/start-here/setup-and-terminal) · [I'm Stuck: localhost won't open](/stuck/localhost-wont-open)

## Most Common Commands (Start Here)

| Command | What it does |
| :--- | :--- |
| `Get-ChildItem -Recurse -Filter "*.ts"` | Finds all `.ts` files inside the current folder and subfolders. |
| `Select-String -Path "src\*.ts" -Pattern "TODO"` | Searches for matching text across files (PowerShell's `grep`). |
| `Get-Content app.log -Tail 50 -Wait` | Streams the last 50 lines of a log file live. |
| `Get-Command node` | Shows the exact file path PowerShell uses when you run `node`. |

Copyable everyday file & search commands:

```powershell
Get-ChildItem -Recurse -Filter "*.ts"
Select-String -Path "src\*.ts" -Pattern "TODO"
```

## Inspecting Local Ports & Stopping Stuck Servers

```powershell
Get-NetTCPConnection -LocalPort 3000 | Select-Object LocalAddress, LocalPort, State, OwningProcess
Get-Process -Id <pid>
Stop-Process -Id <pid>
```

> **Warning (`Stop-Process`):** Always run `Get-Process -Id <pid>` first so you confirm you are stopping your own dev server (such as `node` or `python`) and not an unrelated application. Unsaved work in a stopped process is lost immediately.

## Optional Variants: Environment Variables & PATH

```powershell
# Current terminal session only (resets when window closes)
$env:NODE_ENV = "development"

# Inspect PATH entries one line at a time
$env:Path -split ';'
```
