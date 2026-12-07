# Customisation
- **App name / user:** `source/constants/theme.ts` → `brand`; also `source/app.json` (`name`, `slug`).
- **Colours:** `colors` in `constants/theme.ts`; amber/coral = primary activity, rose = heart, violet = insights, periwinkle = hydration.
- **Fonts:** add `expo-font`/Inter, load in `app/_layout.tsx`, reference in `theme.ts`.
- **Icons:** tabs in `app/(tabs)/_layout.tsx` (Lucide names); other icons use `<Icon name="..."/>` in `components/ui.tsx`. App icon: `source/assets/icon.png`.
- **Sample data:** `constants/demoData.ts` (rings, steps, week, workouts, activities, achievements, notifications).
- **Workout categories:** edit `categories` + `meta` in `demoData.ts`.
- **Goals / defaults:** `DEFAULTS` in `hooks/useStore.tsx`.
- **New screen:** add `app/my-screen.tsx` (Expo Router file-based) and `router.push('/my-screen')`; new tab: add file in `app/(tabs)/` and a `<Tabs.Screen>`.
- **Real data:** implement `services/health.ts` with HealthKit / Health Connect.

- **Photos & 3D art:** see `docs/IMAGE-SLOTS.md` (file names, sizes and AI prompts).
- **Live preview:** `preview/index.html` is a standalone HTML demo; edit its CSS variables/colours to match your brand before using it in listings.
