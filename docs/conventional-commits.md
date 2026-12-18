# Conventional Commits & Semantic Versioning

## Format

```text
<type>(optional-scope): <short imperative summary>
```

## Common Types

- `feat`: new user-facing capability (minor version bump)
- `fix`: bug fix (patch version bump)
- `docs`: documentation-only changes
- `refactor`: code restructuring with no behavior change
- `test`: adding or updating tests
- `chore`: tooling, dependencies, or maintenance tasks

## Breaking Changes

Add `!` after the type/scope (e.g., `feat!: drop Node 18 support`) or include a `BREAKING CHANGE:` footer to signal a major version bump.
