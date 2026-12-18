# TypeScript Practical Patterns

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
