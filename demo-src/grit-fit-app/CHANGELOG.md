# Changelog

## 1.0.0
First release.
- 18 designed screens across 22 routes: onboarding, welcome, sign in, sign up, forgot password, Home, Activity, activity detail, Workout, workout detail, active workout, workout complete, Progress, Profile, Notifications, Goals and Settings.
- Soft 3D design system: raised cards, pressed wells, 3D progress rings, engraved numerals and a gradient pill tab bar, all driven by tokens in `source/constants/theme.ts`.
- Working workout session with set, rest and session timers, pause and completion screen.
- Liquid hydration tracker, activity and heart-rate charts, editable goals and settings, saved on the device.
- Figma-ready SVG and PNG screens (390×844), 7 store preview images and a clickable browser preview in `preview/index.html`.
- Expo SDK 52, Expo Router, Reanimated, React Native SVG, TypeScript. Type-checks cleanly and bundles for iOS and Android.

Notes: React Native has no true inset shadows, so the pressed "wells" use a dark gradient and look slightly different from the design files. On Android, shadows use `elevation`. Photo cards show drawn placeholders until you add your own images (see `docs/IMAGE-SLOTS.md`).
