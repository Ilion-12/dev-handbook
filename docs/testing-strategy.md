---
title: "Automated Testing Strategy"
description: "When to write unit, integration, and end-to-end tests, plus practical habits for deterministic test suites."
category: "Testing, Containers & CI/CD"
stage: "Learn Now"
order: 11
relatedLessons:
  - title: "4. Reading Errors, Debugging & Your First Test"
    href: "/start-here/debugging-and-testing"
  - title: "Project 1: Python Expense-Summary Script"
    href: "/projects/expense-summary"
keywords:
  - testing
  - unit test
  - integration
  - e2e
  - unittest
  - node test
---

# Automated Testing Strategy

Related lessons: [4. Reading Errors, Debugging & Your First Test](/start-here/debugging-and-testing) · [Project 1: Expense Summary](/projects/expense-summary)

## Test Layers

1. **Unit Tests:** Fast, isolated verification of pure business logic, parsers, and edge cases (`python -m unittest` or `node --test`).
2. **Integration Tests:** Verify API handlers, database queries, and auth boundaries against a real or ephemeral DB.
3. **End-to-End (E2E) Tests:** Exercise critical user journeys (sign-in, checkout, core CRUD) in a real browser.

## Guidelines for Reliable Suites

- Keep tests deterministic: freeze clocks and seed random inputs.
- Test observable behavior rather than private implementation details.
- Clean up test state per test case so execution order never matters.
- Separate pure calculation functions from I/O (printing, DOM rendering, network calls) so your core logic is easy to test without mocks.
