# Automated Testing Strategy

## Test Layers

1. **Unit Tests:** Fast, isolated verification of pure business logic, parsers, and edge cases.
2. **Integration Tests:** Verify API handlers, database queries, and auth boundaries against a real or ephemeral DB.
3. **End-to-End (E2E) Tests:** Exercise critical user journeys (sign-in, checkout, core CRUD) in a real browser.

## Guidelines for Reliable Suites

- Keep tests deterministic: freeze clocks and seed random inputs.
- Test observable behavior rather than private implementation details.
- Clean up test state per test case so execution order never matters.
