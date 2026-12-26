---
title: "REST API Design Guide"
description: "Resource naming conventions, HTTP status codes, and cursor pagination patterns for clean web APIs."
category: "Data & Backend"
stage: "Learn Next"
order: 8
relatedLessons:
  - title: "5. Web Fundamentals: HTML, CSS, DevTools & Fetch"
    href: "/start-here/web-fundamentals"
  - title: "7. Explore Later: TypeScript, Frameworks, SQL & Backends"
    href: "/start-here/next-steps-stack"
keywords:
  - rest
  - api
  - http
  - status codes
  - pagination
  - json
---

# REST API Design Guide

Related lessons: [5. Web Fundamentals](/start-here/web-fundamentals) · [7. Explore Later](/start-here/next-steps-stack)

## Resource Naming

- Use plural nouns for collections: `/api/v1/projects`, `/api/v1/projects/:id/tasks`.
- Use HTTP verbs (`GET`, `POST`, `PATCH`, `DELETE`) for actions instead of putting verbs in URLs.

## Common Status Codes

| Code | Meaning | Typical Use |
| :--- | :--- | :--- |
| `200` | OK | Successful `GET`, `PATCH`, or `PUT` |
| `201` | Created | Resource created via `POST` |
| `204` | No Content | Successful `DELETE` with empty body |
| `400` | Bad Request | Validation or malformed payload error |
| `401` | Unauthorized | Missing or invalid authentication |
| `403` | Forbidden | Authenticated, but lacking permission |
| `404` | Not Found | Resource does not exist |
| `409` | Conflict | Duplicate key or state conflict |
| `429` | Too Many Requests | Rate limit exceeded |

## Pagination

Prefer cursor-based pagination (`?cursor=...&limit=20`) over `OFFSET` for large, frequently updated tables.
