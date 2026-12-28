---
title: "Additional Roadmaps: Mobile, Game Dev, Cybersecurity, AI, Cloud & Architecture"
description: "Clear prerequisites, realistic starter stacks, first project ideas, and primary docs for six specialized engineering tracks."
track: "Additional Roadmaps"
level: "Advanced"
stage: "Explore Later"
order: 7
duration: "30 min"
prerequisites:
  - "Comfortable with Git, debugging, and building at least 2 complete projects in Python or JavaScript"
diagramIds: []
relatedRefs:
  - title: "AI for Developers Hub"
    href: "/ai"
  - title: "Projects Library"
    href: "/projects"
  - title: "Free Developer Tools"
    href: "/free-tools"
keywords:
  - mobile development
  - react native
  - flutter
  - game development
  - godot
  - cybersecurity
  - ai engineering
  - cloud engineering
  - software architecture
---

## What you will learn

- Compare six major post-foundation specializations without getting overwhelmed.
- Identify the exact prerequisites, realistic starter stack, and first capstone project for whichever track matches your career goal.

## Why this matters

Specializing too early (before Git, debugging, and basic programming click) makes every error feel mysterious. Specializing **after** core foundations lets you pick up any domain 3× faster.

## Six specialized roadmaps compared

| Track | Prerequisites | Starter Stack | Best First Project | Primary Docs |
| :--- | :--- | :--- | :--- | :--- |
| **Mobile Development** | JS/React (for React Native) or OOP basics (for Flutter/Kotlin/Swift) | **Expo (React Native)** or **Flutter** | Offline study timer + habit tracker synced to device storage | [React Native Docs](https://reactnative.dev/docs/getting-started) |
| **Game Development** | Loops, vectors/coordinates, event loops | **Godot (GDScript)** *(open source, lightweight)* or Unity (C#) | 2D arcade survival or puzzle game with score & audio | [Godot Docs](https://docs.godotengine.org/) |
| **Cybersecurity** | Linux CLI, HTTP/TCP networking, SQL, Auth basics | Linux VM, browser DevTools, OWASP Top 10 labs | Audit your own web app for XSS, SQLi, IDOR & security headers | [OWASP Top 10](https://owasp.org/www-project-top-ten/) |
| **AI Engineering** | Python or TypeScript, HTTP/JSON, server-side API keys, testing | **Vercel AI SDK** or Python + structured outputs + evals | Document Q&A helper with citation checks and automated evals | [AI for Developers](/ai) |
| **Cloud Engineering** | Linux, Docker, networking, CI/CD, SQL | Terraform/IaC, Docker, AWS/GCP/Cloudflare fundamentals | Reproducible containerized API + managed Postgres + CI pipeline | [Cloudflare Docs](https://developers.cloudflare.com/) |
| **Software Architecture** | Built & maintained 3+ real apps with tests and DBs | Clean boundaries, modular monoliths, queues, caching, observability | Refactor a messy app into pure domain logic + clean adapters | [Architecture Diagrams](/learn/visual-guides) |

## Practical code example: Architecture boundary pattern (Pure Core + Adapter)

Every specialization above benefits from separating **pure business logic** from **infrastructure** (UI, database, network):

```ts
// Pure domain rule (easy to test with zero mocks or DB!)
export function canEnroll(currentSeats: number, maxSeats: number, alreadyEnrolled: boolean): boolean {
  if (alreadyEnrolled) return false;
  return currentSeats < maxSeats;
}
```

## Step-by-step instructions to start ONE specialization

1. Pick **one** row from the table above for the next 4–6 weeks.
2. Check its **Prerequisites** column — close any missing gap first.
3. Build its **Best First Project** end-to-end, write a clean README explaining your trade-offs, and test it on a real device or environment.

## Common mistakes

- **Chasing trendy titles before fundamentals:** AI Engineering and Cloud Engineering still depend heavily on clean Python/TS, HTTP, error handling, and automated testing.
- **Over-engineering microservices for a solo project:** Start with a well-structured **modular monolith**; split services only when real scaling or team boundaries demand it.

## Hands-on exercise

Write a 3-line learning plan in your notes: (1) Which ONE specialization you are choosing, (2) Which prerequisite you need to sharpen first, and (3) The exact small project you will ship in 2 weeks.

<details>
<summary>Hint</summary>

Keep the project scope tiny enough to finish in 2 weekends — a finished 1-screen Expo app or Godot 2D mini-game teaches 10× more than an unfinished MMO.

</details>

<details>
<summary>Solution</summary>

Example plan:
- **Track:** Mobile Development (Expo / React Native)
- **Prerequisite check:** Comfortable with React state and TypeScript
- **2-week project:** Offline Flashcard Review app with local persistence and keyboard/accessibility support.

</details>

## Knowledge check

1. Why does Software Architecture recommend starting with a modular monolith instead of 10 microservices? *(Answer: Lower operational overhead, simpler debugging, and atomic DB transactions while still keeping code cleanly separated into modules.)*
2. What foundational skill overlaps across Cybersecurity, Cloud, and Backend engineering? *(Answer: Linux CLI, HTTP/networking, authentication/authorization, and reading logs carefully.)*
