---
title: "TypeScript Practical Patterns"
description: "Discriminated unions, essential built-in utility types, and the satisfies operator for safer JavaScript projects."
category: "Web & Languages"
stage: "Explore Later"
order: 5
relatedLessons:
  - title: "2B. Programming Basics (JavaScript Track)"
    href: "/start-here/programming-basics-javascript"
  - title: "7. Explore Later: TypeScript, Frameworks, SQL & Backends"
    href: "/start-here/next-steps-stack"
keywords:
  - typescript
  - types
  - discriminated union
  - satisfies
  - utility types
---

# TypeScript Practical Patterns

Related lessons: [2B. JavaScript Basics](/start-here/programming-basics-javascript) · [7. Explore Later: Next Steps](/start-here/next-steps-stack)

## Discriminated Unions

```ts
type ApiResult<T> =
  | { ok: true; data: T }
  | { ok: false; error: string };

function handleResult<T>(res: ApiResult<T>) {
  if (!res.ok) {
    throw new Error(res.error);
  }
  return res.data;
}
```

## Essential Utility Types

- `Partial<T>` — makes all properties optional
- `Required<T>` — makes all properties required
- `Pick<T, K>` — selects a subset of keys
- `Omit<T, K>` — removes specific keys
- `Record<K, V>` — typed key-value dictionary
- `ReturnType<Fn>` — infers function return type

## `satisfies` Operator

```ts
const routes = {
  home: "/",
  docs: "/docs",
} satisfies Record<string, string>;
```

> **Tip:** Avoid silencing type errors with `as any` or `@ts-ignore` — they turn off compiler safety and let runtime bugs slip through. Narrow the value with `if` checks or type guards instead.
