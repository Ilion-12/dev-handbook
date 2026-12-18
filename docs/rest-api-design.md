# REST API Design Guide

## Resource Naming

- Use plural nouns for collections: `/api/v1/projects`, `/api/v1/projects/:id/tasks`.
- Use HTTP verbs for actions instead of verbs in URLs.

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
