---
title: "Project 10: Mobile Study & Habit Companion App"
description: "Build a cross-platform iOS & Android habit tracker with React Native (Expo), offline-first local storage, streak logic, and accessible touch targets."
order: 10
stage: "Explore Later"
level: "Advanced"
stack: "React Native + Expo + TypeScript + AsyncStorage/SQLite"
duration: "8–12 hours"
difficulty: "Advanced"
diagramId: "client-server"
keywords:
  - mobile
  - react native
  - expo
  - ios
  - android
  - offline first
  - advanced project
---

## Prerequisites & What This Teaches

- **Prerequisites:** [Frontend Frameworks & React](/learn/frontend-frameworks-and-react), TypeScript basics.
- **What you learn:** Mobile navigation patterns (tabs + stack), safe-area insets (notches/home bars), offline-first persistence, pure timezone-safe streak calculation, and minimum `44×44pt` touch targets.

## Starter Structure

```text
habit-mobile/
├── app/
│   ├── (tabs)/index.tsx   # Today's checklist + streak header
│   ├── (tabs)/stats.tsx   # 7-day completion history
│   └── add-habit.tsx      # Modal form with validation
├── lib/
│   ├── streaks.ts         # Pure date-key streak helper (unit-tested!)
│   └── storage.ts         # AsyncStorage / expo-sqlite adapter
└── lib/streaks.test.ts
```

## Milestones

1. **Milestone 1 — Pure Streak Engine:** Represent days as local `YYYY-MM-DD` strings (never raw UTC timestamps that shift at midnight!) and unit-test consecutive streak counts.
2. **Milestone 2 — Offline Mobile UI:** Build `Today`, `Add Habit`, and `Stats` screens respecting `SafeAreaView`, dark/light system theme, and screen-reader `accessibilityLabel`s.
3. **Milestone 3 — Local Persistence & Device QA:** Persist habits locally, force-close the app on a physical phone via Expo Go, reopen, and verify state survives.

## Common Problems & Testing Checklist

- **Common problems:** Timezone bugs causing streaks to break at 8 PM local time; text cut off under large system font sizes (`allowFontScaling`); tiny icon buttons failing tap accuracy.
- **Testing checklist:**
  - [ ] Unit tests pass for consecutive days, skipped day reset, and duplicate same-day check-ins.
  - [ ] Layout works cleanly on small phones (`360px` wide) and with system Dark Mode enabled.

## Deployment & Stretch Goals

Build preview binaries with Expo EAS (`eas build --profile preview`) to test on real Android/iOS devices. Stretch goals: local daily reminder notifications and optional cloud backup export.
