# Pull Request & Code Review Checklist

## Before Opening a PR

- Keep changes focused on a single concern.
- Run local linting, type-checks, and unit tests.
- Write a clear summary explaining *why* the change is needed and how it was verified.

## During Review

- **Correctness:** Are edge cases, null states, and error paths handled?
- **Security:** Is untrusted input validated and authorization enforced?
- **Readability:** Are names clear and abstractions justified?
- **Tests:** Do tests cover the new behavior and potential regressions?
